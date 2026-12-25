import { both } from "./arena.ts";
import type { View } from "./duel.ts";

const much = (v: View) => v.sides.reduce((n, s) => n + (s ? 1 + s.picks.length + (s.start ? 1 : 0) + (s.left ? 1 : 0) : 0), 0);
/** What a phone knows after one more reply. Replies overtake one another and may be out of date, so nothing that was known is given up. */
export function newer(last: View | null, got: View): View {
  if (!last) return got;
  return {
    ...got, now: Math.max(got.now, last.now), me: got.me ?? last.me, people: [got.people[0], got.people[1] ?? last.people[1]], sides: [both(got.sides[0], last.sides[0])!, both(got.sides[1], last.sides[1])],
    right: got.right.map((r, i) => (r >= 0 ? r : last.right[i])), asks: got.asks ?? last.asks, memo: much(got) >= much(last) ? got.memo : last.memo, said: (got.said?.[1] ?? 0) >= (last.said?.[1] ?? 0) ? got.said ?? last.said : last.said, ...((got.last || last.last) && { last: Math.max(got.last ?? 0, last.last ?? 0) }),
  };
}
