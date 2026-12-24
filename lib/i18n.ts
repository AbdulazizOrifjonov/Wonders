import { lang } from "next/root-params";
import { ui } from "./ui";

const uz = {
  placeholder: "So'z yozing: book, kitob, книга",
  search: "Qidirish", today: "Kun so'zi", journey: "Yo'l xaritasi", results: "ta natija", none: "Hech narsa topilmadi", noneHint: "Imlosini tekshiring yoki so'zning boshini yozing.",
  noTranslation: "Tarjimasi hali yo'q", synonyms: "Sinonimlar", meanings: "Ma'nolari", listen: "Tinglash", slow: "Sekin", back: "Orqaga",
};
const ru: typeof uz = {
  placeholder: "Введите слово: book, kitob, книга",
  search: "Поиск", today: "Слово дня", journey: "Карта пути", results: "результатов", none: "Ничего не найдено", noneHint: "Проверьте написание или введите начало слова.",
  noTranslation: "Перевода пока нет", synonyms: "Синонимы", meanings: "Значения", listen: "Слушать", slow: "Медленно", back: "Назад",
};
const en: typeof uz = {
  placeholder: "Type a word: book, kitob, книга",
  search: "Search", today: "Word of the day", journey: "Roadmap", results: "results", none: "Nothing found", noneHint: "Check the spelling or type the start of the word.",
  noTranslation: "No translation yet", synonyms: "Synonyms", meanings: "Meanings", listen: "Listen", slow: "Slowly", back: "Back",
};
const all = { uz, ru, en };
export type Locale = keyof typeof all;

/** The language is the first folder of the page (app/[lang]); next.config.ts leads every visitor to the folder of the language in their cookie. */
export async function getText() {
  const saved = await lang();
  const locale: Locale = saved === "ru" || saved === "en" ? saved : "uz";
  return { locale, t: { ...all[locale], ...ui(locale) } };
}
