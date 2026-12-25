import assert from "node:assert/strict";
import { test } from "node:test";
import { intoEnglish } from "../lib/into-en.ts";
import { intoUzbek } from "../lib/into-uz.ts";
import { offline } from "../lib/offline.ts";
import { rough } from "../lib/rough.ts";
import { END } from "../lib/target.ts";

const get = (address: string) => JSON.parse(offline(address, null, "uz")!.text), post = (address: string, body: object) => offline(address, JSON.stringify(body), "uz");
test("the device answers the addresses of the server", () => {
  assert.equal(get("/api/search?q=book&ui=uz").hits[0].word, "book"); assert.equal(get("/api/search?q=kitob&ui=uz").hits[0].word, "book");
  assert.ok(get("/api/word?w=book&of=en")); assert.equal(offline("/api/word?w=qqzzxxqq&of=en", null, "uz"), null, "the server may still know it");
  assert.equal(JSON.parse(post("/api/words", { words: ["water"] })!.text)[0].word, "water"); assert.ok(get("/api/level/A1").length >= 100); assert.ok(offline("/api/quick/uz", null, "uz")!.text.length > 100_000);
  assert.ok(JSON.parse(post("/api/gloss", { text: "I read a book" })!.text).some((p: { word?: string }) => p.word === "book")); assert.ok(JSON.parse(post("/api/scan", { text: "apple and bread" })!.text).words.length);
  for (const x of ["/api/voice?text=a", "/api/battle", "/api/people?u=a"]) assert.equal(offline(x, null, "uz"), null, x); assert.equal(offline("/api/words", "{", "uz"), null);
  const game = JSON.parse(post("/api/battle?bot", { do: "bot", level: "A1", count: 10 })!.text); assert.ok(JSON.stringify(game).length > 500); assert.equal(post("/api/battle", { do: "seek" }), null);
});
test("the teacher and the check of an essay work with their own rules", () => {
  const lines = post("/api/tutor", { message: "book so'zi haqida ayt" })!.text.trim().split("\n").map((x) => JSON.parse(x)); assert.deepEqual([lines[0].engine, lines.at(-1).type], ["own", "done"]); assert.ok(lines.some((x) => x.type === "block"));
  const { own } = JSON.parse(post("/api/essay", { text: "She go to school every day. I like it.", locale: "en" })!.text); assert.equal(own[0].now, "She goes to school every day.");
});
const EN: [string, string][] = [["I am a student.", "Men talabaman."], ["We went to school yesterday.", "Biz kecha maktabga bordik."], ["Do you speak English?", "Siz ingliz tilida gapirasizmi?"], ["She is reading a book.", "U kitob o'qiyapti."], ["I don't like coffee.", "Men qahvani yaxshi ko'rmayman."]];
const UZ: [string, string][] = [["Men Toshkentda yashayman.", "I live in Tashkent."], ["U avtobusda ishga boradi.", "He goes to work by bus."], ["Mening ikkita opam bor.", "I have two sisters."], ["Eshikni oching.", "Open the door."], ["Agar yomg'ir yog'sa, biz uyda qolamiz.", "If it rains, we will stay at home."], ["Menga bu shahar yoqadi.", "I like this city."], ["Siz nima yedingiz?", "What did you eat?"], ["Mening ismim Anna.", "My name is Anna."]];
test("simple sentences are translated by rules, both ways", () => { for (const [en, uz] of EN) assert.equal(intoUzbek(en), uz); for (const [uz, en] of UZ) assert.equal(intoEnglish(uz), en); });
test("what people say every day is known in all three languages; what was not understood is not made up", () => {
  assert.equal(rough("How are you?", "uz"), "Yaxshimisiz?"); assert.equal(rough("Как дела?", "en"), "How are you?"); assert.equal(rough("katta rahmat", "ru"), "Большое спасибо."); assert.equal(rough("Quantum chromodynamics notwithstanding, thither whence.", "uz"), null); assert.equal(rough("Hello", "en"), null);
  assert.equal(post("/api/translate", { text: "Hello! My name is Ali.", to: "uz" })!.text, `Salom. Mening ismim Ali.${END}`); assert.equal(post("/api/translate", { text: "", to: "uz" }), null);
});
