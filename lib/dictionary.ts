import path from "node:path";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { distance, stems } from "./stems.ts";
import { norm, queryLangs, uzToLatin, type Lang } from "./text.ts";

export type Hit = { id: number; word: string; pos: string; level: string | null; lang: Lang; matched: string; uz: string[]; ru: string[]; /** the meaning in English, for results */ gloss?: string };
export type Sense = { gloss: string | null; example: string | null; uz?: string; ru?: string };
export type Entry = Omit<Hit, "lang" | "matched" | "gloss"> & { ipa: { uk?: string; us?: string; any?: string }; senses: Sense[]; synonyms: string[] };

const RANK = "CASE e.level WHEN 'A1' THEN 0 WHEN 'A2' THEN 1 WHEN 'B1' THEN 2 WHEN 'B2' THEN 3 WHEN 'C1' THEN 4 WHEN 'C2' THEN 5 ELSE 9 END";
let db: DatabaseSync | undefined;
const open = () => (db ??= new DatabaseSync(process.env.WONDERS_DB ?? path.join(process.cwd(), "data", "wonders.db"), { readOnly: true }));

/** The best translations stand first. Everyday words have a long tail of odd ones ("bag" can be a scarecrow in Russian): it is
    good for finding the word, but only confuses a learner, so it is not shown. A verb needs room for both aspects. */
function translations({ id, level, pos, lang, matched }: Pick<Hit, "id" | "level" | "pos"> & Partial<Pick<Hit, "lang" | "matched">>) {
  const most = !level ? 6 : pos === "verb" ? 4 : 3;
  const rows = open().prepare("SELECT lang, word FROM term WHERE entry_id = ? AND lang <> 'en' ORDER BY n").all(id) as { lang: string; word: string }[];
  const best = (l: Lang) => { const all = rows.filter((r) => r.lang === l).map((r) => r.word), top = all.slice(0, most); return lang === l && matched && all.includes(matched) && !top.includes(matched) ? [...top, matched] : top; }; // the word that was looked for is always seen
  return { uz: best("uz"), ru: best("ru") };
}

// Sorting needs only the index; the 600,000 long entries are opened for the few rows that are shown.
const FIND = (where: string) => `SELECT e.id, e.word, e.pos, e.level, t.lang, t.word AS matched
  FROM (SELECT rowid AS r FROM term WHERE lang = ? AND ${where} ORDER BY n > 0, rank, length(key), key, entry_id LIMIT ?) best
  JOIN term t ON t.rowid = best.r JOIN entry e ON e.id = t.entry_id ORDER BY t.n > 0, t.rank, length(t.key), t.key, e.id`;

const spelled = (query: string, lang: Lang) => norm(lang === "uz" ? uzToLatin(query) : query);
const collect = (into: Map<number, Hit>, rows: unknown[]) => { for (const row of rows as Hit[]) if (!into.has(row.id)) into.set(row.id, row); };

function sameWord(query: string, limit: number, langs = queryLangs(query)): Hit[] {
  const found = new Map<number, Hit>(), same = open().prepare(FIND("key = ?"));
  if (!norm(query)) return [];
  for (const lang of langs) collect(found, same.all(lang, spelled(query, lang), limit));
  if (langs.includes("en")) for (const base of bases(query)) collect(found, same.all("en", base, 8));
  if (!found.size) for (const lang of langs) if (lang !== "en") for (const stem of stems(spelled(query, lang), lang)) collect(found, same.all(lang, stem, 8));
  const all = [...found.values()]; // a common word before a rare one with the same spelling: "mice" is mostly "mouse"
  return [...all.filter((h) => h.level), ...all.filter((h) => !h.level)];
}

/** Entries for this very word or its dictionary form, without words that only begin with it. */
export const exact = (query: string, limit = 8): Hit[] => sameWord(query, limit).slice(0, limit).map((h) => ({ ...h, ...translations(h) }));

const gloss = (id: number) => { const s = (JSON.parse((open().prepare("SELECT senses FROM entry WHERE id = ?").get(id) as { senses: string }).senses) as Sense[]).find((x) => x.gloss)?.gloss ?? ""; return s.length > 110 ? `${s.slice(0, 109).replace(/\s+\S*$/, "")}…` : s; };

/** Searches every language the query can be in, or only the one that was asked for. Of the words that only begin like the
    query, those translated into the reader's language (`own`) come first. */
export function search(query: string, limit = 30, only?: Lang, own?: Lang): Hit[] {
  const langs = queryLangs(query).filter((l) => !only || l === only);
  if (!norm(query) || !langs.length) return [];
  const found = new Map<number, Hit>(), begins = open().prepare(FIND("key > ? AND key < ?"));
  collect(found, sameWord(query, limit, langs)); const same = found.size;
  const longer = new Map<number, Hit>();
  for (const lang of langs) { const q = spelled(query, lang); collect(longer, begins.all(lang, q, q + "\u{10ffff}", limit)); }
  collect(found, [...longer.values()]);
  const hits = [...found.values()].slice(0, limit).map((h) => ({ ...h, ...translations(h), gloss: gloss(h.id) }));
  if (own !== "uz" && own !== "ru") return hits;
  const rest = hits.slice(same); return [...hits.slice(0, same), ...rest.filter((h) => h[own].length), ...rest.filter((h) => !h[own].length)];
}

