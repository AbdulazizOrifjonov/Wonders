import assert from "node:assert/strict";
import test from "node:test";
import { bases, entries, exact, pieces, search, suggest } from "../lib/dictionary.ts";
import { norm, queryLangs, uzToLatin } from "../lib/text.ts";
import { distance, stems } from "../lib/stems.ts";

test("spelling rules match the dictionary build", () => {
  for (const mark of "'\u2019\u2018\u02bb\u02bc`\u00b4") assert.equal(norm(`O${mark}qituvchi`), "o'qituvchi");
  assert.equal(norm("кни\u0301га Ёлка"), "книга елка");
  assert.deepEqual([queryLangs("book"), queryLangs("книга"), queryLangs("ўқитувчи")], [["en", "uz"], ["ru", "uz"], ["uz"]]);
  assert.deepEqual(["китоб", "ўқитувчи", "поезд"].map(uzToLatin), ["kitob", "o'qituvchi", "poyezd"]);
});
test("one word is found from four spellings", () => {
  for (const q of ["book", " BOOK ", "kitob", "китоб", "книга"]) assert.equal(search(q)[0]?.word, "book", q);
});
test("curly apostrophe, blank and odd input", () => {
  assert.equal(search("do\u2018st")[0].word, "friend");
  for (const q of ["", "   ", "%", "'; DROP TABLE entry;--", "zzzzqq"]) assert.deepEqual(search(q), [], q);
});
test("a short query finds the exact word first and keeps its beginnings", () => {
  const hits = search("bo", 50);
  assert.ok(hits.length > 1 && hits.every((h) => h.matched.toLowerCase().startsWith("bo")), JSON.stringify(hits.slice(0, 3)));
  assert.equal(search("go")[0].word, "go");
});
test("a word page holds every part of speech", () => {
  assert.deepEqual([...new Set(entries("Break").map((e) => e.pos))].sort(), ["noun", "verb"]);
  assert.deepEqual(entries("nosuchword"), []);
});
test("changed words lead to the dictionary word in three languages", () => {
  for (const [q, word] of [["books", "book"], ["went", "go"], ["children", "child"], ["mice", "mouse"], ["studied", "study"], ["gloves", "glove"],
    ["kitoblar", "book"], ["kitobimni", "book"], ["yuragim", "heart"], ["boraman", "go"], ["o'qiyapman", "read"], ["китоблар", "book"],
    ["книги", "book"], ["красивая", "beautiful"], ["читаю", "read"], ["мыши", "mouse"]]) {
    const words = search(q, 8).map((h) => h.word); assert.ok(words.includes(word), `${q}: ${words}`);
  }
  assert.equal(search("went")[0].word, "go"); assert.equal(search("mice")[0].word, "mouse"); assert.equal(search("better")[0].word, "better");
  for (const w of ["book", "beach", "blood", "pen", "mine"]) assert.deepEqual(bases(w), [], w);
  assert.deepEqual(bases("left"), ["leave"]);
  assert.deepEqual(bases("nosuchword"), []);
  assert.ok(stems("kitoblarimda", "uz").includes("kitob"));
});
test("a misspelled word gets a suggestion, nonsense does not", () => {
  assert.deepEqual([distance("book", "book", 2), distance("freind", "friend", 2), distance("cat", "elephant", 2)], [0, 1, 3]);
  for (const [q, word] of [["freind", "friend"], ["beutiful", "beautiful"], ["recieve", "receive"], ["maktabb", "maktab"], ["книгаа", "книга"]]) assert.ok(suggest(q).includes(word), `${q}: ${suggest(q)}`);
  for (const q of ["", " ", "zzzzqqqq", "%"]) assert.deepEqual(suggest(q), [], q);
});
test("results can show one language only: English meanings are there, own translations go first", () => {
  const hits = search("bo", 30, undefined, "uz"), at = (h: { uz: string[] }) => Number(!h.uz.length), rest = hits.filter((h) => h.matched.toLowerCase() !== "bo").map(at);
  assert.deepEqual(rest, [...rest].sort()); assert.ok(search("book")[0].gloss, "an English meaning");
  assert.ok(hits.every((h) => (h.gloss ?? "").length <= 110));
});
test("everyday words show only their best translations, and always the one that was looked for", () => {
  for (const [word, pos] of [["bag", "noun"], ["face", "noun"], ["hot", "adjective"]] as const) { const e = entries(word).find((x) => x.pos === pos)!; assert.ok(e.ru.length > 0 && e.ru.length <= 3, word); }
  assert.ok(entries("go").find((x) => x.pos === "verb")!.ru.length <= 4);
  const hit = search("коробочка", 10).find((h) => h.word === "box"); assert.ok(hit?.ru.includes("коробочка") && !entries("box").some((e) => e.ru.includes("коробочка")));
});
test("months, countries, everyday verbs and British spellings are found in all three languages", () => {
  for (const [q, word] of [["yanvar", "January"], ["\u0444\u0435\u0432\u0440\u0430\u043b\u044c", "February"], ["dekabr", "December"], ["O'zbekiston", "Uzbekistan"], ["o\u02bbzbekiston", "Uzbekistan"], ["\u040e\u0437\u0431\u0435\u043a\u0438\u0441\u0442\u043e\u043d", "Uzbekistan"], ["\u0420\u043e\u0441\u0441\u0438\u044f", "Russia"], ["Toshkent", "Tashkent"], ["imtihon", "exam"], ["ha", "yes"], ["\u0434\u0430", "yes"], ["recognised", "recognize"], ["apologise", "apologize"], ["organisation", "organization"]]) assert.ok(exact(q, 8).some((h) => h.word === word), `${q}: ${exact(q, 8).map((h) => h.word)}`);
  for (const w of ["give up", "take off", "depend on", "a lot of", "must", "should", "yes", "exam", "January", "China", "Turkey"]) assert.ok(exact(w, 8).some((h) => h.uz.length && h.ru.length), w);
  assert.ok(exact("exercise", 3)[0].word === "exercise" && exact("wise", 3)[0].word === "wise");
});
test("a phrase that is not in the dictionary is answered with its own pieces", () => {
  const words = (q: string) => pieces(q).map((h) => h.word);
  assert.ok(words("my book").includes("my") && words("my book").includes("book")); assert.ok(words("a lot of people")[0] === "a lot of" && words("a lot of people").some((w) => w === "people" || w === "person"));
  assert.ok(words("\u0445\u043e\u0440\u043e\u0448\u0430\u044f \u043a\u043d\u0438\u0433\u0430").includes("book")); assert.ok(words("maktabga yozmoq").includes("school"));
  for (const q of ["", "book", "zzqq xxqq", "% %"]) assert.deepEqual(pieces(q), [], q);
});
