import * as shelf from "#shelf";
import { NAME, UNSURE, type More, type Raw, type Row, type Sense } from "./rows.ts";
import { speller, stems } from "./stems.ts";
import { norm, queryLangs, uzToLatin, type Lang } from "./text.ts";
import { tongue, type Heard } from "./tongue.ts";

/** `head` is the language of `word`, `lang` the one in which it was found. `guess`: 1 when nobody has checked the Uzbek words, 2 the Russian ones. */
export type Hit = { id: number; word: string; head: Lang; pos: string; level: string | null; lang: Lang; matched: string; uz: string[]; ru: string[]; en: string[]; guess: number; /** the meaning in English, for results */ gloss?: string };
export type { Sense };
export type Entry = Omit<Hit, "lang" | "matched" | "gloss"> & Required<More>;
/** What the page of a word shows: its entries, and the words it is a form of ("left": "leave"). */
export type WordPage = { found: Entry[]; from: string[] };

/** The best translations stand first. Everyday words have a long tail of odd ones ("bag" can be a scarecrow in Russian): it is
    good for finding the word, but only confuses a learner, so it is not shown. A verb needs room for both aspects. */
function translations(row: Pick<Row, "uz" | "ru" | "en" | "level" | "pos">, lang?: Lang, matched?: string): Pick<Hit, Lang> {
  const most = !row.level ? 6 : row.pos === "verb" ? 4 : 3;
  const best = (l: Lang) => { const all = row[l] ? row[l].split("\n") : [], top = all.slice(0, most); return lang === l && matched && !top.includes(matched) ? [...top, matched] : top; }; // the word that was looked for is always seen
  return { uz: best("uz"), ru: best("ru"), en: best("en") };
}

const spelled = (query: string, lang: Lang) => norm(lang === "uz" ? uzToLatin(query) : query);
const spelt = (word: string) => (word === "cD" ? "CD" : word); // came so from its source
const hit = (r: Raw): Hit => {
  const matched = r.head === r.found ? r.word : r[r.found].split("\n").find((w) => norm(w) === r.at) ?? r.at;
  return { id: r.id, word: spelt(r.word), head: r.head, pos: r.pos, level: r.level, lang: r.found, matched, guess: r.guess, ...translations(r, r.head === r.found ? undefined : r.found, matched) };
};
const collect = (into: Map<number, Raw>, rows: Raw[]) => { for (const row of rows) if (!into.has(row.id)) into.set(row.id, row); };

const everyday = (r: Raw) => !!r.level && r.n < UNSURE;
function sameWord(query: string, limit: number, langs = queryLangs(query), words = false): Raw[] {
  const found = new Map<number, Raw>(), same = (l: Lang, key: string, most: number) => shelf.same(l, key, most, words);
  if (!norm(query)) return [];
  for (const lang of langs) collect(found, same(lang, spelled(query, lang), limit));
  if (langs.includes("en")) for (const base of bases(query)) collect(found, same("en", base, 8));
  // "kitoblar" stands somewhere as a translation of "Books"; whoever looks for it wants "kitob" as well. A headword or an everyday word needs no such help.
  if (![...found.values()].some((r) => everyday(r) || (r.head === r.found && r.pos && r.place < NAME))) for (const lang of langs) if (lang !== "en") for (const stem of stems(spelled(query, lang), lang)) collect(found, same(lang, stem, 8));
  // Whoever looks for "kitob" gets "book"; "giving", which an unchecked source calls "kitob" as well, helps only a word that has nothing better.
  const known = new Set([...found.values()].filter((r) => r.head !== r.found && r.n < UNSURE && r.place < NAME).map((r) => r.found)), kept = [...found.values()].filter((r) => r.n < UNSURE || !known.has(r.found));
  const seen = new Set(kept.map((r) => r.word)), all = [...found.values()].filter((r) => kept.includes(r) || seen.has(r.word));
  const place = (r: Raw) => (everyday(r) && r.n < 4 ? 0 : r.place < NAME ? 1 : 2); // a common word before a rare one with the same spelling, a name last: "mice" is mostly "mouse". A distant meaning of a common word has no such right
  return all.sort((a, b) => place(a) - place(b));
}

/** Entries for this very word or its dictionary form, without words that only begin with it. English headwords only, unless `every` is asked for. */
export const exact = (query: string, limit = 8, every = false): Hit[] => sameWord(query, limit, undefined, !every).slice(0, limit).map(hit);

