import assert from "node:assert/strict";
import test from "node:test";
import { rules } from "../content/grammar.ts";
import { questions, tenses } from "../content/tenses.ts";
import { correct } from "../lib/tutor.ts";

test("all twelve tenses are there, each with everything a learner needs", () => {
  assert.deepEqual(tenses.map((x) => x.name).sort(), ["Past", "Present", "Future"].flatMap((a) => [a + " Continuous", a + " Perfect", a + " Perfect Continuous", a + " Simple"]).sort());
  for (const x of tenses) {
    assert.ok(rules.some((r) => r.id === x.id), `the teacher knows ${x.id}`); assert.ok(x.uses.length && x.signals.length > 2 && x.examples.length > 1 && x.drill.length === 4, x.id); assert.ok(x.dots || x.bars, x.id); assert.notEqual(x.wrong, x.right);
    for (const n of [...(x.dots ?? []), ...(x.bars ?? []).flat()]) assert.ok(n > 0 && n < 100); 
    for (const [uz, ru, en] of [x.own, ...x.uses, x.note]) { assert.match(ru, /[а-яё]/i); assert.doesNotMatch(uz, /[а-яё]/i); assert.doesNotMatch(en, /[а-яё]/i); }
    for (const [en, uz, ru] of x.examples) { assert.match(en, /^[A-Z].*[.?!]$/); assert.doesNotMatch(uz, /[а-яё]/i); assert.match(ru, /[а-яё]/i); assert.equal(correct(en).notes.length, 0, en); }
    for (const [ask, options] of x.drill) { assert.match(ask, /___/); assert.equal(new Set(options).size, 3, ask); assert.equal(correct(ask.replace("___", options[0])).notes.length, 0, ask); }
  }
});
test("the exercises keep the right answer when they are mixed", () => {
  const all = questions(); assert.equal(all.length, 48); assert.equal(new Set(all.map((q) => q.ask)).size, 48);
  tenses.flatMap((x) => x.drill).forEach(([ask, o]) => { const q = all.find((a) => a.ask === ask)!; assert.equal(q.options[q.right], o[0]); });
  for (const p of [0, 1, 2]) assert.ok(all.filter((q) => q.right === p).length > 8, "the right answer moves about");
});
