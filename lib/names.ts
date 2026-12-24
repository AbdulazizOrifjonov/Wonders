import type { Ui } from "./ui";

// What the browser needs of the interface texts. It stands apart from lib/ui.ts, which holds every text in three languages and stays on the server.
const POS: Record<string, readonly [string, string, string]> = {
  noun: ["ot", "существительное", "noun"], verb: ["fe'l", "глагол", "verb"], adjective: ["sifat", "прилагательное", "adjective"], adverb: ["ravish", "наречие", "adverb"],
  pronoun: ["olmosh", "местоимение", "pronoun"], preposition: ["predlog", "предлог", "preposition"], conjunction: ["bog'lovchi", "союз", "conjunction"],
  determiner: ["aniqlovchi", "определитель", "determiner"], number: ["son", "числительное", "number"], interjection: ["undov", "междометие", "interjection"], phrase: ["ibora", "фраза", "phrase"], name: ["nom", "название", "name"], proverb: ["maqol", "пословица", "proverb"], numeral: ["son", "числительное", "number"], abbreviation: ["qisqartma", "сокращение", "abbreviation"],
};
export const posName = (pos: string, locale: "uz" | "ru" | "en") => POS[pos]?.[{ uz: 0, ru: 1, en: 2 }[locale]] ?? pos;

/** The page of a word. English is the usual language; "don" is also an Uzbek word and then says so. */
export const wordPage = (word: string, of: "uz" | "ru" | "en" = "en") => `/word/${encodeURIComponent(word)}${of === "en" ? "" : `/${of}`}`;

const WORD = ["back", "baseForm", "listen", "listen2", "slow", "save", "saved", "toGroup", "close", "groupName", "create", "askTutor", "noTranslation", "guessNote", "meanings", "synonyms", "inUzbek", "inRussian", "inEnglish", "none", "noneHint", "search", "failed"] as const;
/** The texts of the word page: components/WordHost.tsx can open it on top of any other page. */
export type WordUi = Pick<Ui & Record<"back" | "listen" | "slow" | "noTranslation" | "meanings" | "synonyms" | "none" | "noneHint" | "search", string>, (typeof WORD)[number]>;
export const wordTexts = (t: Record<(typeof WORD)[number], string>) => Object.fromEntries(WORD.map((k) => [k, t[k]])) as WordUi;
