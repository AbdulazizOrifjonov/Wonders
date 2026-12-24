import assert from "node:assert/strict";
import test from "node:test";
import { topics } from "../content/topics.ts";
import { dueCards, makeQuiz, review, sameAnswer } from "../lib/practice.ts";

const DAY = 86_400_000;
test("right answers space a word out, a wrong one brings it back", () => {
  let card = { id: "book", box: 0, due: 0 };
  card = review(card, true, 0); assert.deepEqual([card.box, card.due], [1, DAY]);
  for (let i = 0; i < 9; i++) card = review(card, true, 0);
  assert.deepEqual([card.box, card.due], [5, 35 * DAY]);
  assert.deepEqual(review(card, false, 100), { id: "book", box: 0, due: 100 });
  assert.deepEqual(dueCards([{ id: "a", box: 1, due: 5 }, { id: "b", box: 0, due: 1 }, { id: "c", box: 1, due: 99 }], 5).map((c) => c.id), ["b", "a"]);
});
test("a quiz never offers two right answers", () => {
  const pairs = [{ prompt: "big", answer: "katta" }, { prompt: "large", answer: "katta" }, { prompt: "book", answer: "kitob" }, { prompt: "book", answer: "daftar" }, { prompt: "day", answer: "kun" }];
  for (let run = 0; run < 200; run++) for (const q of makeQuiz(pairs, 5)) {
    assert.equal(new Set(q.options).size, q.options.length);
    const right = pairs.filter((p) => p.prompt === q.prompt).map((p) => p.answer);
    assert.equal(q.options.filter((o) => right.includes(o)).length, 1);
    assert.ok(right.includes(q.options[q.correct]));
  }
  assert.deepEqual(makeQuiz([], 5), []); assert.deepEqual(makeQuiz([pairs[0]], 5), []);
  const one = makeQuiz([pairs[0]], 5, Math.random, ["kun", "katta", "kitob", "olma"]); assert.equal(one.length, 1); assert.equal(one[0].options.length, 4); assert.equal(one[0].options[one[0].correct], "katta");
});
test("typed answers forgive case, spaces and a full stop", () => {
  assert.ok(sameAnswer("  Friday. ", "friday")); assert.ok(!sameAnswer("", "friday"));
});
test("topic material can be solved", () => {
  assert.equal(new Set(topics.map((t) => t.id)).size, topics.length);
  for (const t of topics) {
    const heard: string[] = t.listening.script.toLowerCase().match(/[a-z']+/g) ?? [];
    for (const g of t.listening.gaps) assert.ok(heard.includes(g.answer.toLowerCase()), `${t.id}: ${g.answer} is not in the script`);
    for (const q of t.reading.questions) assert.ok(q.options[q.correct], `${t.id}: ${q.ask}`);
    assert.equal(new Set(t.words.map((w) => w.en)).size, t.words.length);
    for (const w of t.words) assert.ok(w.uz && w.ru && w.icon, w.en);
  }
});
