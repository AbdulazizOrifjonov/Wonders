import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pictures } from "../content/pictures.ts";
import { topics } from "../content/topics.ts";
import { bases, entries } from "../lib/dictionary.ts";

const words = (s: string): string[] => s.toLowerCase().match(/[a-z]+/g) ?? [];
test("every listening answer is heard once in the script, in the order of the questions", () => {
  for (const { id, listening: l } of topics) {
    const heard = words(l.script); let at = -1;
    for (const g of l.gaps) { const next = heard.indexOf(g.answer.toLowerCase(), at + 1); assert.ok(next > at, `${id}: ${g.answer}`); at = next; }
  }
});
test("reading questions have three different options and a valid answer, not always in one place", () => {
  for (const { id, reading: r } of topics) {
    for (const q of r.questions) { assert.equal(new Set(q.options).size, 3, id); assert.ok(q.options[q.correct], `${id}: ${q.ask}`); }
    assert.ok(new Set(r.questions.map((q) => q.correct)).size > 1, id);
  }
});
test("ids are unique and every word has a picture, both translations and no odd characters", () => {
  assert.equal(new Set(topics.map((x) => x.id)).size, topics.length); assert.equal(new Set(pictures.map((x) => x.id)).size, pictures.length);
  const sheet = readFileSync("public/icons.svg", "utf8"); for (const g of [...topics, ...pictures]) {
    assert.ok(g.title.uz && g.title.ru && g.title.en); assert.equal(new Set(g.words.map((w) => w.en)).size, g.words.length, g.id);
    for (const w of g.words) { assert.match(w.en, /^[A-Za-z -]+$/); assert.match(w.uz, /^[a-zA-Z', -]+$/, w.uz); assert.match(w.ru, /^[а-яёА-ЯЁ ,-]+$/, w.ru); assert.ok(/^\p{Extended_Pictographic}/u.test(w.icon) || sheet.includes(`<symbol id="${w.icon}"`), w.en); }
  }
});
test("every picture and topic word opens a word page", () => {
  const lost = [...topics, ...pictures].flatMap((g) => g.words).filter((w) => !entries(w.en).length && !bases(w.en).some((b) => entries(b).length)).map((w) => w.en);
  assert.deepEqual(lost, []);
});
