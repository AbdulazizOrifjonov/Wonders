import assert from "node:assert/strict";
import test from "node:test";
import { bases, entries } from "../lib/dictionary.ts";
import { gloss, LITTLE } from "../lib/gloss.ts";
const read = (text: string) => gloss(text).filter((p) => p.word).map((p) => p.word);
test("a text keeps every character and gets its words, forms and phrases", () => {
  const text = "She went to the old market, and\nbought two books (very cheap)! 100%";
  const pieces = gloss(text);
  assert.equal(pieces.map((p) => p.text).join(""), text);
  const by = Object.fromEntries(pieces.filter((p) => p.word).map((p) => [p.text, p]));
  assert.equal(by.went.word, "go"); assert.equal(by.books.word, "book"); assert.equal(by.books.uz, "kitob"); assert.equal(by.bought.word, "buy"); assert.equal(by.market.uz, "bozor");
  assert.ok(read("Who will look after the children?").includes("look after"));
});
test("Uzbek and Russian texts lead to English words", () => {
  assert.deepEqual(read("kitob olma"), ["book", "apple"]); assert.deepEqual(read("книга и яблоко").filter((w) => w !== "and"), ["book", "apple"]);
});
test("odd input", () => { assert.deepEqual(gloss(""), []); assert.deepEqual(gloss("12 + 3 😀"), [{ text: "12 + 3 😀" }]); });
test("every small word the translator knows opens a word page", () => {
  assert.deepEqual(Object.keys(LITTLE).map((w) => gloss(w)[0].word!).filter((w) => !entries(w).length && !bases(w).some((b) => entries(b).length)), []);
});