/** Base words of an English form: "went" gives "go", the British "recognised" gives "recognize". */
export function bases(word: string): string[] {
  const of = (key: string) => (open().prepare("SELECT base FROM form WHERE key = ? LIMIT 5").all(key) as { base: string }[]).map((r) => r.base);
  const key = norm(word), found = of(key), z = key.replace(/([iy])s(e|es|ed|er|ers|ing|ation|ations)$/, "$1z$2");
  return found.length || z === key ? found : [...(knows(z, "en") ? [z] : []), ...of(z)];
}

/** For a phrase that is not in the dictionary: its own pieces, the longest first ("a lot of people": "a lot of", "people"). */
export function pieces(query: string, limit = 30): Hit[] {
  const words = norm(query).split(/[\s,.!?;:]+/).filter(Boolean), found = new Map<number, Hit>();
  if (words.length < 2) return [];
  for (let i = 0; i < words.length;) {
    let size = Math.min(4, words.length - i), same: Hit[] = [];
    for (; size > 0 && !same.length; size--) same = sameWord(words.slice(i, i + size).join(" "), 8);
    collect(found, same.slice(0, 2));
    i += size + 1;
  }
  return [...found.values()].slice(0, limit).map((h) => ({ ...h, ...translations(h), gloss: gloss(h.id) }));
}

let common: { key: string; word: string }[] | undefined;
/** Everyday words spelled almost like a query that found nothing. */
export function suggest(query: string, limit = 5): string[] {
  const forms = [...new Set(queryLangs(query).map((lang) => norm(lang === "uz" ? uzToLatin(query) : query)))].filter((q) => q.length > 2 && q.length < 25);
  if (!forms.length) return [];
  common ??= open().prepare("SELECT key, word FROM near").all() as { key: string; word: string }[];
  const near = common.flatMap((c) => { const d = Math.min(...forms.map((q) => distance(q, c.key, q.length > 5 ? 2 : 1) + (q[0] === c.key[0] ? 0 : 0.5))); return d <= 2.5 && d <= (forms[0].length > 5 ? 2.5 : 1.5) ? [{ d, word: c.word }] : []; });
  return near.sort((a, b) => a.d - b.d || a.word.length - b.word.length).slice(0, limit).map((x) => x.word);
}

export function entries(word: string): Entry[] {
  const rows = open().prepare(`SELECT e.* FROM entry e WHERE e.key = ? ORDER BY ${RANK}, e.curated DESC, e.id`).all(norm(word)) as Record<string, any>[];
  return rows.map((r) => ({ id: r.id, word: r.word, pos: r.pos, level: r.level, ipa: JSON.parse(r.ipa), senses: JSON.parse(r.senses), synonyms: JSON.parse(r.synonyms), ...translations(r as Hit) }));
}

/** The first translation in each language, for lists and cards. */
export function brief(word: string): { word: string; uz: string; ru: string } {
  const all = entries(word), found = all.length ? all : bases(word).flatMap((b) => entries(b));
  return { word, uz: found.find((e) => e.uz.length)?.uz[0] ?? "", ru: found.find((e) => e.ru.length)?.ru[0] ?? "" };
}

export function wordOfTheDay(date = new Date()): Entry | undefined {
  const words = open().prepare("SELECT DISTINCT key FROM entry WHERE curated = 1 ORDER BY key").all() as { key: string }[];
  return words.length ? entries(words[Math.floor(date.getTime() / 86_400_000) % words.length].key)[0] : undefined;
}

/** The same translated words of a level every time, up to 300, so progress on the journey can be counted. */
export function levelWords(level: string, limit = 100): { word: string; uz: string[]; ru: string[] }[] {
  const rows = open().prepare("SELECT word, uz, ru FROM level_word WHERE level = ? ORDER BY place LIMIT ?").all(level, limit) as { word: string; uz: string; ru: string }[];
  return rows.map((r) => ({ word: r.word, uz: JSON.parse(r.uz), ru: JSON.parse(r.ru) }));
}
let has: StatementSync | undefined;
/** Whether a word stands in the dictionary in just this form. */
export const knows = (key: string, lang: Lang): boolean => !!(has ??= open().prepare("SELECT 1 FROM term WHERE lang = ? AND key = ? LIMIT 1")).get(lang, key);
/** Every word of a language. */
export const listOf = (lang: Lang): string[] => (open().prepare("SELECT DISTINCT key FROM term WHERE lang = ?").all(lang) as { key: string }[]).map((r) => r.key);
