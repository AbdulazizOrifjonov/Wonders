// What lib/dictionary.ts needs from a dictionary. "#shelf" (package.json, "imports") is lib/shelf.ts on the server, which reads the big
// database, and lib/pocket.ts in the browser, which reads the small file kept on the device for the time without internet.
import type { Lang } from "./text.ts";

export type Sense = { gloss?: string; example?: string; uz?: string; ru?: string };
export type More = { ipa?: { uk?: string; us?: string; any?: string }; senses?: Sense[]; synonyms?: string[] };
/** An entry; the translations stand one on a line. `more` is opened only for the few rows that are shown. */
export type Row = { id: number; word: string; head: Lang; pos: string; level: string | null; guess: number; uz: string; ru: string; en: string; more: () => More };
/** An entry under the spelling `at`, in the language in which it was `found`. */
export type Raw = Row & { at: string; found: Lang; place: number; n: number };
/** Places in the order of results: scripts/build_dictionary.py gives them. */
export const HEAD = 12, NAME = 30, FAR = 40, /** the place `n` of a spelling that nobody has checked */ UNSURE = 100;

export type Shelf = {
  /** Entries under this very spelling, the best first; `words` leaves out Uzbek and Russian headwords and far names. */
  same(lang: Lang, key: string, most: number, words: boolean): Raw[];
  /** Entries under the spellings that only begin like this, the best first. */
  begins(lang: Lang, start: string, most: number): Raw[];
  /** Everything under one headword, the learner's words first. */
  under(lang: Lang, key: string): Row[];
  /** The words that a form belongs to. */
  basesOf(key: string): string[];
  /** Everyday words in three languages, with their usual spelling. */
  near(): { key: string; word: string }[];
  /** English words with a level, the most usual first. */
  learners(): Row[];
  /** The words that were checked one by one. */
  curated(): string[];
  levelled(level: string, limit: number): { word: string; uz: string[]; ru: string[] }[];
  /** Whether the word surely belongs to the language: no names, no unchecked translations. */
  sure(lang: Lang, key: string): boolean;
  sureWords(lang: Lang): string[];
};
