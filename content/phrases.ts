import type { Text3 } from "./topics.ts";
export type Phrase = { en: string; uz: string; ru: string; example: string };
export type PhraseSet = { id: string; title: Text3; tip: Text3; phrases: Phrase[]; mistake: { wrong: string; right: string; why: Text3 } };

export const speaking: PhraseSet[] = [
  { id: "start", title: { uz: "Javobni boshlash", ru: "Начать ответ", en: "Starting an answer" },
    tip: { uz: "Savolni takrorlamang, darrov fikringizdan boshlang.", ru: "Не повторяйте вопрос, начните сразу со своей мысли.", en: "Skip repeating the question and open with your point." },
    phrases: [
      { en: "Off the top of my head,", uz: "Birdaniga xayolimga kelgani,", ru: "Первое, что приходит в голову,", example: "Off the top of my head, I'd say spring is my favourite season." },
      { en: "It depends on", uz: "Bu ... ga bog'liq", ru: "Это зависит от", example: "It depends on the weather and on who I'm with." },
      { en: "I've never really thought about it, but", uz: "Bu haqda o'ylab ko'rmaganman, lekin", ru: "Я никогда об этом не думал, но", example: "I've never really thought about it, but I suppose I prefer tea." },
    ],
    mistake: { wrong: "I am agree with this idea.", right: "I agree with this idea.", why: { uz: "Agree fe'l, oldiga am qo'yilmaydi.", ru: "Agree это глагол, am перед ним не нужен.", en: "Agree is a verb, so it does not take am." } } },
  { id: "time", title: { uz: "O'ylashga vaqt olish", ru: "Взять время подумать", en: "Buying time to think" },
    tip: { uz: "Jim qolgandan ko'ra qisqa ibora aytgan yaxshi.", ru: "Короткая фраза лучше, чем долгое молчание.", en: "A short phrase sounds better than a long silence." },
    phrases: [
      { en: "Let me think for a second.", uz: "Bir soniya o'ylab olay.", ru: "Дайте секунду подумать.", example: "Let me think for a second. It must have been two winters ago." },
      { en: "How shall I put it?", uz: "Qanday aytsam ekan?", ru: "Как бы это сказать?", example: "The film was, how shall I put it, a little too long." },
      { en: "What I mean is", uz: "Aytmoqchi bo'lganim", ru: "Я имею в виду, что", example: "What I mean is that the job was hard but fair." },
    ],
    mistake: { wrong: "I want to say you that...", right: "I want to tell you that...", why: { uz: "Kimga aytilgani ko'rsatilsa, tell ishlatiladi.", ru: "Если указано, кому говорят, нужен глагол tell.", en: "Use tell when you name the listener." } } },
  { id: "compare", title: { uz: "Solishtirish", ru: "Сравнение", en: "Comparing" },
    tip: { uz: "Farqni ayting, keyin bitta misol keltiring.", ru: "Назовите отличие и сразу дайте один пример.", en: "Name the difference, then give one example." },
    phrases: [
      { en: "far more ... than", uz: "... dan ancha ko'proq", ru: "гораздо более ..., чем", example: "Cycling is far more relaxing than driving here." },
      { en: "have little in common", uz: "o'xshash tomoni kam bo'lmoq", ru: "иметь мало общего", example: "My two brothers have little in common." },
      { en: "On the whole,", uz: "Umuman olganda,", ru: "В целом,", example: "On the whole, I'd rather live near the mountains." },
    ],
    mistake: { wrong: "This road is more longer.", right: "This road is longer.", why: { uz: "Longer allaqachon qiyosiy shakl, more ortiqcha.", ru: "Longer уже сравнительная форма, more лишнее.", en: "Longer is already comparative, so more is not needed." } } },
];

export const writing: PhraseSet[] = [
  { id: "open", title: { uz: "Kirish qismi", ru: "Вступление", en: "Opening" },
    tip: { uz: "Ikki gap yetadi: mavzu va sizning fikringiz.", ru: "Достаточно двух предложений: тема и ваша позиция.", en: "Two sentences are enough: the issue and your position." },
    phrases: [
      { en: "It is often argued that", uz: "Ko'pincha ... deb ta'kidlanadi", ru: "Часто утверждают, что", example: "It is often argued that homework does more harm than good." },
      { en: "This essay will examine", uz: "Ushbu inshoda ... ko'rib chiqiladi", ru: "В этом эссе рассматривается", example: "This essay will examine both views before giving my own." },
    ],
    mistake: { wrong: "Nowadays in the modern world today", right: "Today", why: { uz: "Uchala so'z bitta ma'noni beradi.", ru: "Все три выражения значат одно и то же.", en: "All three expressions say the same thing." } } },
  { id: "reason", title: { uz: "Sabab va natija", ru: "Причина и следствие", en: "Cause and result" },
    tip: { uz: "Har bir sababdan keyin natijasini yozing.", ru: "После каждой причины напишите её следствие.", en: "Follow every cause with its result." },
    phrases: [
      { en: "As a result,", uz: "Natijada,", ru: "В результате", example: "The bus line closed. As a result, more families bought cars." },
      { en: "This is largely because", uz: "Bunga asosiy sabab shuki,", ru: "Во многом это потому, что", example: "Rents have risen. This is largely because few flats are being built." },
      { en: "lead to", uz: "... ga olib kelmoq", ru: "приводить к", example: "Poor sleep can lead to mistakes at work." },
    ],
    mistake: { wrong: "The reason is because prices rose.", right: "The reason is that prices rose.", why: { uz: "Reason va because birga kelsa, sabab ikki marta aytiladi.", ru: "Reason и because вместе дважды называют причину.", en: "Reason and because state the cause twice." } } },
  { id: "close", title: { uz: "Xulosa", ru: "Заключение", en: "Closing" },
    tip: { uz: "Xulosada yangi fikr qo'shmang.", ru: "Не добавляйте в заключение новых идей.", en: "Do not add new ideas in the conclusion." },
    phrases: [
      { en: "To sum up,", uz: "Xulosa qilib aytganda,", ru: "Подводя итог,", example: "To sum up, small schools suit young children better." },
      { en: "On balance,", uz: "Hamma tomonini hisobga olsak,", ru: "С учётом всех доводов", example: "On balance, the benefits are greater than the costs." },
    ],
    mistake: { wrong: "In the conclusion, I think", right: "In conclusion,", why: { uz: "Bu ibora the siz ishlatiladi.", ru: "Это выражение употребляется без the.", en: "The fixed phrase has no the." } } },
];
