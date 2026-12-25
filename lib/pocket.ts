// The dictionary that lies on the device itself, for the time without internet: the same answers as lib/shelf.ts gives on the server, out of
// one file that scripts/pocket.ts makes. The file is read into memory once; spellings are sorted, so a word is found by halving.
import { inflateSync } from "fflate";
import { FAR, HEAD, NAME, UNSURE, type More, type Raw, type Row, type Shelf } from "./rows.ts";
import { norm, type Lang } from "./text.ts";

/** What stands in the file, one after another: the name of a part, its size there and its size when unpacked. */
export type Contents = { parts: [name: string, size: number, whole: number][]; entries: number; /** where the entries of each language end */ ends: Record<Lang, number>; pos: string[] };
export const LEVELS = ["", "A1", "A2", "B1", "B2", "C1", "C2"], /** a spelling that nobody has checked, one that is not the first translation */ DOUBT = 128, LATER = 64, ENDS = 0;

type Words = { text: Uint8Array; at: Uint32Array };
type Finder = Words & { /** where the entries of a spelling begin in `to` and `place` */ from: Uint32Array; to: Uint32Array; place: Uint8Array };
type Pocket = { it: Contents; cols: Record<"word" | Lang, Words>; pos: Uint8Array; flag: Uint8Array; find: Record<Lang, Finder>; form: Words; base: Uint32Array; near: string; levels: Record<string, [string, string[], string[]][]>; more: Uint8Array; moreAt: Uint32Array; blockAt: Uint32Array; blockFrom: Uint32Array };
let pocket: Pocket | undefined;
export const loaded = () => !!pocket;
export const forget = () => { pocket = undefined; pages.clear(); };
const need = (): Pocket => { if (!pocket) throw new Error("the dictionary is not here"); return pocket; };

const letters = new TextDecoder();
/** Texts that end with a zero byte each, and where each one begins. */
function cut(text: Uint8Array): Words {
  let n = 0; for (let i = 0; i < text.length; i++) if (text[i] === ENDS) n++;
  const at = new Uint32Array(n + 1); for (let i = 0, k = 0; i < text.length; i++) if (text[i] === ENDS) at[++k] = i + 1;
  return { text, at };
}
const say = ({ text, at }: Words, i: number) => letters.decode(text.subarray(at[i], at[i + 1] - 1));
/** Sorted spellings are kept as "so many bytes like the one before, then these". */
function widen(short: Uint8Array): Words {
  let n = 0, size = 0; for (let i = 0; i < short.length; n++) { size += short[i++] - 1; while (short[i] !== ENDS) { i++; size++; } i++; size++; }
  const text = new Uint8Array(size), at = new Uint32Array(n + 1);
  for (let i = 0, k = 0, to = 0, was = 0; i < short.length; was = at[k - 1]) { const like = short[i++] - 1; at[k++] = to; for (let j = 0; j < like; j++) text[to++] = text[was + j]; while (short[i] !== ENDS) text[to++] = short[i++]; i++; text[to++] = ENDS; at[k] = to; }
  return { text, at };
}
/** Numbers are kept with their low bytes first, then the middle ones, then the high ones, which packs better. */
function join(bytes: Uint8Array, width: number): Uint32Array { const n = bytes.length / width, out = new Uint32Array(n); for (let w = 0; w < width; w++) for (let i = 0; i < n; i++) out[i] |= bytes[w * n + i] << (8 * w); return out; }
/** Each number is the sum of all before it. */
const sums = (x: Uint32Array) => { const out = new Uint32Array(x.length + 1); for (let i = 0; i < x.length; i++) out[i + 1] = out[i] + x[i]; return out; };