/** A whole sentence, not "rose apple · thorn apple": the teacher gives only such ones as examples. */
export const isSentence = (x = ""): boolean => /^["'“‘]?[\p{Lu}\d]/u.test(x) && !x.includes(" · ") && x.split(" ").length > 2;
const gloss = (r: Raw) => { const s = r.more().senses?.find((x) => x.gloss)?.gloss ?? ""; return s.length > 110 ? `${s.slice(0, 109).replace(/\s+\S*$/, "")}…` : s; };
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
  if (same < limit) for (const lang of langs) collect(found, shelf.begins(lang, spelled(query, lang), limit));
  const hits = [...found.values()].slice(0, limit).map(shown), all = hits.slice(same);
  const rest = own !== "uz" && own !== "ru" ? all : [...all.filter((h) => h.head === own || h[own].length), ...all.filter((h) => h.head !== own && !h[own].length)];
  if (norm(query).length > SHORT) return [...hits.slice(0, same), ...rest];
  const solid = hits.slice(0, same).filter((h) => !slight(h, own)), seen = new Set(solid.map((h) => `${h.head}:${h.word}`)); // an empty entry of a word that stands there already adds nothing
  const poor = hits.slice(0, same).filter((h) => { const key = `${h.head}:${h.word}`; return slight(h, own) && !seen.has(key) && !!seen.add(key); });
  const first = rest.filter((h) => says(h, own)).slice(0, AHEAD); return [...solid, ...first, ...poor, ...rest.filter((h) => !first.includes(h))];
}

