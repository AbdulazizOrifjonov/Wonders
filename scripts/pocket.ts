// npm run pocket: makes everything for the time without internet (public/offline): a list of the pages and pictures that public/sw.js brings to
// the device, and the dictionary in pieces, which lib/pocket.ts reads there. The dictionary holds every word with a translation, the English ones that people use, and names known in both languages; the rest needs the net.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { rules } from "../content/grammar.ts";
import { pictures } from "../content/pictures.ts";
import { topics } from "../content/topics.ts";
import { SHOT } from "../lib/art.ts";
import type { List } from "../lib/keep.ts";
import { DOUBT, LATER, LEVELS, type Contents } from "../lib/pocket.ts";
import { LEVELS as LEVEL } from "../lib/practice.ts";
import { FAR, NAME, UNSURE } from "../lib/rows.ts";
import type { Lang } from "../lib/text.ts";

const BLOCK = 24_576, PIECE = 1_500_000; // bytes of meanings packed together; a piece small enough to come through on a bad connection
type Entry = { id: number; lang: Lang; word: string; key: string; pos: string; level: string | null; rank: number; curated: number; guess: number; uz: string; ru: string; en: string; more: Uint8Array | null };

const zero = Buffer.from([0]);
const lines = (list: string[]) => Buffer.concat(list.flatMap((s) => { if (s.includes("\0")) throw new Error(`a zero in ${s}`); return [Buffer.from(s), zero]; }));
const bytes = (list: ArrayLike<number>, width: number) => { const out = Buffer.alloc(list.length * width); for (let i = 0; i < list.length; i++) { if (list[i] >= 256 ** width) throw new Error(`${list[i]} is too big`); for (let w = 0; w < width; w++) out[w * list.length + i] = (list[i] >>> (8 * w)) & 255; } return out; };
/** Each spelling as the number of bytes it shares with the one before, and the rest of it. */
const front = (sorted: Buffer[]) => { let was: Buffer = Buffer.alloc(0); return Buffer.concat(sorted.flatMap((k) => { let i = 0; while (i < 250 && i < k.length && i < was.length && k[i] === was[i]) i++; was = k; return [Buffer.from([i + 1]), k.subarray(i), zero]; })); };

