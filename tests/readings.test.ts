import assert from "node:assert/strict";
import { test } from "node:test";
import { ESSAY_WORDS, readings } from "../content/readings.ts";
import { levelWords } from "../lib/dictionary.ts";
import { sentences, used, wordCount } from "../lib/essay.ts";
import { begin, goalOf, load } from "../lib/plan.ts";
import { STEP } from "../lib/practice.ts";

const LEVELS = Object.keys(ESSAY_WORDS) as (keyof typeof ESSAY_WORDS)[];
test("every step of the road map has a text with four statements of all three kinds", () => {
  const titles = new Set<string>();
  for (const l of LEVELS) { assert.equal(readings[l].length, 5, l); for (const r of readings[l]) { titles.add(r.title); assert.equal(r.says.length, 4, r.title); assert.deepEqual([...new Set(r.says.map((s) => s[1]))].sort(), ["f", "n", "t"], r.title); assert.equal(new Set(r.says.map((s) => s[0])).size, 4); const n = wordCount(r.text); assert.ok(n >= 60 && n <= 110, `${r.title}: ${n}`); assert.match(r.essay, /[?.]$/); } }
  assert.equal(titles.size, 30);
});
test("a lesson has twenty words, each with a meaning in both languages", () => {
  for (const l of LEVELS) { const words = levelWords(l); assert.equal(words.length, 5 * STEP, l); for (const w of words) assert.ok(w.uz && w.ru, `${l}: ${w.word}`); }
});
test("words of the lesson are found in an essay, with their endings, and not inside other words", () => {
  assert.deepEqual(used("I walked to two cities and stopped. We are making a plan.", ["walk", "city", "stop", "make", "plan", "red", "art"]), ["walk", "city", "stop", "make", "plan"]);
  assert.deepEqual(used("The start was hard.", ["art", "star"]), []);
  assert.equal(wordCount("It's 5 o'clock, my well-known friend!"), 5);
  assert.deepEqual(sentences("I am here. Are you?  Yes!\nGood"), ["I am here.", "Are you?", "Yes!", "Good"]);
});
test("a plan begins with the first level that is not known yet", () => {
  assert.deepEqual((["zero", "A1", "B2", "C1", "C2", "master"] as const).map(begin), ["A1", "A2", "C1", "C2", "C2", "C2"]);
  const sum = load({ level: "A1", goal: "A2", until: "2027-06-25" }, new Date(2026, 11, 25, 15).getTime()); assert.deepEqual(sum, { days: 182, total: 1000, daily: 6, weekly: 42, monthly: 180 }); assert.equal(goalOf(sum.daily), 6);
});
