import assert from "node:assert/strict";
import test from "node:test";
import { cleanCard, players } from "../lib/players.ts";
import { above, cleanPlan, goalOf, inMonths, load, STAGES, wordsOf } from "../lib/plan.ts";
import { battled, befriend, cardOf, empty, parse, type Fight, type Progress } from "../lib/progress.ts";
import { ahead, broken, chance, cleanArena, daily, FIRST, FRAMES, guess, levelOf, mend, MEND, played, row, rung, start, starsFor, sure, SURE_PRIZE, take, tasks, thisWeek, waiting, wear, type Arena, type Result } from "../lib/stars.ts";
import { memory } from "../lib/store.ts";

const noon = new Date(2026, 11, 25, 12).getTime(), DAY = 86_400_000; // a Friday
const game = (more: Partial<Result> = {}): Result => ({ won: 1, right: 7, count: 10, level: "mix", how: "random", at: noon, ...more });
const after = (n: number, more: Partial<Result> = {}, from: Arena = start) => Array.from({ length: n }).reduce<Arena>((a) => played(a, game(more)).arena, from);

test("the estimate of vocabulary goes where the answers point", () => {
  const first = guess(FIRST, 0, game()); assert.ok(first > 1_150 && first < 1_500, `a good first battle: ${first}`);
  assert.ok(guess(FIRST, 0, game({ right: 10 })) > first, "more right answers, more words"); assert.ok(guess(3_000, 0, game({ right: 3, won: 0 })) < 3_000, "guessing lowers it"); assert.equal(guess(FIRST, 0, game({ count: 0, right: 0 })), FIRST);
  const calm = guess(FIRST, 20, game()); assert.ok(calm > FIRST && calm - FIRST < (first - FIRST) / 2, "after ten battles it moves slowly");
  assert.ok(guess(FIRST, 0, game({ won: 0 })) > FIRST, "a quicker friend takes no words away"); assert.ok(guess(FIRST, 0, game({ won: 0 })) < first);
  assert.equal(guess(8_000, 20, game({ level: "A1", right: 10 })), 8_000, "easy words prove nothing new"); assert.ok(after(60, { right: 10, level: "A1" }).words <= 1_700, "and nobody climbs on them");
  assert.ok(after(60, { right: 10, level: "C2" }).words > 10_000); assert.ok(after(60, { right: 2, won: 0 }).words >= 100);
  assert.ok(chance(1_000, "A1") > chance(1_000, "C1")); assert.equal(chance(100, "C2"), 0.25); assert.equal(chance(20_000, "A1"), 1);
});
test("levels follow the number of words", () => {
  assert.deepEqual([100, 499, 500, 1_499, 1_500, 3_000, 5_000, 8_000, 10_000, 20_000].map(levelOf), ["Pre-A1", "Pre-A1", "A1", "A1", "A2", "B1", "B2", "C1", "C2", "C2"]);
  assert.deepEqual([rung(100), rung(20_000)], [0, 6]); assert.deepEqual(ahead(1_000), { from: 500, to: 1_500, share: 0.5 }); assert.equal(ahead(12_000).to, null);
});
test("stars are paid for answers and for the result, and twice while Premium is open", () => {
  assert.deepEqual([starsFor(game()), starsFor(game({ won: 0.5 })), starsFor(game({ won: 0 })), starsFor(game({ count: 0 })), starsFor(game(), false)], [18, 14, 10, 0, 9]);
  const p = played(start, game()); assert.deepEqual([p.arena.stars, p.arena.rated, p.stars], [18, 1, 18]); assert.equal(played(start, game({ count: 0 })).arena, start, "leaving at once brings nothing");
});
test("the tasks of a day are counted, paid once and gone tomorrow", () => {
  let a = after(3); const at = (id: string, now = noon) => [...tasks(a, now), daily(a, now), sure(a, now)].find((x) => x.id === id)!;
  assert.deepEqual(["three", "run", "five", "right", "real", "long", "day"].map((id) => at(id).state), ["ready", "ready", "open", "open", "ready", "open", "ready"]); assert.equal(waiting(a, noon), 4);
  const before = a.stars; a = take(take(a, "run", noon), "run", noon); assert.equal(a.stars, before + 100); assert.equal(at("run").state, "done"); assert.equal(take(a, "five", noon), a, "what is not done is not paid");
  const tomorrow = noon + DAY; assert.deepEqual(tasks(a, tomorrow).map((x) => x.have), [0, 0, 0, 0, 0, 0]); assert.equal(take(a, "three", tomorrow), a);
  a = after(1, { won: 0 }, after(2)); assert.deepEqual([at("run").have, a.today.run], [2, 0], "a defeat ends the run"); a = after(1, { won: 0.5 }, after(2)); assert.equal(at("run").have, 3, "a draw does not");
  a = after(1, { how: "bot" }); assert.equal(at("real").have, 0, "the robot is not a person");
});
test("after ten battles the level is certain and pays once for ever", () => {
  let a = after(9); assert.equal(sure(a, noon).state, "open"); a = after(1, {}, a); const s = a.stars; a = take(a, "sure", noon); assert.equal(a.stars, s + SURE_PRIZE);
  a = take(after(1, { at: noon + DAY }, a), "day", noon + DAY); assert.equal(sure(a, noon + DAY).state, "done", "it is remembered on other days too");
});
test("a row of days, its prizes, and the mending of one missed day", () => {
  const on = (...back: number[]): Arena => ({ ...start, stars: 500, days: back.map((b) => new Date(noon - b * DAY)).map((d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`).sort() });
  assert.deepEqual([on(), on(0), on(1), on(0, 1, 2), on(2, 3)].map((a) => row(a, noon)), [0, 1, 1, 3, 0]); assert.deepEqual([daily(on(0), noon).stars, daily(on(0, 1, 2, 3, 4, 5, 6), noon).stars, daily(on(1, 2, 3, 4, 5, 6), noon).stars, daily(on(1), noon).state], [10, 50, 50, "open"]);
  assert.deepEqual(thisWeek(on(0, 4, 5), noon).map((d) => [d.day.slice(8), d.done, d.today]), [["21", true, false], ["22", false, false], ["23", false, false], ["24", false, false], ["25", true, true], ["26", false, false], ["27", false, false]]);
  assert.deepEqual([broken(on(2, 3), noon), broken(on(0, 2, 3), noon), broken(on(1, 2), noon), broken(on(3), noon)], [3, 4, 0, 0]); const a = mend(on(2, 3), noon); assert.deepEqual([a.stars, row(a, noon)], [500 - MEND, 3]); const poor = { ...on(2, 3), stars: 5 }; assert.equal(mend(poor, noon), poor); assert.equal(mend(a, noon), a);
});
test("a frame is bought once, then only put on and taken off", () => {
  let a: Arena = { ...start, stars: 700 }; a = wear(a, "gold"); assert.deepEqual([a.stars, a.own, a.frame], [400, ["gold"], "gold"]); assert.equal(wear(a, "ice"), a, "not enough stars");
  a = wear(a, "gold"); assert.deepEqual([a.stars, a.frame], [400, ""]); a = wear(a, "gold"); assert.deepEqual([a.stars, a.frame], [400, "gold"]); assert.ok(FRAMES.every(([, price], i) => !i || price > FRAMES[i - 1][1]));
});
test("damaged stars are put right, good ones survive the phone", () => {
  for (const x of [null, 5, "x", {}, { words: "a", stars: -5, days: [1, "x"], own: ["hack"], frame: "gold", level: "Z", today: { day: "x" } }]) { const a = cleanArena(x); assert.deepEqual([a.words, a.stars, a.days, a.own, a.frame, a.level], [FIRST, 0, [], [], "", "mix"]); }
  const a = wear(take({ ...after(4), stars: 900 }, "day", noon), "gold"); assert.deepEqual(cleanArena(JSON.parse(JSON.stringify(a))), a);
});
test("a battle fills the progress once, with what it brought", () => {
  const fight: Fight = { id: "abcdefgh", user: "ali_01", name: "Ali", look: "person", photo: 0, mine: 4, theirs: 3, won: true, at: noon, how: "random" }, words = Array.from({ length: 10 }, (_, i) => ({ word: `w${i}`, right: i < 7 }));
  const p = battled(empty, fight, words, "mix"); assert.deepEqual([p.fights[0].stars, p.fights[0].from, p.fights[0].right, p.fights[0].count, p.games, p.arena.rated], [18, FIRST, 7, 10, 1, 1]); assert.equal(p.fights[0].to, p.arena.words); assert.equal(battled(p, fight, words), p);
  const again = parse(JSON.stringify(p)); assert.deepEqual(again.fights, p.fights); assert.deepEqual(again.arena, p.arena); assert.deepEqual(parse(JSON.stringify(battled(empty, { ...fight, look: "malika", how: "bot" }, words))).fights[0].look, "malika"); assert.equal(parse(JSON.stringify({ fights: [{ ...fight, look: "robot", how: "bot" }] })).fights[0].look, "personScarf", "the teacher was a robot once");
  const card = cardOf(p, noon); assert.deepEqual([card.words, card.rated, card.frame], [p.arena.words, 1, ""]); assert.deepEqual(befriend(befriend(empty, "ali_01"), "ali_01").friends, []); assert.deepEqual(parse('{"friends":["ali_01","ali_01","<b>",5]}').friends, ["ali_01"]);
});
test("a plan leads from one's own level to a higher one by a day", () => {
  assert.deepEqual(above("A2"), ["B1", "B2", "C1", "C2", "master"]); assert.deepEqual(above("master"), []); assert.ok(STAGES.every(([id], i) => !i || wordsOf(id) > wordsOf(STAGES[i - 1][0])));
  const l = load({ level: "A1", goal: "A2", until: "2027-02-23" }, noon); assert.deepEqual(l, { days: 60, total: 1_000, daily: 17, weekly: 119, monthly: 510 }); assert.equal(load({ level: "A1", goal: "A2", until: "2026-12-25" }, noon).daily, 1_000); assert.equal(load({ level: "A1", goal: "A2", until: "2020-01-01" }, noon).days, 1);
  assert.deepEqual([inMonths(noon, 3), inMonths(new Date(2026, 7, 31).getTime(), 6)], ["2027-03-25", "2027-02-28"]); assert.deepEqual([goalOf(1), goalOf(17), goalOf(999)], [5, 17, 100]);
  const plan = { level: "A1", goal: "B1", aim: "ielts", until: "2027-02-23", made: "2026-12-25" }; assert.deepEqual(cleanPlan(plan), plan); for (const bad of [null, {}, { ...plan, goal: "A1" }, { ...plan, aim: "x" }, { ...plan, until: "soon" }]) assert.equal(cleanPlan(bad), null);
  const kept: Progress = parse(JSON.stringify({ ...empty, plan, goal: 17 })); assert.deepEqual([kept.plan, kept.goal], [plan, 17]);
});
test("the ranking holds everybody who has played, the best first", async () => {
  const time = { now: 5_000_000 }, box = memory(() => time.now), people = players(box, () => time.now), one = (user: string, words: number, rated: number, key = user[0], before?: string) => people.claim({ user, key: key.repeat(32), card: { name: user, words, rated }, before });
  await one("ali_01", 1_200, 2); time.now++; await one("bobur", 3_000, 5); time.now++; await one("cho_01", 1_200, 1); await one("dono", 9_000, 0); let r = await people.ranking("ali_01"); assert.deepEqual([r.top.map((x) => x.user), r.place, r.all], [["bobur", "ali_01", "cho_01"], 2, 3], "whoever has never played has no place");
  await one("ali_01", 4_000, 3); r = await people.ranking("cho_01"); assert.deepEqual([r.top.map((x) => x.user), r.place], [["ali_01", "bobur", "cho_01"], 3]); await one("ali_new", 4_000, 3, "a", "ali_01"); assert.deepEqual((await people.ranking(null)).top.map((x) => x.user), ["ali_new", "bobur", "cho_01"], "a new name keeps the place");
  assert.ok(!JSON.stringify(r).includes("trace")); const c = cleanCard({ words: 1e9, rated: -3, frame: "hack" }); assert.deepEqual([c.words, c.rated, c.frame], [20_000, 0, ""]);
});
