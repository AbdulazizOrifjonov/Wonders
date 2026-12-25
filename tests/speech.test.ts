import assert from "node:assert/strict";
import test from "node:test";
import { MOODS, moodOf, pose, REST } from "../lib/mood.ts";
import { breaths } from "../lib/breath.ts";
import { heard } from "../lib/dictionary.ts";
import { captions, chosen, cry, forRussian, forTurkish, isBye, lips, question, short, spoken } from "../lib/speech.ts";
import { pickVoice, voicesFor } from "../lib/voices.ts";

const text = (t: string) => ({ parts: [{ kind: "text" as const, text: t }] });
const card = (word: string) => ({ word, uz: `${word}-uz`, ru: `${word}-ru` });

test("every mood is a whole pose of plain numbers", () => {
  for (const m of MOODS) { const p = pose(m); assert.deepEqual(Object.keys(p).sort(), Object.keys(REST).sort(), m); assert.ok(Object.values(p).every(Number.isFinite), m); }
});
test("the feeling follows the answer", () => {
  assert.equal(moodOf(text("Salom! Men Wonders ustoziman.")), "happy"); assert.equal(moodOf(text("Buni tushunmadim. Men lug'at asosida javob beraman.")), "sorry");
  assert.equal(moodOf(text("Men biladigan xatolar topilmadi.")), "proud"); assert.equal(moodOf({ parts: [], bad: "error" }), "sorry");
  assert.equal(moodOf({ parts: [{ kind: "text", text: "Keling, tekshiramiz." }, { kind: "quiz", items: [] }] }), "wink"); assert.equal(moodOf({ parts: [{ kind: "cards", title: "", words: [card("a"), card("b"), card("c")] }] }), "happy");
  assert.equal(moodOf(text("**Present Perfect**\nHozirgacha bo'lgan ish.")), "explain");
});
test("each language gets its own voice inside one answer", () => {
  const say = spoken(text("**improve** /ɪmˈpruːv/ · yaxshilamoq\nDarajasi: B1"), "uz");
  assert.deepEqual(say.map((s) => [s.lang, s.text]), [["en", "improve,"], ["uz", "yaxshilamoq."], ["uz", "Darajasi:"], ["uz", "B1."]]); // the comma stays with the word before it, a line ends with a full stop
  assert.ok(!say.some((s) => /[ɪˈː/*·]/.test(s.text)));
  assert.deepEqual(spoken(text("Слово **went** это прошедшее время."), "ru").map((s) => s.lang), ["ru", "en", "ru"]);
  assert.deepEqual(spoken(text("Yesterday I went to school with my friends."), "uz").map((s) => s.lang), ["en"]);
  assert.deepEqual(spoken(text("Kecha bo'lgan ish uchun fe'lning ikkinchi shakli kerak."), "uz").map((s) => s.lang), ["uz"]);
});
test("a long answer is shortened and long sentences are cut", () => {
  const say = spoken({ parts: [{ kind: "cards", title: "x", words: Array.from({ length: 9 }, (_, i) => card(`word${i}`)) }] }, "uz");
  assert.equal(say.filter((s) => s.lang === "en").length, 4); assert.match(say.at(-1)!.text, /ekranda/);
  const parts = short([{ text: "Bu juda uzun gap, ".repeat(30).trim(), lang: "uz" }]); assert.ok(parts.length > 2 && parts.every((p) => p.text.length <= 170)); assert.equal(parts.map((p) => p.text).join(" "), "Bu juda uzun gap, ".repeat(30).trim());
  assert.ok(spoken(text("Juda uzun matn bu yerda turibdi. ".repeat(80)), "uz").map((s) => s.text).join("").length < 1000);
});
test("pieces of one sentence share a line on the screen", () => {
  const items = [{ text: "Say:", lang: "en" }, { text: "nimadir demoq.", lang: "uz" }, { text: "Tell:", lang: "en" }, { text: "kimgadir aytmoq.", lang: "uz" }] as const;
  assert.deepEqual(captions([...items]), [{ line: "Say: nimadir demoq.", before: 0, words: 1 }, { line: "Say: nimadir demoq.", before: 1, words: 2 }, { line: "Tell: kimgadir aytmoq.", before: 0, words: 1 }, { line: "Tell: kimgadir aytmoq.", before: 1, words: 2 }]);
  const long = { text: "x".repeat(80), lang: "en" } as const; assert.equal(captions([long, long]).at(-1)!.before, 0, "a line does not grow past the screen");
  assert.ok(!spoken({ parts: [{ kind: "text", text: "**say / tell: farqi shunday.**" }] }, "uz").some((s) => s.text.includes("/")), "a slash is not read");
});
test("a quiz can be answered by voice", () => {
  const options = ["olma", "kitob", "yaxshilamoq", "o'qituvchi"];
  assert.equal(chosen("Kitob.", options), 1); assert.equal(chosen("menimcha yaxshilamoq", options), 2); assert.equal(chosen("oqituvchi", options), 3); assert.equal(chosen("yahshilamoq", options), 2);
  assert.equal(chosen("ikkinchisi", options), 1); assert.equal(chosen("третий", options), 2); assert.equal(chosen("four", options), 3); assert.equal(chosen("bilmayman", options), -1); assert.equal(chosen("", options), -1); assert.equal(chosen("to'rtinchi", ["a1", "b1"]), -1);
  assert.equal(chosen("I went home yesterday", ["I have gone home yesterday.", "I went home yesterday."]), 1);
  assert.deepEqual(question({ ask: "apple", options: ["olma", "nok"] }, "uz").map((s) => [s.lang, s.text]), [["en", "apple:"], ["uz", "olma"], ["uz", "yoki"], ["uz", "nok?"]]);
});
test("goodbye ends the talk, a question about stop does not", () => {
  assert.ok(isBye("Xayr") && isBye("Пока!") && isBye("Goodbye") && isBye("to'xtating")); assert.ok(!isBye("stop so'zi nima degani va qanday ishlatiladi") && !isBye("Hayvonlar haqida so'z ber"));
  for (const l of ["uz", "ru", "en"] as const) for (const k of ["right", "wrong", "hello", "bye", "wait", "sorry"] as const) { const [s] = cry(k, l, () => 0.99); assert.ok(s.text && s.lang === l && s.mood); }
});
test("Uzbek can be read by a Russian or a Turkish voice", () => {
  assert.equal(forRussian("O'zbek tilini yaxshi o'rganamiz"), "узбек тилини яхши урганамиз"); assert.equal(forRussian("erta choy, yer va jo'ja"), "эрта чой, ер ва джуджа");
  assert.equal(forRussian("ғишт қўй"), "гишт куй"); assert.equal(forTurkish("choynak, xona, qush, g'isht"), "çoynak, hona, kuş, gişt");
});
test("the mouth closes at m, opens at a, and ends shut", () => {
  const l = lips("mama", 10); assert.equal(l.at(0).open, 0); assert.ok(l.at(0.1).open > 0.9); assert.ok(l.at(0.2).open < 0.1); assert.deepEqual([l.at(5).open, l.at(5).index], [0, 4]);
  const two = lips("bir ikki", 10); two.sync(4, 0.1); assert.equal(two.at(0.1).index, 4); assert.equal(lips("", 10).at(0).open, 0);
});

const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService, voiceURI: name, default: false }) as SpeechSynthesisVoice;
const PC = [voice("Microsoft David - English (United States)", "en-US"), voice("Google UK English Female", "en-GB", false), voice("Google русский", "ru-RU", false), voice("Microsoft Irina - Russian (Russia)", "ru-RU")];
test("the device's voices stand in, a man for a man", () => {
  const edge = [...PC, voice("Microsoft Madina Online (Natural) - Uzbek (Uzbekistan)", "uz-UZ", false), voice("Microsoft Sardor Online (Natural) - Uzbek (Uzbekistan)", "uz-UZ", false)];
  assert.match(pickVoice(edge, "uz", "m")!.raw.name, /Sardor/); assert.match(pickVoice(edge, "uz", "f")!.raw.name, /Madina/); assert.equal(pickVoice(edge, "uz")!.how, "own");
  assert.match(pickVoice(PC, "en", "m")!.raw.name, /David/); assert.match(pickVoice(PC, "en", "f")!.raw.name, /UK English Female/); assert.equal(pickVoice([], "en"), undefined);
});
test("without an Uzbek voice a Turkish or a Russian one reads it", () => {
  assert.equal(voicesFor(PC, "uz")[0].how, "ru"); assert.equal(pickVoice([...PC, voice("Yelda", "tr-TR")], "uz", "m")!.how, "tr", "the language matters more than the sex");
  assert.deepEqual(voicesFor([], "uz"), []); assert.deepEqual(voicesFor([voice("Anna", "de-DE")], "ru"), []);
});

test("in a mixed line the Uzbek words are read by the Uzbek voice and the English ones by the English voice", () => {
  const cut = (t: string) => spoken({ parts: [{ kind: "text", text: t }] }, "uz").map((s) => `${s.lang}:${s.text.toLowerCase().replace(/[^a-z' ]/g, "").trim()}`).join("|");
  for (const t of ["Yarimgacha past (o'tdi), yarimdan keyin to (qoldi)", "Yasalishi: have + fe'lning uchinchi shakli.", "have, has (hozirgacha), had (o'tmishdagi paytgacha)"]) for (const x of cut(t).split("|")) if (x.startsWith("en")) assert.doesNotMatch(x, /yarim|yasal|gacha|shakl|dagi|qoldi/, `${t} -> ${x}`);
  for (const t of ["Bugun havo juda yaxshi, sayr qilamiz.", "Menga bir piyola choy bering.", "U har kuni maktabga piyoda boradi."]) assert.ok(cut(t).split("|").every((x) => x.startsWith("uz")), cut(t));
  for (const t of ["She wanted to speak English all the time.", "Could you repeat that, please?", "I have been learning for a year."]) assert.ok(cut(t).split("|").every((x) => x.startsWith("en")), cut(t));
  assert.match(cut("Yosh have bilan emas, am bilan aytiladi."), /en:have\|.*en:am\|/);
});
test("in a text the site did not write, the dictionary tells the English words, and nothing is guessed", () => {
  const cut = (t: string) => breaths(spoken({ parts: [{ kind: "text", text: t, heard: heard(t) }] }, "uz")).map((s) => `${s.lang}:${s.text}`).join("|");
  for (const uz of ["Mevalar tarkibida **vitaminlar**, **minerallar** va **tolalar** mavjud.", "Mevalarni **iste'mol** qilish foydali.", "**Antiglitsidlar**: Terini yosh saqlaydi.", "Internet, sport va film hayotimizni osonlashtiradi.", "Isaac Newton butun olam tortishish qonunini kashf etdi."]) assert.equal(cut(uz), `uz:${uz.replaceAll("**", "")}`);
  assert.equal(cut("Uning bo'yi 5 sm va eni 3 km."), "uz:Uning bo'yi besh santimetr va eni uch kilometr.");
  assert.equal(cut("To'g'ri shakli: **I have a dog**. Yaxshi."), "uz:To'g'ri shakli:|en:I have a dog.|uz:Yaxshi.");
  assert.equal(cut("Masalan: I want to improve my English."), "uz:Masalan:|en:I want to improve my English."); assert.equal(cut("**Went** bu go fe'lining shakli."), "en:Went|uz:bu|en:go|uz:fe'lining shakli.");
});
