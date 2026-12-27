import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { rules } from "../content/grammar.ts";
import { DO, TASKS, type Task } from "../content/level-test.ts";
import { COUNT, draw, EACH, isRight, score, scoreOf, solved, taskOf } from "../lib/level.ts";
import { LEVELS } from "../lib/practice.ts";
import { empty, join, parse } from "../lib/progress.ts";
import { more } from "../lib/ui-more.ts";

const all = Object.values(TASKS).flat(), right = (x: Task) => (x.kind === "gap" ? x.answers[0] : x.kind === "order" ? x.words.join(" ") : x.kind === "wrong" ? x.parts[x.bad] : x.options[0]);
const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

test("every level has ten tasks, each with one right answer and a page of the grammar that exists", () => {
  assert.equal(new Set(all.map((x) => x.id)).size, all.length); assert.deepEqual(Object.keys(TASKS), [...LEVELS]);
  for (const l of LEVELS) { assert.equal(TASKS[l].length, 2 * EACH, l); for (const k of new Set(TASKS[l].map((x) => x.kind))) assert.equal(TASKS[l].filter((x) => x.kind === k).length % 2, 0, `${l} ${k}: a test takes half of them`); }
  for (const x of all) {
    if (x.rule) assert.ok(rules.some((r) => r.id === x.rule), `${x.id}: ${x.rule}`);
    if ("options" in x) { assert.equal(x.options.length, 4, x.id); assert.equal(new Set(x.options).size, 4, x.id); }
    if (x.kind === "pick" || x.kind === "gap") assert.equal(x.text.split("___").length, 2, x.id); if (x.kind === "near") assert.match(x.text, /\*\*\w+\*\*/, x.id);
    if (x.kind === "order") assert.equal(new Set(x.words).size, x.words.length, `${x.id}: a word stands twice, the buttons could not be told apart`);
    if (x.kind === "wrong") { assert.equal(new Set(x.parts).size, x.parts.length, x.id); assert.notEqual(x.parts[x.bad], x.fix, x.id); }
    assert.ok(isRight(x, right(x)), x.id); assert.ok(!isRight(x, null) && !isRight(x, "nonsense"), x.id); assert.ok(solved(x).join("").length > 5 && !solved(x).join("").includes("___"), x.id);
    if (x.kind !== "gap") for (const o of "options" in x ? x.options.slice(1) : x.kind === "wrong" ? x.parts.filter((_, i) => i !== x.bad) : []) assert.ok(!isRight(x, o), `${x.id}: ${o}`);
  }
});
test("a typed answer may have capitals, spaces, a full stop or a phone's apostrophe", () => { const x = all.find((y) => y.id === "b1-5")!; for (const s of ["was cooking", " Was  cooking ", "was cooking."]) assert.ok(isRight(x, s), s); assert.ok(!isRight(x, "cooked")); });
test("a test has thirty tasks, five of each level from easy to hard, and a second one has others", () => {
  for (let n = 1; n < 40; n++) {
    const r = draw([], seeded(n)), ids = r.list.map((p) => p.id), next = draw(ids, seeded(n + 99)); assert.equal(ids.length, 30); assert.equal(COUNT, 30); assert.equal(new Set(ids).size, 30);
    LEVELS.forEach((l, i) => assert.ok(ids.slice(i * EACH, (i + 1) * EACH).every((id) => TASKS[l].some((x) => x.id === id)), l));
    for (const p of r.list) { const x = taskOf(p); if (x.kind === "order") assert.notDeepEqual(p.order.map((o) => x.words[o]), x.words, `${x.id} is already in order`); }
    assert.ok(next.list.every((p) => !ids.includes(p.id)), "the second test repeats the first");
  }
});
test("the level is the highest one that is held, a slip costs nothing and guessing brings nothing", () => {
  const say = (...by: number[]) => score(by.flatMap((n) => Array.from({ length: EACH }, (_, i) => i < n))).level;
  assert.equal(say(0, 0, 0, 0, 0, 0), "zero"); assert.equal(say(5, 0, 0, 0, 0, 0), "A1"); assert.equal(say(5, 4, 3, 1, 0, 0), "B1"); assert.equal(say(5, 5, 5, 5, 5, 5), "C2"); assert.equal(say(2, 5, 1, 0, 0, 0), "A2", "a slip in the easiest part"); assert.equal(say(1, 1, 1, 1, 1, 3), "zero", "a lucky end"); assert.equal(say(2, 2, 2, 2, 2, 2), "zero");
  const r = draw([], seeded(7)); assert.deepEqual(scoreOf({ ...r, answers: r.list.map((p) => right(taskOf(p))) }), { level: "C2", right: 30, by: [5, 5, 5, 5, 5, 5] }); assert.equal(scoreOf(r).right, 0);
  let high = 0; const luck = seeded(3); for (let n = 0; n < 2000; n++) { const s = score(Array.from({ length: 30 }, () => luck() < 0.25)).level; if (!["zero", "A1"].includes(s)) high++; } assert.ok(high < 60, `${high} of 2000 who only guess get A2 or more`);
});
test("the two buttons of the test stand at the very bottom of a phone, five points above the menu", () => {
  const view = readFileSync("components/LevelTest.tsx", "utf8"), css = readFileSync("app/globals.css", "utf8"); assert.match(view, /fixed inset-x-\[[^\]]+\] bottom-\[calc\(var\(--bar\)\+5px\)\]/); assert.match(css, /--bar: calc\(2\.625rem \+ 17\.5px \+ var\(--down\)\)/); assert.match(view, /<form lang="en" className="pb-24 lg:pb-0"/, "the last answer is not covered");
});
test("the result is kept with the progress, and of two devices the later one counts", () => {
  const one = { level: "B1" as const, right: 14, at: 100 }, two = { level: "B2" as const, right: 19, at: 200 };
  assert.deepEqual(parse(JSON.stringify({ ...empty, test: one })).test, one); for (const bad of [{ level: "D1", right: 3, at: 1 }, { level: "A1", right: "x", at: 1 }, 5, null]) assert.equal(parse(JSON.stringify({ ...empty, test: bad })).test, null);
  assert.deepEqual(join({ ...empty, test: one }, { ...empty, test: two }).test, two); assert.deepEqual(join({ ...empty, test: two }, { ...empty, test: one }).test, two); assert.deepEqual(join({ ...empty, test: one }, empty).test, one);
});
test("what is to be done is said in English and in the learner's language", () => { for (const [k, en] of Object.entries(DO)) { const own = (more as unknown as Record<string, readonly string[]>)[`do_${k}`]; assert.equal(own?.length, 3, k); assert.equal(own[2], en, k); assert.equal(new Set(own).size, 3, k); } });
test("the site is English for whoever has not chosen, in every place that says so", () => {
  const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8"); assert.match(read("next.config.ts"), /LANGS = \["uz", "ru", "en"\]/); assert.match(read("public/app/offline.html"), /\|\| "en"/); assert.match(read("app/manifest.ts"), /lang: "en"/); assert.ok(readdirSync(new URL("../app/[lang]/level", import.meta.url)).includes("page.tsx"));
});