/** The whole file and its contents. `only` takes a part of the entries, for the tests. */
export function pocket(from: string, only = "1"): { file: Buffer; it: Contents } {
  const db = new DatabaseSync(from, { readOnly: true }), book = (db.prepare("SELECT value FROM book WHERE name = 'phrases'").get() as { value: Uint8Array }).value;
  const index = new Map<number, number>(), cols = { word: [] as string[], uz: [] as string[], ru: [] as string[], en: [] as string[] }, pos: string[] = [], posOf: number[] = [], flag: number[] = [], long: number[] = [], ends = { en: 0, uz: 0, ru: 0 };
  const packed: Buffer[] = [], sizes: number[] = [], first: number[] = []; let open: Uint8Array[] = [], size = 0;
  const close = () => { if (!open.length) return; const b = deflateRawSync(Buffer.concat(open), { level: 9 }); packed.push(b); sizes.push(b.length); open = []; size = 0; };
  const own: Record<Lang, Map<string, [to: number, place: number][]>> = { en: new Map(), uz: new Map(), ru: new Map() }, put = (l: Lang, key: string, to: number, place: number) => { const all = own[l].get(key); if (all) all.push([to, place]); else own[l].set(key, [[to, place]]); };
  // English, Russian, Uzbek: the order that lib/pocket.ts counts on.
  for (const lang of ["en", "ru", "uz"] as const) {
    const wanted = lang === "en" ? `AND ((rank < ${NAME} AND (rank < ${NAME - 1} OR uz <> '' OR ru <> '')) OR (uz <> '' AND ru <> ''))` : "";
    for (const r of db.prepare(`SELECT * FROM entry WHERE lang = ? ${wanted} AND ${only} ORDER BY key, id`).iterate(lang) as Iterable<unknown> as Iterable<Entry>) {
      const i = index.size; index.set(r.id, i); for (const c of ["word", "uz", "ru", "en"] as const) cols[c].push(r[c]);
      let p = pos.indexOf(r.pos); if (p < 0) p = pos.push(r.pos) - 1; posOf.push(p); flag.push(LEVELS.indexOf(r.level ?? "") | (r.curated ? 8 : 0) | (r.guess << 4)); if (LEVELS.indexOf(r.level ?? "") < 0) throw new Error(`${r.level}?`);
      const more = r.more ? inflateRawSync(r.more, book.length ? { dictionary: book } : {}) : null; long.push(more?.length ?? 0);
      if (more) { if (size && size + more.length > BLOCK) close(); if (!open.length) first.push(i); open.push(more); size += more.length; }
      if (lang === "en") put("en", r.key, i, r.rank);
    }
    ends[lang] = index.size;
  }
  close();
  for (const l of ["uz", "ru"] as const) for (const t of db.prepare(`SELECT key, n, rank, entry_id AS id FROM term WHERE lang = ? ORDER BY key, rank >= ${FAR}, n >= ${UNSURE}, n > 0, rank, entry_id`).iterate(l) as Iterable<unknown> as Iterable<{ key: string; n: number; rank: number; id: number }>) { const to = index.get(t.id); if (to !== undefined) put(l, t.key, to, t.rank | (t.n >= UNSURE ? DOUBT : t.n > 0 ? LATER : 0)); if (t.rank > 63) throw new Error("rank"); }

  const parts: [string, Buffer][] = [], keysOf = {} as Record<Lang, Map<string, number>>;
  for (const l of ["en", "uz", "ru"] as const) {
    const sorted = [...own[l]].map(([key, all]) => ({ key, bytes: Buffer.from(key), all })).sort((a, b) => Buffer.compare(a.bytes, b.bytes)); keysOf[l] = new Map(sorted.map((x, i) => [x.key, i]));
    if (l === "en") for (const x of sorted) x.all.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const flat = sorted.flatMap((x) => x.all); parts.push([`${l}.key`, front(sorted.map((x) => x.bytes))], [`${l}.many`, bytes(sorted.map((x) => x.all.length), 2)], [`${l}.to`, bytes(flat.map((x) => x[0]), 3)], [`${l}.place`, bytes(flat.map((x) => x[1]), 1)]);
  }
  const forms = (db.prepare("SELECT key, base FROM form ORDER BY key, base").all() as { key: string; base: string }[]).filter((f) => keysOf.en.has(f.base));
  const levels: Record<string, [string, string[], string[]][]> = {}; for (const r of db.prepare("SELECT * FROM level_word ORDER BY level, place").all() as { level: string; word: string; uz: string; ru: string }[]) (levels[r.level] ??= []).push([r.word, JSON.parse(r.uz), JSON.parse(r.ru)]);
  const near = (db.prepare("SELECT key, word FROM near").all() as { key: string; word: string }[]).map((r) => (r.word === r.key ? r.key : `${r.key}\t${r.word}`)).join("\n");
  parts.push(...(["word", "uz", "ru", "en"] as const).map((c): [string, Buffer] => [c, lines(cols[c])]), ["pos", bytes(posOf, 1)], ["flag", bytes(flag, 1)], ["form", front(forms.map((f) => Buffer.from(f.key)))], ["base", bytes(forms.map((f) => keysOf.en.get(f.base)!), 3)], ["near", Buffer.from(near)], ["levels", Buffer.from(JSON.stringify(levels))], ["long", bytes(long, 3)], ["block", bytes(sizes, 3)], ["first", bytes(first, 3)]);
  db.close();
  const small = parts.map(([name, b]): [string, Buffer, number] => [name, deflateRawSync(b, { level: 9, memLevel: 9 }), b.length]), more = Buffer.concat(packed);
  return { file: Buffer.concat([...small.map((x) => x[1]), more]), it: { parts: [...small.map(([name, b, whole]): [string, number, number] => [name, b.length, whole]), ["more", more.length, more.length]], entries: index.size, ends, pos } };
}

