import path from "node:path";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { inflateRawSync } from "node:zlib";
import { distance, stems } from "./stems.ts";
import { norm, queryLangs, uzToLatin, type Lang } from "./text.ts";
import { tongue, type Heard } from "./tongue.ts";

/** `head` is the language of `word`, `lang` the one in which it was found. `guess`: 1 when nobody has checked the Uzbek words, 2 the Russian ones. */
export type Hit = { id: number; word: string; head: Lang; pos: string; level: string | null; lang: Lang; matched: string; uz: string[]; ru: string[]; en: string[]; guess: number; /** the meaning in English, for results */ gloss?: string };
export type Sense = { gloss?: string; example?: string; uz?: string; ru?: string };
export type Entry = Omit<Hit, "lang" | "matched" | "gloss"> & { ipa: { uk?: string; us?: string; any?: string }; senses: Sense[]; synonyms: string[] };
/** What the page of a word shows: its entries, and the words it is a form of ("left": "leave"). */
export type WordPage = { found: Entry[]; from: string[] };
type Row = { id: number; word: string; head: Lang; pos: string; level: string | null; guess: number; uz: string; ru: string; en: string; more: Uint8Array | null };

let db: DatabaseSync | undefined, book: Uint8Array | undefined;
const open = () => (db ??= new DatabaseSync(process.env.WONDERS_DB ?? path.join(process.cwd(), "data", "wonders.db"), { readOnly: true }));
/** Sound, meanings and synonyms are kept small in the database: scripts/build_dictionary.py deflates them with a list of usual phrases. */
function unpack(more: Uint8Array | null): Partial<Pick<Entry, "ipa" | "senses" | "synonyms">> {
  if (!more) return {};
  book ??= (open().prepare("SELECT value FROM book WHERE name = 'phrases'").get() as { value: Uint8Array }).value;
  return JSON.parse(inflateRawSync(more, book.length ? { dictionary: book } : {}).toString("utf8"));
}

/** The best translations stand first. Everyday words have a long tail of odd ones ("bag" can be a scarecrow in Russian): it is
    good for finding the word, but only confuses a learner, so it is not shown. A verb needs room for both aspects. */
function translations(row: Pick<Row, "uz" | "ru" | "en" | "level" | "pos">, lang?: Lang, matched?: string): Pick<Hit, Lang> {
  const most = !row.level ? 6 : row.pos === "verb" ? 4 : 3;
  const best = (l: Lang) => { const all = row[l] ? row[l].split("\n") : [], top = all.slice(0, most); return lang === l && matched && !top.includes(matched) ? [...top, matched] : top; }; // the word that was looked for is always seen
  return { uz: best("uz"), ru: best("ru"), en: best("en") };
}

/** Places in the order of results: scripts/build_dictionary.py gives them. */
const HEAD = 12, NAME = 30, FAR = 40, /** the place `n` of a spelling that nobody has checked */ UNSURE = 100;
const WORDS = `AND rank <> ${HEAD} AND rank < ${FAR}`; // entries with an English headword
// Sorting needs only the index; the long entries are opened for the few rows that are shown.
const FIND = (lang: Lang, where: string, only = "") => lang === "en"
  ? `SELECT e.*, e.lang AS head, e.key AS at, e.rank AS place, 0 AS n, 'en' AS found FROM (SELECT id FROM entry WHERE lang = ? AND ${where} ${only} ORDER BY rank, length(key), key, id LIMIT ?) best JOIN entry e ON e.id = best.id ORDER BY e.rank, length(e.key), e.key, e.id`
  : `SELECT e.*, e.lang AS head, best.key AS at, best.rank AS place, best.n, best.lang AS found FROM (SELECT * FROM term WHERE lang = ? AND ${where} ${only} ORDER BY rank >= ${FAR}, n >= ${UNSURE}, n > 0, rank, length(key), key, entry_id LIMIT ?) best JOIN entry e ON e.id = best.entry_id ORDER BY best.rank >= ${FAR}, best.n >= ${UNSURE}, best.n > 0, best.rank, length(best.key), best.key, e.id`;
const ready = new Map<string, StatementSync>();
const ask = (sql: string) => { let s = ready.get(sql); if (!s) ready.set(sql, s = open().prepare(sql)); return s; };

