import assert from "node:assert/strict";
import test from "node:test";
import { begins, cleanCount, cleanLevel, FAST, GRACE, LIMIT, POINT, press, READY, SHOWN, state, username, WAIT, worth, type Side } from "../lib/arena.ts";

const T = 1_000_000, side = (more: Partial<Side> = {}): Side => ({ joined: T, picks: [], ...more });
test("a battle waits for the friend, and the one who called begins it", () => {
  const host = side(); assert.equal(state(3, host, null, T + 50_000).phase, "waiting");
  assert.equal(state(3, host, side({ joined: T + 5, no: T + 5 }), T + 10).phase, "refused");
  const guest = side({ joined: T + 1_000 }); assert.equal(state(3, host, guest, T + 2_000).phase, "lobby");
  assert.equal(begins(host, guest), T + 1_000 + WAIT + READY, "by itself"); const go = { ...host, start: T + 3_000 };
  assert.equal(begins(go, guest), T + 3_000 + READY); assert.equal(state(3, go, guest, T + 3_001).phase, "ready"); assert.deepEqual([state(3, go, guest, T + 3_000 + READY).phase, state(3, go, guest, T + 3_000 + READY).i], ["ask", 0]);
  assert.equal(state(3, { ...host, left: T + 9 }, null, T + 10).phase, "refused", "the call was taken back");
});
test("whoever finds the word gets its points, the quicker one more, also when that answer comes a little later", () => {
  const host = side({ start: T }), guest = side(), sides: [Side, Side] = [host, guest], from = T + READY;
  const p = press(2, sides, 0, 0, 2, true, 900, from + 1_000)!; assert.deepEqual(p, [0, 2, 1, 900, from + 1_000]); host.picks.push(p);
  let s = state(2, host, guest, from + 1_100); assert.deepEqual([s.phase, s.until], ["ask", from + 1_000 + GRACE], "the other one has a moment left");
  guest.picks.push(press(2, sides, 1, 0, 2, true, 700, from + 1_300)!); // pressed earlier, but came over a slower net
  s = state(2, host, guest, from + 1_301); assert.deepEqual([s.phase, s.firsts, s.score, s.right], ["shown", [1], [POINT, POINT + FAST], [1, 1]]); assert.deepEqual([worth(s.firsts, 0, 0, true), worth(s.firsts, 1, 0, true), worth(s.firsts, 1, 0, false)], [POINT, POINT + FAST, 0]);
  const next = from + 1_300 + SHOWN; s = state(2, host, guest, next); assert.deepEqual([s.phase, s.i, s.opens], ["ask", 1, next]);
  assert.equal(press(2, sides, 0, 0, 1, true, 100, next + 50), null, "that word is over"); host.picks.push(press(2, sides, 0, 1, 1, false, 500, next + 500)!);
  assert.equal(press(2, sides, 0, 1, 3, true, 600, next + 600), null, "one answer for a word"); assert.equal(state(2, host, guest, next + 5_000).phase, "ask", "a wrong answer leaves the time to the other");
  s = state(2, host, guest, next + LIMIT); assert.deepEqual([s.phase, s.firsts], ["shown", [1, null]]); s = state(2, host, guest, next + LIMIT + SHOWN); assert.deepEqual([s.phase, s.winner, s.score], ["over", 1, [POINT, POINT + FAST]]);
  const slow = side({ start: T, picks: [[0, 2, 1, 900, from + 900]] }), late = side({ picks: [[0, 2, 1, 3_000, from + 3_000]] }); s = state(1, slow, late, from + 3_001); assert.deepEqual([s.phase, s.score], ["shown", [POINT + FAST, POINT]], "whoever needs two seconds more finds it too");
});
test("nobody can say that an answer took no time", () => {
  const sides: [Side, Side] = [side({ start: T }), side()], at = T + READY + 4_000;
  assert.equal(press(1, sides, 0, 0, 0, true, 1, at)![3], 2_500); assert.equal(press(1, sides, 0, 0, 0, true, 99_999, at)![3], 4_000); assert.equal(press(1, sides, 0, 0, 0, true, NaN, at)![3], 4_000);
  for (const option of [-1, 4, 1.5, NaN]) assert.equal(press(1, sides, 0, 0, option, true, 900, at), null);
});
test("whoever goes away loses, also without saying so", () => {
  const host = side({ start: T }), from = T + READY; assert.deepEqual([state(9, host, side({ left: from + 50 }), from + 60).phase, state(9, host, side({ left: from + 50 }), from + 60).winner], ["over", 0]);
  const guest = side(); let opens = from; for (let i = 0; i < 5; i++) { host.picks.push([i, 0, 0, 500, opens + 500]); opens += LIMIT + SHOWN; }
  const s = state(9, host, guest, opens); assert.deepEqual([s.phase, s.gone, s.winner], ["over", 1, 0]);
  const both = state(100, side({ start: T }), side(), T + 3_600_000); assert.deepEqual([both.phase, both.gone, both.winner, both.firsts.length], ["over", null, null, 4], "two sleeping phones do not play for ever");
});
test("settings and usernames are cleaned", () => {
  assert.deepEqual([cleanCount(30), cleanCount("100"), cleanCount(1), cleanCount(5000), cleanCount("x")], [30, 100, 5, 100, 30]); assert.deepEqual([cleanLevel("B1"), cleanLevel("Z"), cleanLevel(null)], ["B1", "mix", "mix"]);
  assert.deepEqual([" @Ali_01", "aziza.k", "ali", "1ali", "ali__x", "ali.", "алишер", "admin", "x".repeat(21), 5].map(username), ["ali_01", "aziza.k", null, null, null, null, null, null, null, null]);
});
