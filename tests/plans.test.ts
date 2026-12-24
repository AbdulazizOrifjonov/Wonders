import assert from "node:assert/strict";
import test from "node:test";
import { active, cost, ends, has, money, OPEN, PLANS } from "../lib/plans.ts";

test("the discount is the real difference from paying month by month", () => {
  assert.deepEqual(PLANS.map((p) => cost(p.id)), [{ total: 19_000, usual: 19_000, off: 0 }, { total: 90_000, usual: 114_000, off: 21 }, { total: 144_000, usual: 228_000, off: 37 }]);
});
test("a package ends on the same day, or on the last day of a shorter month", () => {
  const on = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();
  assert.deepEqual([ends(on(2026, 12, 23), 12), ends(on(2026, 12, 23), 1), ends(on(2027, 1, 31), 1), ends(on(2026, 8, 31), 6)], [on(2027, 12, 23), on(2027, 1, 23), on(2027, 2, 28), on(2027, 2, 28)]);
});
test("Premium stops when its time is over", () => {
  assert.deepEqual([active(null, 5), active({ plan: "month", until: 6 }, 5), active({ plan: "month", until: 5 }, 5)], [false, true, false]);
});
test("Premium is open for everybody, with or without a package", () => {
  assert.equal(OPEN, true); assert.equal(has(null, 5), true); assert.deepEqual([has(null, 5, false), has({ plan: "year", until: 9 }, 5, false)], [false, true]);
});
test("sums are written in groups of three", () => assert.deepEqual([0, 900, 19_000, 1_144_000].map((n) => money(n).replace(/\u00a0/g, " ")), ["0", "900", "19 000", "1 144 000"]));