const spelled = (query: string, lang: Lang) => norm(lang === "uz" ? uzToLatin(query) : query);
type Raw = Row & { at: string; found: Lang; place: number; n: number };
const spelt = (word: string) => (word === "cD" ? "CD" : word); // came so from its source
const hit = (r: Raw): Hit => {
  const matched = r.head === r.found ? r.word : r[r.found].split("\n").find((w) => norm(w) === r.at) ?? r.at;
  return { id: r.id, word: spelt(r.word), head: r.head, pos: r.pos, level: r.level, lang: r.found, matched, guess: r.guess, ...translations(r, r.head === r.found ? undefined : r.found, matched) };
};
const collect = (into: Map<number, Raw>, rows: unknown[]) => { for (const row of rows as Raw[]) if (!into.has(row.id)) into.set(row.id, row); };

const everyday = (r: Raw) => !!r.level && r.n < UNSURE;
function sameWord(query: string, limit: number, langs = queryLangs(query), only = ""): Raw[] {
  const found = new Map<number, Raw>(), same = (l: Lang, key: string, most: number) => ask(FIND(l, "key = ?", only)).all(l, key, most);
  if (!norm(query)) return [];
  for (const lang of langs) collect(found, same(lang, spelled(query, lang), limit));
  if (langs.includes("en")) for (const base of bases(query)) collect(found, same("en", base, 8));
  // "kitoblar" stands somewhere as a translation of "Books"; whoever looks for it wants "kitob" as well. A headword or an everyday word needs no such help.
  if (![...found.values()].some((r) => everyday(r) || (r.head === r.found && r.pos && r.place < NAME))) for (const lang of langs) if (lang !== "en") for (const stem of stems(spelled(query, lang), lang)) collect(found, same(lang, stem, 8));
  // Whoever looks for "kitob" gets "book"; "giving", which an unchecked source calls "kitob" as well, helps only a word that has nothing better.
  const known = new Set([...found.values()].filter((r) => r.head !== r.found && r.n < UNSURE && r.place < NAME).map((r) => r.found)), kept = [...found.values()].filter((r) => r.n < UNSURE || !known.has(r.found));
  const words = new Set(kept.map((r) => r.word)), all = [...found.values()].filter((r) => kept.includes(r) || words.has(r.word));
  const place = (r: Raw) => (everyday(r) ? 0 : r.place < NAME ? 1 : 2); // a common word before a rare one with the same spelling, a name last: "mice" is mostly "mouse"
  return all.sort((a, b) => place(a) - place(b));
}

/** Entries for this very word or its dictionary form, without words that only begin with it. English headwords only, unless `every` is asked for. */
export const exact = (query: string, limit = 8, every = false): Hit[] => sameWord(query, limit, undefined, every ? "" : WORDS).slice(0, limit).map(hit);

const gloss = (r: Raw) => { const s = unpack(r.more).senses?.find((x) => x.gloss)?.gloss ?? ""; return s.length > 110 ? `${s.slice(0, 109).replace(/\s+\S*$/, "")}…` : s; };
const shown = (r: Raw): Hit => ({ ...hit(r), gloss: gloss(r) });

/** Of two or three letters hardly any is the word itself: "ch" is an abbreviation of Wednesday in Uzbek and the ending of Swiss addresses. Such an
    entry, or one without a translation, says little to somebody who is still typing "child". */
const SHORT = 3, AHEAD = 10;
const says = (h: Hit, own?: Lang) => (["en", "uz", "ru"] as const).some((l) => l !== h.head && (h.head === own || own === "en" || !own || l === own) && h[l].some((w) => norm(w) !== norm(h.word)));
const slight = (h: Hit, own?: Lang) => h.word.startsWith(".") || (h.head !== h.lang && h.matched.length <= 2 && h.matched[0] !== h.matched[0].toLowerCase()) || (h.head !== "en" && !h.en.length) || (!h.level && !says(h, own));

/** Searches every language the query can be in, or only the one that was asked for. Of the words that only begin like the
    query, those translated into the reader's language (`own`) come first. */
export function search(query: string, limit = 30, only?: Lang, own?: Lang): Hit[] {
  const langs = queryLangs(query).filter((l) => !only || l === only);
  if (!norm(query) || !langs.length) return [];
  const found = new Map<number, Raw>();
  collect(found, sameWord(query, limit, langs)); const same = found.size;
  if (same < limit) for (const lang of langs) { const q = spelled(query, lang); collect(found, ask(FIND(lang, "key > ? AND key < ?")).all(lang, q, q + "\u{10ffff}", limit)); }
  const hits = [...found.values()].slice(0, limit).map(shown), all = hits.slice(same);
  const rest = own !== "uz" && own !== "ru" ? all : [...all.filter((h) => h.head === own || h[own].length), ...all.filter((h) => h.head !== own && !h[own].length)];
  if (norm(query).length > SHORT) return [...hits.slice(0, same), ...rest];
  const solid = hits.slice(0, same).filter((h) => !slight(h, own)), seen = new Set(solid.map((h) => `${h.head}:${h.word}`)); // an empty entry of a word that stands there already adds nothing
  const poor = hits.slice(0, same).filter((h) => { const key = `${h.head}:${h.word}`; return slight(h, own) && !seen.has(key) && !!seen.add(key); });
  const first = rest.filter((h) => says(h, own)).slice(0, AHEAD); return [...solid, ...first, ...poor, ...rest.filter((h) => !first.includes(h))];
}

