import assert from "node:assert/strict";
import test from "node:test";
import { levelWords } from "../lib/dictionary.ts";
import { addGroup, answer, dayKey, dropGroup, empty, learned, parse, remember, sets, streak, toggleInGroup, toggleSaved, week, type Progress } from "../lib/progress.ts";
import { ui } from "../lib/ui.ts";

test("damaged storage never breaks the page or loses good words", () => {
  for (const raw of [null, "", "{", "null", "[]", "7", '{"saved":5}']) assert.deepEqual(parse(raw), empty, String(raw));
  assert.deepEqual(parse('{"saved":[null,{"word":"book","uz":"kitob"}],"cards":[{"id":"a"}],"missed":[1,"b"]}'), { ...empty, saved: [{ word: "book", uz: "kitob", ru: "" }], missed: ["b"] });
  assert.deepEqual(parse('{"days":{"2026-12-23":4,"x":1,"2026-12-22":"a"},"goal":7,"recent":[1,"book"],"groups":[{"name":""},{"name":"IELTS","words":[null]}]}'), { ...empty, days: { "2026-12-23": 4 }, recent: ["book"], groups: [{ name: "IELTS", words: [] }] });
});
test("saving twice removes the word", () => {
  const w = { word: "book", uz: "kitob", ru: "книга" };
  assert.deepEqual(toggleSaved(toggleSaved(empty, w), w), empty);
});
test("a missed word leaves the list once it is answered", () => {
  let p = answer(empty, "book", false, 0); assert.deepEqual([p.missed, learned(p, ["book"])], [["book"], 0]);
  p = answer(p, "book", true, 0); assert.deepEqual([p.missed, learned(p, ["book", "day"]), p.cards.length], [[], 1, 1]);
});
const noon = new Date(2026, 11, 23, 12).getTime(), DAY = 86_400_000;
test("a streak survives until the end of today and breaks after a missed day", () => {
  const on = (...back: number[]): Progress => ({ ...empty, days: Object.fromEntries(back.map((b) => [dayKey(noon - b * DAY), 1])) });
  assert.deepEqual([on(), on(0), on(1), on(0, 1, 2), on(1, 2), on(2, 3), on(0, 2)].map((p) => streak(p, noon)), [0, 1, 1, 3, 2, 0, 1]);
  assert.equal(streak(on(0, 1), new Date(2026, 11, 23, 0, 5).getTime()), 2); assert.equal(streak(on(0, 1), new Date(2026, 11, 23, 23, 55).getTime()), 2);
});
test("answers are counted for the day they were given", () => {
  let p = answer(answer(empty, "book", true, noon), "day", false, noon); p = answer(p, "book", true, noon - 6 * DAY);
  assert.deepEqual(week(p, noon).map((d) => d.count), [1, 0, 0, 0, 0, 0, 2]);
});
test("the four word lists follow what the learner did", () => {
  const w = (word: string) => ({ word, uz: "", ru: "" });
  let p = toggleSaved(toggleSaved(empty, w("book")), w("day")); assert.deepEqual(sets(p, noon), { new: ["day", "book"], today: [], missed: [], learned: [] });
  p = answer(answer(p, "book", true, noon), "sun", false, noon);
  assert.deepEqual(sets(p, noon), { new: ["day"], today: ["sun"], missed: ["sun"], learned: ["book"] });
  assert.deepEqual(sets(p, noon + 2 * DAY).today, ["sun", "book"]);
});
test("groups have one name each and hold words of their own", () => {
  const w = { word: "book", uz: "kitob", ru: "книга" };
  let p = addGroup(addGroup(addGroup(empty, " IELTS "), "IELTS"), "  "); assert.deepEqual(p.groups, [{ name: "IELTS", words: [] }]);
  p = toggleInGroup(p, "IELTS", w); assert.deepEqual([p.groups[0].words, p.saved], [[w], []]);
  assert.deepEqual(toggleInGroup(p, "IELTS", w).groups[0].words, []); assert.deepEqual(dropGroup(p, "IELTS").groups, []);
});
test("recent searches are not repeated and stay short", () => {
  let p = remember(remember(remember(empty, "book"), "day"), " book "); assert.deepEqual(p.recent, ["book", "day"]);
  for (let i = 0; i < 30; i++) p = remember(p, `w${i}`); assert.equal(p.recent.length, 12); assert.equal(remember(p, " "), p);
});
test("level words are translated, unique and stable", () => {
  const a = levelWords("A1"); assert.ok(a.length > 5); assert.deepEqual(a, levelWords("A1"));
  assert.equal(new Set(a.map((w) => w.word)).size, a.length); assert.ok(a.every((w) => w.uz.length + w.ru.length));
  assert.deepEqual(levelWords("Z9"), []);
});
test("every interface word exists in three languages", () => {
  const [u, r, e] = [ui("uz"), ui("ru"), ui("en")];
  for (const k of Object.keys(u) as (keyof typeof u)[]) assert.ok(u[k] && r[k] && e[k], k);
});

test("a damaged package is forgotten, a good one is kept", () => {
  assert.equal(parse('{"premium":{"plan":"gold","until":5}}').premium, null); assert.equal(parse('{"premium":{"plan":"year"}}').premium, null);
  assert.deepEqual(parse('{"premium":{"plan":"year","until":5,"x":1}}').premium, { plan: "year", until: 5 });
});
