import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { firstOf, placeWords, ssml } from "../lib/aloud.ts";
import { guess, placeAt, shapeOf } from "../lib/clip.ts";
import { botOf, isWho, PEOPLE, person, shiftOf } from "../lib/readers.ts";
import { sayUzbek } from "../lib/say-uz.ts";
import { spoken } from "../lib/speech.ts";
import { LANGS } from "../lib/text.ts";
import { breaths } from "../lib/breath.ts";

test("six different people read in three languages", () => {
  const all = Object.keys(PEOPLE); assert.equal(all.length, 6); assert.ok(isWho("lola") && !isWho("toString") && !isWho(null));
  for (const l of LANGS) assert.equal(new Set(all.map((w) => JSON.stringify(person(w as never).takes[l]))).size, 6, l);
  for (const w of all) { const p = person(w as never); assert.match(p.takes.uz.voice, /^uz-UZ-/); assert.match(p.takes.ru.voice, /Multilingual/); // they say the English words of a Russian answer too
    for (const l of LANGS) assert.ok(p.sample[l].length > 40); }
  assert.deepEqual([...new Set(all.map((w) => person(w as never).sex))].sort(), ["f", "m"]);
});
test("three voices belong to each of the two robots, and every robot has its picture", () => {
  const all = Object.keys(PEOPLE) as (keyof typeof PEOPLE)[]; assert.deepEqual(all.filter((w) => botOf(w) === "robotGirl"), ["madina", "lola", "nilufar"]); assert.deepEqual(all.filter((w) => botOf(w) === "robot"), ["sardor", "ali", "botir"]);
  assert.equal(new Set(all.map((w) => person(w).takes.uz.google)).size, 6); assert.equal(new Set(all.map((w) => person(w).look)).size, 6);
  for (const w of all) { assert.ok(person(w).look.startsWith(botOf(w))); for (const dir of ["", "160/", "640/", "960/"]) assert.ok(existsSync(`public/3d/${dir}${person(w).look}.webp`)); }
  for (const w of all) for (const l of LANGS) assert.ok(Math.abs(person(w).takes[l].pitch ?? 0) <= 10, "a voice bent further than this sounds like a machine");
});
test("the words of a sound without marks are guessed from its loudness", () => {
  const loud = new Float32Array(100); loud.fill(0.5, 10, 50); loud.fill(0.5, 70, 90); // speech, silence, speech
  const marks = guess("bir ikki uch", { from: 0, to: 2, loud }); assert.deepEqual(marks.map((m) => m[1]), [0, 4, 9]); assert.ok(marks[0][0] >= 180 && marks[0][0] <= 220 && marks[1][0] < marks[2][0] && marks[2][0] >= 980, JSON.stringify(marks));
});
test("a request cannot carry marks of its own, and a child is read slower than it is played", () => {
  const x = ssml({ who: "lola", lang: "uz", text: `<break/> "a" & b\u0000`, rate: 1, pitch: 0 });
  assert.ok(x.includes("&lt;break/&gt;") && x.includes("&amp; b") && !x.includes("\u0000")); assert.match(x, /rate="-17%"/); assert.ok(shiftOf("lola", "uz") > 1.1);
  assert.match(ssml({ who: "sardor", lang: "uz", text: "a", rate: 1, pitch: 0 }), /pitch="\+0%" rate="\+0%"/); assert.match(ssml({ who: "ali", lang: "uz", text: "a", rate: 9, pitch: 99 }), /pitch="\+50%" rate="\+100%"/);
});
test("words are found in the text in their order", () => {
  assert.deepEqual(placeWords("Salom, salom! Bu men.", [{ ms: 100.4, word: "Salom" }, { ms: 500, word: "salom" }, { ms: 800, word: "yo'q" }, { ms: 900, word: "men" }]), [[100, 0], [500, 7], [900, 17]]);
  const marks: [number, number][] = [[100, 0], [500, 7], [900, 17]]; assert.equal(placeAt(marks, 50, 1200, 21), 0); assert.equal(placeAt(marks, 500, 1200, 21), 7); assert.ok(placeAt(marks, 700, 1200, 21) > 10); assert.equal(placeAt(marks, 5000, 1200, 21), 21); assert.equal(placeAt([], 10, 20, 5), 0);
});
test("silence is cut from both ends and loudness is measured", () => {
  const rate = 24000, x = new Float32Array(rate * 2); for (let i = rate / 2; i < rate; i++) x[i] = 0.5 * Math.sin(i / 10);
  const s = shapeOf(x, rate); assert.ok(Math.abs(s.from - 0.47) < 0.03 && Math.abs(s.to - 1.06) < 0.05, JSON.stringify([s.from, s.to])); assert.equal(s.loud[5], 0); assert.equal(s.loud[35], 1);
  const quiet = shapeOf(new Float32Array(2400), rate); assert.deepEqual([quiet.from, quiet.to], [0, 0.1]);
});
test("a slow or broken try is overtaken by the next one", async () => {
  const wait = (ms: number, x: string, bad = false) => () => new Promise<string>((done, fail) => setTimeout(() => (bad ? fail(new Error(x)) : done(x)), ms));
  assert.deepEqual(await firstOf([{ after: 0, run: wait(5, "a") }, { after: 50, run: wait(1, "b") }]), { value: "a", which: 0 });
  assert.deepEqual(await firstOf([{ after: 0, run: wait(500, "a") }, { after: 20, run: wait(5, "b") }]), { value: "b", which: 1 });
  const began = performance.now(); assert.equal((await firstOf([{ after: 0, run: wait(1, "a", true) }, { after: 5000, run: wait(1, "b") }])).value, "b"); assert.ok(performance.now() - began < 1000, "a failure does not wait for the delay");
  await assert.rejects(firstOf([{ after: 0, run: wait(1, "a", true) }, { after: 1, run: wait(5, "b", true) }]), /[ab]/);
});
test("Uzbek numbers, orders, units and formulas are put into words for the voice", () => {
  for (const [written, aloud] of [["1-tur, 2-shakl va 12 ta zamon.", "birinchi tur, ikkinchi shakl va o'n ikki ta zamon."], ["1950-yilda 25% edi", "ming to'qqiz yuz ellikinchi yilda yigirma besh foiz edi"], ["300 000 km/s", "uch yuz ming kilometr sekundiga"], ["149,6 million km", "yuz qirq to'qqiz butun o'ndan olti million kilometr"], ["a² + b² = c². Masalan, 9 + 16 = 25.", "a kvadrat plyus be kvadrat teng se kvadrat. Masalan, to'qqiz plyus o'n olti teng yigirma besh."], ["F = ma", "ef teng em a"], ["2-3 kun, soat 14:30", "ikki uch kun, soat o'n to'rt o'ttiz"], ["20-asr", "yigirmanchi asr"], ["B1 daraja", "B bir daraja"], ["Bu Past Continuous", "Bu past kontinyus"], ["Oddiy gap, raqamsiz.", "Oddiy gap, raqamsiz."], ["1000", "ming"], ["2 001 000", "ikki million ming"], ["0", "nol"], ["Tezligi 60 km/soat", "Tezligi oltmish kilometr soatiga"], ["2/3 qismi, $1 va 3 mln", "uchdan ikki qismi, bir dollar va uch million"], ["12 000$ yoki 5 €", "o'n ikki ming dollar yoki besh yevro"], ["XX asrda, II jahon urushi", "yigirmanchi asrda, ikkinchi jahon urushi"], ["Ustoz AI'ni IELTS'ga", "Ustoz ey ayni ayeltsga"], ["12/05/2024", "o'n ikki/besh/ikki ming yigirma to'rt"]]) assert.equal(sayUzbek(written), aloud, written);
});
test("what is written shortly is said in full, and pictures and marks are not said", () => {
  const said = (text: string, l: "uz" | "ru" | "en" = "uz") => spoken({ parts: [{ kind: "text", text }] }, l).map((s) => s.said ?? s.text).join(" ");
  assert.equal(said("Zo'r 🙂 Davom eting! 👍"), "Zo'r Davom eting!"); assert.equal(said("Soatiga 60 km/soat."), "Soatiga oltmish kilometr soatiga."); assert.equal(said("Olma, nok va h.k. Yana so'rang."), "Olma, nok va hokazo. Yana so'rang.");
  assert.equal(said("Яблоко, груша и т. д. Спросите ещё.", "ru"), "Яблоко, груша и так далее. Спросите ещё."); assert.equal(said("Fruit, e.g. apples, pears, etc. Ask me.", "en"), "Fruit, for example, apples, pears, and so on. Ask me.");
  const all = spoken({ parts: [{ kind: "text", text: "IELTS'dan 7.5 ball oldi, USA va BMT haqida gapirdi." }] }, "uz"); assert.ok(all.every((s) => s.lang === "uz"), JSON.stringify(all)); assert.equal(spoken({ parts: [{ kind: "text", text: "`go` fe'li" }] }, "uz")[0].text, "go");
});
test("a Russian answer with English words is one person's speech, an Uzbek one leaves English to an English voice", () => {
  const ru = breaths(spoken({ parts: [{ kind: "text", text: "Слово have значит «у меня есть»." }] }, "ru")); assert.equal(ru.length, 1); assert.equal(ru[0].lang, "ru"); assert.match(ru[0].text, /Слово have значит/);
  const whole = breaths(spoken({ parts: [{ kind: "examples", items: [["She has already finished her homework.", "Она уже сделала уроки."]] }] }, "ru")); assert.deepEqual(whole.map((b) => b.lang), ["ru", "ru"]);
  const uz = breaths(spoken({ parts: [{ kind: "text", text: "Present Simple: 1-tur. Men har kuni ishlayman." }] }, "uz")); assert.deepEqual(uz.map((b) => b.lang), ["uz"]); assert.match(uz[0].text, /prezent simpl/); assert.match(uz[0].text, /birinchi tur/); assert.equal(uz[0].parts[0].say.text, "Present Simple:");
});
