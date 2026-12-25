// How strong the teacher and the ten players of lib/cast.ts are. Not always right and not always quick: they play about as well as the learner does,
// so that a game is close, and sometimes the one wins, sometimes the other.
import { LIMIT, worth, type Side } from "./arena.ts";
import { chance, type Arena } from "./stars.ts";

export type Mind = { /** the share of words the learner is expected to find, and in how many milliseconds */ right: number; pace: number; /** by how much of a game this one wants to be ahead at the end; below 0 it falls behind */ aim: number; /** a little slower or quicker by nature */ quick: number };
/** Until something is known about somebody: how long a right answer takes. */
export const PACE = 3_000;
const between = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
/** Somebody who keeps winning meets a stronger opponent, somebody who keeps losing an easier one; in between it is open. */
export const wish = (ai: number) => between(0.52 + 0.17 * ai, 0.12, 0.88);

export function mind(a: Pick<Arena, "words" | "pace" | "ai">, level: string, quick = 1, random = Math.random): Mind {
  const ahead = random() < wish(a.ai ?? 0); return { right: chance(a.words, level), pace: a.pace ?? PACE, aim: (ahead ? 1 : -1) * (0.07 + random() * 0.12), quick };
}

/** What it does with the word that has just opened: whether it finds the answer, and after how many milliseconds. It goes by what the learner has shown so far
    in this game and by who is ahead: `firsts` as in lib/arena.ts, the learner is 0. */
export function plan(m: Mind, count: number, i: number, sides: [Side, Side], firsts: (0 | 1 | null)[], random = Math.random): { right: boolean; wait: number } {
  const done = sides[0].picks.filter((p) => p[0] < i), hits = done.filter((p) => p[2]), PRIOR = 4;
  const right = (m.right * PRIOR + hits.length) / (PRIOR + i), pace = (m.pace * PRIOR + hits.reduce((n, p) => n + p[3], 0)) / (PRIOR + hits.length);
  const score = (who: 0 | 1) => sides[who].picks.reduce((n, p) => n + (p[0] < i ? worth(firsts, who, p[0], !!p[2]) : 0), 0), lead = (score(1) - score(0)) / 12, need = between((m.aim * count - lead) / (count - i), -1, 1);
  const normal = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()), good = random() < between(right + 0.32 * need, 0.15, 0.96);
  return { right: good, wait: Math.round(between(pace * m.quick * Math.exp(-0.75 * need + 0.32 * normal) * (good ? 1 : 1.25), 850, LIMIT - 900)) };
}
