// The six voices that can read aloud, three for the girls among the teachers and three for the boys. Each has a voice of a real speaker of every language; children and the deep voice are
// made from it by playing it a little faster or slower (`shift`), which moves the whole timbre and not only the note.
// Russian is read by the newer voices that know many languages: measured with UTMOS they sound more natural (4.1 to 4.2 of 5) than the two
// Russian ones (3.9), do not break off, and say the English words of a Russian answer themselves.
// The numbers are measured: a pitch bent far by the speech service sounds like a machine (2.5 of 5), a changed speed does not (3.8 to 4.2).
import type { T3 } from "../content/grammar.ts";
import type { Lang } from "./text.ts";

export type Take = { voice: string; /** the voice of Gemini, when the owner has added a key */ google?: string; /** percent */ pitch?: number; rate?: number; shift?: number };
export type Person = { name: string; sex: "f" | "m"; look: string; about: T3; takes: Record<Lang, Take>; sample: Record<Lang, string> };
const SAY = (name: { uz: string; ru: string; en: string }, uz: string, ru: string, en: string): Record<Lang, string> => ({ uz: `Salom! Mening ismim ${name.uz}. ${uz}`, ru: `Привет! Меня зовут ${name.ru}. ${ru}`, en: `Hello! My name is ${name.en}. ${en}` });

export const PEOPLE = {
  madina: { name: "Madina", sex: "f", look: "robotGirl", about: ["Ayol ovozi: iliq va tabiiy", "Женский голос: тёплый и естественный", "A woman's voice, warm and natural"],
    takes: { uz: { voice: "uz-UZ-MadinaNeural", google: "Sulafat" }, ru: { voice: "en-US-AvaMultilingualNeural" }, en: { voice: "en-US-AvaNeural" } },
    sample: SAY({ uz: "Madina", ru: "Мадина", en: "Madina" }, "Bugun yangi so'zlarni birga o'rganamiz.", "Сегодня мы вместе выучим новые слова.", "Today we will learn new words together.") },
  sardor: { name: "Sardor", sex: "m", look: "robot", about: ["Erkak ovozi: xotirjam va aniq", "Мужской голос: спокойный и чёткий", "A man's voice, calm and clear"],
    takes: { uz: { voice: "uz-UZ-SardorNeural", google: "Iapetus" }, ru: { voice: "en-US-AndrewMultilingualNeural" }, en: { voice: "en-US-SteffanNeural" } },
    sample: SAY({ uz: "Sardor", ru: "Сардор", en: "Sardor" }, "Savolingizni bering, sodda qilib tushuntiraman.", "Задайте вопрос, и я объясню простыми словами.", "Ask me a question and I will explain it simply.") },
  lola: { name: "Lola", sex: "f", look: "robotGirlHappy", about: ["Qiz bola ovozi: jarangdor", "Голос девочки: звонкий", "A little girl's voice, bright"],
    takes: { uz: { voice: "uz-UZ-MadinaNeural", google: "Leda", pitch: -5, shift: 1.2 }, ru: { voice: "en-US-EmmaMultilingualNeural", pitch: -3, shift: 1.2 }, en: { voice: "en-US-AnaNeural" } },
    sample: SAY({ uz: "Lola", ru: "Лола", en: "Lola" }, "Kelinglar, o'ynab-o'ynab o'rganamiz!", "Давайте играть и учиться!", "Come on, let's play and learn!") },
  ali: { name: "Ali", sex: "m", look: "robotHappy", about: ["O'g'il bola ovozi: sho'x", "Голос мальчика: озорной", "A boy's voice, playful"],
    takes: { uz: { voice: "uz-UZ-SardorNeural", google: "Puck", shift: 1.3 }, ru: { voice: "en-US-BrianMultilingualNeural", shift: 1.3 }, en: { voice: "en-US-BrianNeural", shift: 1.3 } },
    sample: SAY({ uz: "Ali", ru: "Али", en: "Ali" }, "Men ham ingliz tilini o'rganyapman!", "Я тоже учу английский!", "I am learning English too!") },
  nilufar: { name: "Nilufar", sex: "f", look: "robotGirlWink", about: ["Yosh qiz ovozi: quvnoq", "Голос девушки: весёлый", "A young woman's voice, cheerful"],
    takes: { uz: { voice: "uz-UZ-MadinaNeural", google: "Laomedeia", pitch: 4, rate: 1.08, shift: 1.04 }, ru: { voice: "en-US-EmmaMultilingualNeural", rate: 1.03 }, en: { voice: "en-US-EmmaNeural", rate: 1.03 } },
    sample: SAY({ uz: "Nilufar", ru: "Нилуфар", en: "Nilufar" }, "Zo'r kayfiyat bilan boshlaymizmi?", "Начнём с хорошим настроением?", "Shall we start with a smile?") },
  botir: { name: "Botir", sex: "m", look: "robotProud", about: ["Yo'g'on erkak ovozi: salobatli", "Низкий мужской голос: солидный", "A deep man's voice, confident"],
    takes: { uz: { voice: "uz-UZ-SardorNeural", google: "Algenib", pitch: -8, shift: 0.94 }, ru: { voice: "en-US-BrianMultilingualNeural", shift: 0.92 }, en: { voice: "en-US-ChristopherNeural", pitch: -4, shift: 0.95 } },
    sample: SAY({ uz: "Botir", ru: "Батыр", en: "Botir" }, "Shoshilmang, hammasini tartib bilan ko'rib chiqamiz.", "Не спешите, разберём всё по порядку.", "Take your time, we will go through everything in order.") },
} satisfies Record<string, Person>;
export type Who = keyof typeof PEOPLE;
/** Who can be the teacher: two robots and two people with a face that speaks (lib/face.ts). Girls speak with the voices of women, boys with those of men. */
export const FACES = ["personScarf", "personDoppi"] as const;
export type Face = (typeof FACES)[number];
export const isFace = (x: string): x is Face => (FACES as readonly string[]).includes(x);
export const TEACHERS = { robotGirl: "f", robot: "m", personScarf: "f", personDoppi: "m" } as const;
export type Teacher = keyof typeof TEACHERS;
export const isTeacher = (x: unknown): x is Teacher => typeof x === "string" && Object.hasOwn(TEACHERS, x);
/** The two robots in 3D. */
export const BOTS = ["robot", "robotGirl"] as const;
export type Bot = (typeof BOTS)[number];
export const botOf = (who: Who): Bot => (PEOPLE[who].sex === "f" ? "robotGirl" : "robot");
export const isWho = (x: unknown): x is Who => typeof x === "string" && Object.hasOwn(PEOPLE, x);
export const person = (who: Who): Person => PEOPLE[who];
export const shiftOf = (who: Who, lang: Lang) => person(who).takes[lang].shift ?? 1;