/** Base words of an English form: "went" gives "go", the British "recognised" gives "recognize". */
export function bases(word: string): string[] {
  const key = norm(word), found = shelf.basesOf(key), z = key.replace(/([iy])s(e|es|ed|er|ers|ing|ation|ations)$/, "$1z$2");
  return found.length || z === key ? found : [...(knows(z, "en") ? [z] : []), ...shelf.basesOf(z)];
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

let common: { word: string[]; near: ReturnType<typeof speller> } | undefined;
/** How usual a word is, from 0 (A1) to 1: of two words that are equally close, people mean the usual one. */
const usual = (word: string) => Math.min(1, ...queryLangs(word).flatMap((l) => shelf.same(l, spelled(word, l), 6, false)).filter(everyday).map((r) => ["A1", "A2", "B1", "B2", "C1", "C2"].indexOf(r.level!) / 6));
type Close = { d: number; word: string };
/** Everyday words spelled almost like this one, the likeliest first. */
function closest(query: string): Close[] {
  const forms = [...new Set(queryLangs(query).flatMap((lang) => { const q = spelled(query, lang); return lang === "uz" && /[w4]/.test(q) ? [q, q.replace(/w/g, "sh").replace(/4/g, "ch")] : [q]; }))].filter((q) => q.length > 2 && q.length < 25); if (!forms.length) return []; // "yaxwi", "4oy": so people write in messages
  if (!common) { const all = shelf.near(); common = { word: all.map((c) => c.word), near: speller(all.map((c) => c.key)) }; }
  const found = new Map<number, number>(), { word, near } = common; for (const q of forms) for (const { at, d } of near(q, forms[0].length > 5 ? 2 : 1.3)) if (d < (found.get(at) ?? 9)) found.set(at, d);
  const best = [...found].map(([at, d]) => ({ d, word: word[at] })).sort((x, y) => x.d - y.d || x.word.length - y.word.length).slice(0, 14).map((c) => ({ ...c, by: c.d + usual(c.word) * 0.35 }));
  return best.sort((x, y) => x.by - y.by).map(({ d, word }) => ({ d, word }));
}
/** So close that the word is surely meant: a letter or two, by the length of the word. */
const surely = (c: Close | undefined, typed: string): c is Close => { const n = norm(typed).length; return !!c && c.d <= (n < 4 ? 0.61 : n < 5 ? 0.71 : n < 8 ? 1.01 : 1.61); };
/** Everyday words spelled almost like a query that found nothing. */
export const suggest = (query: string, limit = 5): string[] => closest(query).slice(0, limit).map((c) => c.word);

export type Answer = { hits: Hit[]; near: string[]; /** the words of a phrase one by one */ split: boolean; /** the very word is not here: ask the web */ far: boolean; /** the right spelling, whose results these are */ fixed?: string };
/** What the search page shows: results; for a misspelled word those of the right one; else the pieces of a phrase, else words with a close spelling. */
export function answer(query: string, only?: Lang, reader?: Lang): Answer {
  const q = query.trim(), size = norm(q).length; if (!size) return { hits: [], near: [], split: false, far: false };
  const own = search(q, 30, only, reader), hits = own.length || !only ? own : search(q, 30, undefined, reader), same = sameWord(q, 8); // nothing in the chosen language: look in all of them
  const far = size > 2 && hits.length < 10 && !same.length, plain: Answer = { hits, near: [], split: false, far }; // ten words that begin like this: it is still being typed
  if (size < 3 || same.some((r) => everyday(r) && (r.head === "en" && r.found === "en" || queryLangs(q).some((l) => r.at === spelled(q, l))))) return plain;
  const close = closest(q), best = close[0], others = (from: number) => close.slice(from, from + 5).map((c) => c.word), sure = surely(best, q);
  const instead = (word: string, limit: number): Answer => { const right = search(word, limit, only, reader), all = right.length ? right : search(word, limit, undefined, reader), ids = new Set(all.map((h) => h.id)); return { hits: [...all, ...hits.filter((h) => !ids.has(h.id))].slice(0, 30), near: others(1).slice(0, 4), split: false, far, fixed: word }; };
  const itself = same.some((r) => r.place < NAME && r.at === spelled(q, r.found) && says(hit(r), reader));
  if (sure && best.d < 0.36 && !itself) return instead(best.word, hits.length ? 5 : 12); // only the apostrophe of o' and g', or x for h: "dost", "hayr"
  if (same.some((r) => everyday(r))) return plain;
  if (same.some((r) => r.place < NAME && says(hit(r), reader))) return sure && best.d < 0.61 && size > 4 ? { ...plain, near: others(0).slice(0, 3) } : plain; // a rare word, but perhaps a usual one was meant: "calender"
  if (hits.some((h) => h.level)) return plain; // the beginning of a usual word
  if (sure) return instead(best.word, 12);
  if (hits.length) return { ...plain, near: far ? others(0) : [] };
  const words = norm(q).split(/\s+/), mended = words.length > 1 && words.length < 9 ? words.map((w) => { if (sameWord(w, 1).length) return w; const c = closest(w)[0]; return surely(c, w) ? c.word : w; }).join(" ") : q;
  if (mended !== q && mended !== norm(q)) { const again = answer(mended, only, reader); if (again.hits.length) return { ...again, fixed: again.fixed ?? mended }; }
  const parts = pieces(q); return { hits: parts, split: parts.length > 0, far, near: parts.length ? [] : others(0) };
}

/** Everything under one headword. Without `of`, English comes first; an Uzbek or a Russian headword stands alone when there is no English one. */
export function entries(word: string, of?: Lang): Entry[] {
  const key = norm(word);
  for (const lang of of ? [of] : (["en", "ru", "uz"] as const)) {
    const found = shelf.under(lang, key);
    if (found.length) return found.map((r) => { const more = r.more(); return { id: r.id, word: spelt(r.word), head: r.head, pos: r.pos, level: r.level, guess: r.guess, ipa: more.ipa ?? {}, senses: (more.senses ?? []).map((s) => (s.example && /\s{3}/.test(s.example) ? { ...s, example: s.example.trim().replace(/\s{3,}/g, " · ") } : s)), synonyms: more.synonyms ?? [], ...translations(r) }; });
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
export const everydayWords = (gloss: boolean): string => shelf.learners().map((r) => {
  const { uz, ru } = translations(r), all = (list: string[]) => (list.length ? `|${list.map((w) => w.replace(/[|\t\n]/g, " ")).join("|")}|` : "");
  return [r.id, r.pos, r.level, r.guess, all([spelt(r.word)]), all(uz), all(ru), gloss ? (r.more().senses?.find((s) => s.gloss)?.gloss ?? "").replace(/\s+/g, " ").slice(0, 80) : ""].join("\t");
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
let daily: string[] | undefined;
export function wordOfTheDay(date = new Date()): Entry | undefined {
  const words = (daily ??= shelf.curated());
  return words.length ? entries(words[Math.floor(date.getTime() / 86_400_000) % words.length])[0] : undefined;
}

/** The same translated words of a level every time, up to 300, so progress on the journey can be counted. */
export const levelWords = (level: string, limit = 100) => shelf.levelled(level, limit);
/** What a word means, in English and in a few words: the English site shows it where the others show a translation. */
export const inEnglish = (word: string): string => { const s = entries(word, "en").flatMap((e) => e.senses).find((x) => x.gloss)?.gloss ?? ""; return s.length > 90 ? `${s.slice(0, 89).replace(/\s+\S*$/, "")}…` : s; };
/** Whether a word surely belongs to a language, in just this form. Names and translations that nobody has checked do not count: dictation would hear them everywhere. */
export const knows = (key: string, lang: Lang): boolean => shelf.sure(lang, key);
/** All those words of a language. */
export const listOf = (lang: Lang): string[] => shelf.sureWords(lang);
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