const hash = (b: Buffer | string) => createHash("sha256").update(b).digest("hex").slice(0, 16), walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
/** Every page that is made ahead of time, as in app/[lang]; the page of a word is not one of them. */
export function pages(): string[] {
  const each: Record<string, string[]> = { "/grammar/[id]": rules.map((x) => x.id), "/topics/[id]": topics.map((x) => x.id), "/pictures/[id]": pictures.map((x) => x.id), "/frequent/[level]": [...LEVEL] };
  return walk("app/[lang]").filter((f) => f.endsWith("/page.tsx")).map((f) => f.slice("app/[lang]".length, -"/page.tsx".length) || "/").filter((p) => !p.startsWith("/word/") && p !== "/admin" && !p.includes("[..."))
    .flatMap((p) => { if (!p.includes("[")) return [p]; const all = each[p]; if (!all) throw new Error(`which pages has ${p}?`); return all.map((x) => p.replace(/\[\w+\]/, x)); }).sort();
}

if (import.meta.main) {
  const DB = process.env.WONDERS_DB ?? "data/wonders.db", OUT = "public/offline", NOTE = `${OUT}/list.json`, began = performance.now(), mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
  const files = (of: string[]) => of.map((f): [string, number, string] => { const b = readFileSync(f); return [f.slice("public".length), b.length, hash(b)]; });
  const made = hash(readFileSync("scripts/pocket.ts", "utf8") + readFileSync("lib/pocket.ts", "utf8") + readFileSync("data/db/wonders.json", "utf8") + readFileSync("data/mends.txt", "utf8")), old: List | null = existsSync(NOTE) ? JSON.parse(readFileSync(NOTE, "utf8")) : null;
  let words = old?.made === made && old.words.pieces.every(([name, size]) => existsSync(`${OUT}/${name}`) && statSync(`${OUT}/${name}`).size === size) ? old.words : undefined; // on this computer the same dictionary is not packed again for every build
  if (!words) {
    const { file, it } = pocket(DB); rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
    const pieces = Array.from({ length: Math.ceil(file.length / PIECE) }, (_, i) => file.subarray(i * PIECE, (i + 1) * PIECE)).map((b): [string, number] => { const name = `${hash(b)}.bin`; writeFileSync(`${OUT}/${name}`, b); return [name, b.length]; });
    words = { size: file.length, pieces, it };
  }
  /** Hundreds of small pictures travel in a few parcels: on a slow connection every single request costs a wait. A parcel is its files one after another. */
  const parcels = (all: [string, number, string][]) => { const out: [name: string, size: number, files: number][] = []; let now: Buffer[] = []; const shut = () => { if (!now.length) return; const b = Buffer.concat(now), name = `p-${hash(b)}.bin`; writeFileSync(`${OUT}/${name}`, b); out.push([name, b.length, now.length]); now = []; };
    for (const [path] of all) { now.push(readFileSync(`public${path}`)); if (now.reduce((n, b) => n + b.length, 0) > 1_200_000) shut(); } shut(); return out; };
  for (const f of existsSync(OUT) ? readdirSync(OUT) : []) if (f.startsWith("p-")) rmSync(`${OUT}/${f}`);
  const list = { shot: SHOT["3d"], pages: pages(), files: files([...walk("public/3d"), ...walk("public/emoji"), "public/icons.svg", "public/pcm.js", "public/app/icon-48.png"]), camera: files(walk("public/ocr").filter((f) => !f.endsWith("core-lstm.wasm.js"))) /* the plain reader is for browsers too old for this site */, words, parcels: [] as [string, number, number][] }; list.parcels = parcels(list.files);
  writeFileSync(NOTE, JSON.stringify({ made, version: hash(JSON.stringify(list)), ...list } satisfies List));
  const sum = (x: [string, number, string][]) => x.reduce((n, f) => n + f[1], 0); console.log(`Internetsiz nusxa tayyor: ${words.it.entries} so'z (${mb(words.size)}), ${list.pages.length} sahifa, ${list.files.length} rasm (${mb(sum(list.files))}), kamera ${mb(sum(list.camera))} (${((performance.now() - began) / 1000).toFixed(0)} s).`);
}