/** Base words of an English form: "went" gives "go", the British "recognised" gives "recognize". */
export function bases(word: string): string[] {
  const of = (key: string) => (open().prepare("SELECT base FROM form WHERE key = ? LIMIT 5").all(key) as { base: string }[]).map((r) => r.base);
  const key = norm(word), found = of(key), z = key.replace(/([iy])s(e|es|ed|er|ers|ing|ation|ations)$/, "$1z$2");
  return found.length || z === key ? found : [...(knows(z, "en") ? [z] : []), ...of(z)];
}

/** For a phrase that is not in the dictionary: its own pieces, the longest first ("a lot of people": "a lot of", "people"). */
export function pieces(query: string, limit = 30): Hit[] {
  const words = norm(query).split(/[\s,.!?;:]+/).filter(Boolean), found = new Map<number, Raw>();
  if (words.length < 2) return [];
  for (let i = 0; i < words.length;) {
    let size = Math.min(4, words.length - i), same: Raw[] = [];
    for (; size > 0 && !same.length; size--) same = sameWord(words.slice(i, i + size).join(" "), 8);
    collect(found, same.slice(0, 2));
    i += size + 1;
  }
  return [...found.values()].slice(0, limit).map(shown);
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

export type Answer = { hits: Hit[]; near: string[]; /** the words of a phrase one by one */ split: boolean; /** the very word is not here: ask the web */ far: boolean };
/** What the search page shows: results, else the pieces of a phrase, else words with a close spelling. */
export function answer(query: string, only?: Lang, reader?: Lang): Answer {
  const q = query.trim(); if (!norm(q)) return { hits: [], near: [], split: false, far: false };
  const own = search(q, 30, only, reader), hits = own.length || !only ? own : search(q, 30, undefined, reader); // nothing in the chosen language: look in all of them
  const parts = hits.length ? [] : pieces(q), far = norm(q).length > 2 && hits.length < 10 && !sameWord(q, 1).length; // ten words that begin like this: it is still being typed
  return { hits: hits.length ? hits : parts, split: parts.length > 0, far, near: far && !parts.length ? suggest(q) : [] };
}

/** Everything under one headword. Without `of`, English comes first; an Uzbek or a Russian headword stands alone when there is no English one. */
export function entries(word: string, of?: Lang): Entry[] {
  const rows = ask("SELECT *, lang AS head FROM entry WHERE lang = ? AND key = ? ORDER BY level IS NULL, level, curated DESC, id"), key = norm(word);
  for (const lang of of ? [of] : (["en", "ru", "uz"] as const)) {
    const found = rows.all(lang, key) as Row[];
    if (found.length) return found.map((r) => { const more = unpack(r.more); return { id: r.id, word: spelt(r.word), head: r.head, pos: r.pos, level: r.level, guess: r.guess, ipa: more.ipa ?? {}, senses: more.senses ?? [], synonyms: more.synonyms ?? [], ...translations(r) }; });
  }
  return [];
}

/** The page of a word. A mere form ("went") has none of its own and only says where to `go`. */
export function pageOf(word: string, of?: Lang): WordPage | { go: string } | null {
  const found = entries(word, of), from = of && of !== "en" ? [] : bases(word);
  if ((!found.length || found[0].head !== "en") && !of && from.length) return { go: from[0] };
  return found.length ? { found, from } : null;
}

/** The everyday words for lib/quick.ts, the most usual first: id, part of speech, level, unchecked languages, |word|, |Uzbek|, |Russian|, meaning. */
export const everydayWords = (gloss: boolean): string => (open().prepare("SELECT *, lang AS head FROM entry WHERE lang = 'en' AND level IS NOT NULL ORDER BY rank, length(key), key, id").all() as Row[]).map((r) => {
  const { uz, ru } = translations(r), all = (list: string[]) => (list.length ? `|${list.map((w) => w.replace(/[|\t\n]/g, " ")).join("|")}|` : "");
  return [r.id, r.pos, r.level, r.guess, all([spelt(r.word)]), all(uz), all(ru), gloss ? (unpack(r.more).senses?.find((s) => s.gloss)?.gloss ?? "").replace(/\s+/g, " ").slice(0, 80) : ""].join("\t");
}).join("\n");

/** The first translation in each language, for lists and cards. */
export function brief(word: string): { word: string; uz: string; ru: string } {
  const all = entries(word, "en"), found = all.length ? all : bases(word).flatMap((b) => entries(b, "en"));
  return { word, uz: found.find((e) => e.uz.length)?.uz[0] ?? "", ru: found.find((e) => e.ru.length)?.ru[0] ?? "" };
}

/** The words of the coming days, today first, each with the number of its day: the page is made once a day, and the browser takes the word of its own day. */
export function wordsOfTheDays(days: number, from = new Date()): { day: number; word: string; uz: string[]; ru: string[]; example: string }[] {
  const first = Math.floor(from.getTime() / 86_400_000);
  return Array.from({ length: days }, (_, i) => first + i).flatMap((day) => { const w = wordOfTheDay(new Date(day * 86_400_000)); return w ? [{ day, word: w.word, uz: w.uz.slice(0, 3), ru: w.ru.slice(0, 3), example: w.senses[0]?.example ?? "" }] : []; });
}
/** Finding these words reads the whole dictionary, so it is done once, not once for every day and language. */
let daily: { key: string }[] | undefined;
export function wordOfTheDay(date = new Date()): Entry | undefined {
  const words = (daily ??= open().prepare("SELECT DISTINCT key FROM entry WHERE curated = 1 ORDER BY key").all() as { key: string }[]);
  return words.length ? entries(words[Math.floor(date.getTime() / 86_400_000) % words.length].key)[0] : undefined;
}

/** The same translated words of a level every time, up to 300, so progress on the journey can be counted. */
export function levelWords(level: string, limit = 100): { word: string; uz: string[]; ru: string[] }[] {
  const rows = open().prepare("SELECT word, uz, ru FROM level_word WHERE level = ? ORDER BY place LIMIT ?").all(level, limit) as { word: string; uz: string; ru: string }[];
  return rows.map((r) => ({ word: r.word, uz: JSON.parse(r.uz), ru: JSON.parse(r.ru) }));
}
const SURE = (lang: Lang) => (lang === "en" ? `entry WHERE lang = ? AND rank < ${NAME}` : `term WHERE lang = ? AND rank < ${NAME} AND n < ${UNSURE}`);
/** Whether a word surely belongs to a language, in just this form. Names and translations that nobody has checked do not count: dictation would hear them everywhere. */
export const knows = (key: string, lang: Lang): boolean => !!ask(`SELECT 1 FROM ${SURE(lang)} AND key = ? LIMIT 1`).get(lang, key);
/** All those words of a language. */
export const listOf = (lang: Lang): string[] => (open().prepare(`SELECT DISTINCT key FROM ${SURE(lang)}`).all(lang) as { key: string }[]).map((r) => r.key);
/** Which words of a text are English. A name inside a sentence may be read by either voice; an ending like -lar or -ning is Uzbek. */
export function heard(text: string): Heard {
  const en = new Set<string>(), both = new Set<string>();
  for (const { 0: word, index } of text.matchAll(/[A-Za-z]+(?:'[A-Za-z]+)*/g)) {
    const w = norm(word); if (both.has(w) || (word.length === 1 && !/[aAI]/.test(word)) || (word.length < 4 && /\d\s?$/.test(text.slice(Math.max(0, index - 2), index)))) continue; // a letter of a formula, "5 sm"
    const sure = tongue(w), english = sure === 4 || /^(i|you|he|she|it|we|they|who|that|there|what|let)'(m|re|s|ve|ll|d)$|n't$/.test(w) || knows(w, "en") || bases(w).some((b) => knows(b, "en")); if (!english) continue;
    const name = /^[A-Z]/.test(word) && word !== "I" && /[\p{L},]\s+(\*\*)?$/u.test(text.slice(Math.max(0, index - 6), index)), uzbek = sure <= -3 || knows(w, "uz") || /(lar|ning|dagi|moq|cha|lik|adi|ydi|gan|ish)$/.test(w) && sure < 0;
    if (word !== "I" && (name || uzbek)) { both.add(w); en.delete(w); } else en.add(w);
  }
  return { en: [...en], both: [...both] };
}
