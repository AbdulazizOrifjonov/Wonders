import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { END, once, received, spoken, target } from "../lib/target.ts";

test("the language of a text is recognised", () => {
  for (const s of ["Hello bro what can I help you", "Hello bro what can I help youHello bro what can I help you", "How are you?", "My friend lives in Tashkent", "I'm fine, thanks", "Good morning", "the weather is nice today", "Where is the nearest pharmacy?"]) assert.equal(spoken(s), "en", s);
  for (const s of ["Salom, qalaysan?", "Men bugun maktabga bormadim", "Sizga qanday yordam bera olaman?", "Yaxshimisiz", "Ertaga havo issiq bo'ladi", "Мен бугун мактабга бормадим, қандайсиз", "Kecha do'stim bilan kino ko'rdik", "Bu kitob juda qiziqarli ekan"]) assert.equal(spoken(s), "uz", s);
  for (const s of ["Привет, как дела?", "Я живу в Ташкенте", "Мне нужен iPhone для работы"]) assert.equal(spoken(s), "ru", s);
});
test("a foreign text goes into the visitor's language, their own into English", () => {
  assert.equal(target("How are you?", "uz"), "uz"); assert.equal(target("How are you?", "ru"), "ru"); assert.equal(target("How are you?", "en"), "uz");
  assert.equal(target("Salom, qalaysan?", "uz"), "en"); assert.equal(target("Привет, как дела?", "uz"), "uz"); assert.equal(target("Привет, как дела?", "ru"), "en"); assert.equal(target("Salom, qalaysan?", "en"), "en");
  assert.equal(target("How are you?", "uz", "ru"), "ru"); assert.equal(target("Как дела?", "uz", "ru"), "uz", "a text is not translated into the language it is in");
});
test("a text that stands there twice by mistake is translated once", () => {
  const s = "Hello bro what can I help you";
  for (const twice of [s + s, `${s} ${s}`, `${s}\n${s}`]) assert.equal(once(twice), s);
  for (const kept of [s, "bye bye", "I love you I love you", "Never again, never again", "ha ha ha ha", "one two three four one two three five", ""]) assert.equal(once(kept), kept);
});
test("the page asks again when a translation breaks off, and never shows half of one as the whole", async () => {
  const says = (...parts: string[]) => new Response(new ReadableStream({ start(c) { for (const p of parts) c.enqueue(new TextEncoder().encode(p)); c.close(); } }));
  const run = async (...answers: (Response | Error)[]) => { let asked = 0; const shown: string[] = [], text = await received(async () => { const a = answers[asked++]; if (a instanceof Error) throw a; return a; }, (x) => shown.push(x)).catch((e) => `xato: ${e.message}`); return { asked, shown, text }; };
  assert.deepEqual(await run(says("Salom u", "ka, qalaysan?", END)), { asked: 1, shown: ["Salom u", "Salom uka, qalaysan?", "Salom uka, qalaysan?"], text: "Salom uka, qalaysan?" });
  assert.deepEqual(await run(says("Salom u"), says(`Salom uka${END}`)), { asked: 2, shown: ["Salom u", "Salom uka"], text: "Salom uka" });
  assert.equal((await run(new TypeError("Failed to fetch"), says(`Salom${END}`))).text, "Salom", "a bad line gets a second chance");
  const twice = await run(says("Salom u"), says("Salom u")); assert.equal(twice.asked, 2); assert.equal(twice.text, "xato: cut");
  const refused = await run(new Error("429"), says(`Salom${END}`)); assert.equal(refused.asked, 1, "a refusal is not asked again"); assert.equal(refused.text, "xato: 429");
});
test("the page shows the whole sentence first, and the translator does not carry the dictionary with it", () => {
  assert.doesNotMatch(readFileSync("app/api/translate/route.ts", "utf8"), /from ".*(dictionary|gloss)"/); // it starts at once and stays small
  const page = readFileSync("components/Translator.tsx", "utf8"); assert.match(page, /\/api\/translate/); assert.ok(page.indexOf("{whole}") > 0 && page.indexOf("{whole}") < page.indexOf("pieces.map"));
});