const unpack = async (part: Uint8Array): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([part as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
/** Takes the file apart. `more`, the big part, stays packed: a page opens only the few blocks that it shows. */
export async function load(file: Uint8Array, it: Contents): Promise<void> {
  const got: Record<string, Uint8Array> = {}; let at = 0;
  for (const [name, size, whole] of it.parts) { const part = file.subarray(at, at + size); at += size; got[name] = name === "more" ? part.slice() : await unpack(part); if (got[name].length !== whole) throw new Error(`broken: ${name}`); }
  if (at !== file.length) throw new Error("broken: size");
  const finder = (l: Lang): Finder => ({ ...widen(got[`${l}.key`]), from: sums(join(got[`${l}.many`], 2)), to: join(got[`${l}.to`], 3), place: got[`${l}.place`] });
  pages.clear();
  pocket = { it, cols: { word: cut(got.word), uz: cut(got.uz), ru: cut(got.ru), en: cut(got.en) }, pos: got.pos, flag: got.flag, find: { en: finder("en"), uz: finder("uz"), ru: finder("ru") }, form: widen(got.form), base: join(got.base, 3), near: letters.decode(got.near), levels: JSON.parse(letters.decode(got.levels)), more: got.more, moreAt: sums(join(got.long, 3)), blockAt: sums(join(got.block, 3)), blockFrom: join(got.first, 3) };
}

/** The first text that is not before `key`, byte by byte as in the database. */
function place({ text, at }: Words, key: Uint8Array): number {
  let low = 0, high = at.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1, from = at[mid], long = at[mid + 1] - 1 - from; let i = 0; while (i < long && i < key.length && text[from + i] === key[i]) i++;
    if (i < key.length && (i === long || text[from + i] < key[i])) low = mid + 1; else high = mid;
  }
  return low;
}
const bytes = new TextEncoder();
const like = ({ text, at }: Words, i: number, key: Uint8Array) => { if (i >= at.length - 1 || at[i + 1] - 1 - at[i] < key.length) return false; for (let j = 0; j < key.length; j++) if (text[at[i] + j] !== key[j]) return false; return true; };
const isAt = (x: Words, i: number, key: Uint8Array) => like(x, i, key) && x.at[i + 1] - 1 - x.at[i] === key.length;

/** Blocks of meanings that were opened last. */
const pages = new Map<number, Uint8Array>();
function more(i: number): More {
  const p = need(), from = p.moreAt[i], to = p.moreAt[i + 1]; if (from === to) return {};
  let low = 0, high = p.blockFrom.length - 1; while (low < high) { const mid = (low + high + 1) >> 1; if (p.blockFrom[mid] <= i) low = mid; else high = mid - 1; }
  let page = pages.get(low); if (page) pages.delete(low); else { page = inflateSync(p.more.subarray(p.blockAt[low], p.blockAt[low + 1])); if (pages.size > 60) pages.delete(pages.keys().next().value!); }
  pages.set(low, page); const start = p.moreAt[p.blockFrom[low]]; return JSON.parse(letters.decode(page.subarray(from - start, to - start)));
}
const headOf = (i: number): Lang => { const { ends } = need().it; return i < ends.en ? "en" : i < ends.ru ? "ru" : "uz"; };
const row = (i: number): Row => { const p = need(), flag = p.flag[i]; return { id: i + 1, word: say(p.cols.word, i), head: headOf(i), pos: p.it.pos[p.pos[i]], level: LEVELS[flag & 7] || null, guess: flag >> 4, uz: say(p.cols.uz, i), ru: say(p.cols.ru, i), en: say(p.cols.en, i), more: () => more(i) }; };
const raw = (lang: Lang, key: number, k: number): Raw => { const f = need().find[lang], x = f.place[k]; return { ...row(f.to[k]), at: say(f, key), found: lang, place: x & 63, n: x & DOUBT ? UNSURE : x & LATER ? 1 : 0 }; };
/** The order of results: near before far, checked before unchecked, the first translation before the others, usual before rare. */
const order = (x: number) => ((x & 63) >= FAR ? 1024 : 0) + ((x & DOUBT) << 2) + ((x & LATER) << 2) + (x & 63);

export const same: Shelf["same"] = (lang, key, most, words) => {
  const f = need().find[lang], b = bytes.encode(key), i = place(f, b), out: Raw[] = []; if (!isAt(f, i, b)) return out;
  for (let k = f.from[i]; k < f.from[i + 1] && out.length < most; k++) { const rank = f.place[k] & 63; if (!words || (rank !== HEAD && rank < FAR)) out.push(raw(lang, i, k)); } // they stand there in this order already
  return out;
};
export const begins: Shelf["begins"] = (lang, start, most) => {
  const f = need().find[lang], b = bytes.encode(start), best: { score: number; key: number; k: number }[] = []; let i = place(f, b); if (isAt(f, i, b)) i++;
  for (; like(f, i, b); i++) {
    let long = 0; for (let j = f.at[i]; j < f.at[i + 1] - 1; j++) if ((f.text[j] & 0xc0) !== 0x80) long++; // letters, not bytes
    for (let k = f.from[i]; k < f.from[i + 1]; k++) {
      const score = order(f.place[k]) * 1024 + Math.min(long, 1023); if (best.length === most && score >= best[most - 1].score) continue;
      let at = best.length; while (at > 0 && best[at - 1].score > score) at--; best.splice(at, 0, { score, key: i, k }); if (best.length > most) best.pop();
    }
  }
  return best.map((x) => raw(lang, x.key, x.k));
};
export const under: Shelf["under"] = (lang, key) => {
  const p = need(), f = p.find[lang], b = bytes.encode(key), i = place(f, b); if (!isAt(f, i, b)) return [];
  const own = [...f.to.subarray(f.from[i], f.from[i + 1])].filter((x) => headOf(x) === lang), first = (x: number) => ((p.flag[x] & 7) || 9) * 2 + (p.flag[x] & 8 ? 0 : 1);
  return own.sort((x, y) => first(x) - first(y) || x - y).map(row);
};
export const basesOf: Shelf["basesOf"] = (key) => { const p = need(), b = bytes.encode(key), out: string[] = []; for (let i = place(p.form, b); isAt(p.form, i, b) && out.length < 5; i++) out.push(say(p.find.en, p.base[i])); return out; };
export const near: Shelf["near"] = () => need().near.split("\n").map((line) => { const [key, word] = line.split("\t"); return { key, word: word || key }; });
export const learners: Shelf["learners"] = () => {
  const p = need(), f = p.find.en, all: { score: number; i: number }[] = [];
  for (let key = 0; key < f.at.length - 1; key++) for (let k = f.from[key]; k < f.from[key + 1]; k++) if (p.flag[f.to[k]] & 7) all.push({ score: (f.place[k] & 63) * 1024 + say(f, key).length, i: f.to[k] });
  return all.sort((a, b) => a.score - b.score).map((x) => row(x.i));
};
export const curated: Shelf["curated"] = () => { const p = need(), all = new Set<string>(); for (let i = 0; i < p.it.entries; i++) if (p.flag[i] & 8) all.add(norm(say(p.cols.word, i))); return [...all].sort(); };
export const levelled: Shelf["levelled"] = (level, limit) => (need().levels[level] ?? []).slice(0, limit).map(([word, uz, ru]) => ({ word, uz, ru }));
const good = (x: number) => (x & 63) < NAME && !(x & DOUBT);
export const sure: Shelf["sure"] = (lang, key) => { const f = need().find[lang], b = bytes.encode(key), i = place(f, b); return isAt(f, i, b) && f.place.subarray(f.from[i], f.from[i + 1]).some(good); };
export const sureWords: Shelf["sureWords"] = (lang) => { const f = need().find[lang], out: string[] = []; for (let i = 0; i < f.at.length - 1; i++) if (f.place.subarray(f.from[i], f.from[i + 1]).some(good)) out.push(say(f, i)); return out; };
({ same, begins, under, basesOf, near, learners, curated, levelled, sure, sureWords }) satisfies Shelf;
