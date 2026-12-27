// What a Word Battle brings: stars, and an estimate of how many English words the player knows. Everything is worked out on the player's own
// phone from what they have really answered; nothing is given by chance.
import { DAY, dayKey, daysBack, isDay } from "./day.ts";
import { OPEN } from "./plans.ts";

/** About how many words somebody of a level knows. The numbers are the usual round ones; the test, the plan and the battles share them. */
export const SIZES = [["A1", 500], ["A2", 1_500], ["B1", 3_000], ["B2", 5_000], ["C1", 8_000], ["C2", 10_000]] as const;
/** How hard the words of a battle are, as the size of vocabulary that knows half of them. "mix" is A1 to B2. */
const HARD: Record<string, number> = { ...Object.fromEntries(SIZES), mix: 1_800 };
export const FIRST = 1_000, SURE = 10, SURE_PRIZE = 200, MEND = 100, LEAST = 100, MOST = 20_000;
/** 0 before A1, 1 for A1, ..., 6 for C2. */
export const rung = (words: number) => SIZES.filter(([, n]) => words >= n).length;
export const levelOf = (words: number) => (rung(words) ? SIZES[rung(words) - 1][0] : "Pre-A1");
/** Where the next level begins and how much of the way to it is done. */
export function ahead(words: number): { from: number; to: number | null; share: number } { const r = rung(words), from = r ? SIZES[r - 1][1] : 0, to = SIZES[r]?.[1] ?? null; return { from, to, share: to === null ? 1 : (words - from) / (to - from) }; }

/** How much of the hard-to-guess part somebody with so many words should find: 0 to 1. Three times fewer words than needed: nothing; three times more: everything. */
const share = (words: number, hard: number) => Math.min(1, Math.max(0, (1 + Math.log(words / hard) / Math.log(3)) / 2));
/** The chance of the right answer out of four, guesses included. */
export const chance = (words: number, level: string) => 0.25 + 0.75 * share(words, HARD[level] ?? HARD.mix);

export type Result = { /** 1 won, 0.5 even, 0 lost */ won: 0 | 0.5 | 1; right: number; count: number; level: string; how: How; at: number; /** how long a right answer took, in milliseconds */ pace?: number; /** the share that was known, when it is worked out otherwise than with four options */ found?: number };
export type How = "friend" | "random" | "bot" | "party";
/** The estimate after a battle: it moves to what the answers show, quickly in the first ten battles, then calmly. A win adds a little, but easy words never lift anybody above what they can prove. */
export function guess(words: number, rated: number, r: Pick<Result, "won" | "right" | "count" | "level" | "found">): number {
  if (!r.count) return words;
  const hard = HARD[r.level] ?? HARD.mix, young = rated < SURE, found = r.found ?? Math.max(0, (r.right / r.count - 0.25) / 0.75), pace = (young ? 0.5 : 0.15) * Math.min(1.5, Math.sqrt(r.count / 10));
  const next = words * 3 ** (pace * (found - share(words, hard))) * (r.won === 1 && words < hard * 3 ? (young ? 1.04 : 1.01) : 1);
  return Math.min(MOST, Math.max(LEAST, Math.round(next / 10) * 10));
}
/** Stars of one battle: half of the right answers and something for the result, twice as many with Premium, which everybody has. */
export const starsFor = (r: Pick<Result, "won" | "right" | "count">, double = OPEN) => (r.count ? (Math.ceil(r.right / 2) + (r.won === 1 ? 5 : r.won ? 3 : 1)) * (double ? 2 : 1) : 0);

type Today = { day: string; games: number; won: number; /** without a defeat, now and at best */ run: number; best: number; right: number; friends: number; long: number };
export type Arena = { words: number; rated: number; stars: number; /** days with a battle */ days: string[]; /** prizes that were taken: "2026-12-25:run", "sure" */ got: string[]; today: Today; own: FrameId[]; frame: FrameId | ""; count: number; level: string; /** how long a right answer usually takes, in milliseconds */ pace?: number; /** above 0: the learner has won the last games with AI players, below 0: lost them (lib/rival.ts) */ ai?: number };
const morning = (day = ""): Today => ({ day, games: 0, won: 0, run: 0, best: 0, right: 0, friends: 0, long: 0 });
export const FRAMES = [["gold", 300], ["ice", 500], ["fire", 800], ["night", 1_200], ["crystal", 2_000], ["royal", 5_000]] as const;
export type FrameId = (typeof FRAMES)[number][0];
export const isFrame = (x: unknown): x is FrameId => FRAMES.some(([id]) => id === x);
export const start: Arena = { words: FIRST, rated: 0, stars: 0, days: [], got: [], today: morning(), own: [], frame: "", count: 10, level: "mix" };

export function cleanArena(x: any): Arena {
  if (!x || typeof x !== "object") return start;
  const n = (v: unknown, most = 1e7) => Math.min(most, Math.max(0, Math.floor(Number(v)) || 0)), list = (v: unknown): any[] => (Array.isArray(v) ? v : []), own = FRAMES.map(([id]) => id).filter((id) => list(x.own).includes(id)), day = x.today;
  return { words: n(x.words, MOST) < LEAST ? FIRST : n(x.words, MOST), rated: n(x.rated), stars: n(x.stars), days: [...new Set(list(x.days).filter(isDay))].sort().slice(-400), got: list(x.got).filter((g) => typeof g === "string").slice(-40),
    today: isDay(day?.day) ? { day: day.day, games: n(day.games), won: n(day.won), run: n(day.run), best: n(day.best), right: n(day.right), friends: n(day.friends), long: n(day.long) } : morning(),
    own, frame: own.find((id) => id === x.frame) ?? "", count: Math.min(100, Math.max(5, n(x.count) || start.count)), level: x.level in HARD ? x.level : "mix", ...(n(x.pace) && { pace: Math.max(300, n(x.pace, 10_000)) }), ...(Number.isFinite(x.ai) && { ai: Math.min(3, Math.max(-3, Number(x.ai))) }) };
}
/** What was done today; yesterday's list is gone. */
export const todayOf = (a: Arena, now: number): Today => (a.today.day === dayKey(now) ? a.today : morning(dayKey(now)));

/** A battle that is over. One in which nothing was asked changes nothing. */
export function played(a: Arena, r: Result): { arena: Arena; stars: number } {
  if (!r.count) return { arena: a, stars: 0 };
  const t = todayOf(a, r.at), run = r.won ? t.run + 1 : 0, stars = starsFor(r), day = dayKey(r.at);
  const pace = r.pace ? Math.round(a.pace ? a.pace * 0.6 + r.pace * 0.4 : r.pace) : a.pace, ai = r.how === "bot" ? Math.round(((a.ai ?? 0) * 0.6 + (r.won * 2 - 1)) * 100) / 100 : a.ai;
  return { stars, arena: { ...a, ...(pace && { pace }), ...(ai !== undefined && { ai }), words: guess(a.words, a.rated, r), rated: a.rated + 1, stars: a.stars + stars, days: a.days.includes(day) ? a.days : [...a.days, day].slice(-400),
    today: { day, games: t.games + 1, won: t.won + Number(r.won === 1), run, best: Math.max(t.best, run), right: t.right + r.right, friends: t.friends + Number(r.how !== "bot"), long: t.long + Number(r.count >= 30) } } };
}

/** Days in a row with a battle. Today still counts as open until it ends. */
export function row(a: Pick<Arena, "days">, now: number): number {
  const has = new Set(a.days); let back = has.has(dayKey(now)) ? 0 : 1, n = 0;
  while (has.has(dayKey(daysBack(now, back)))) { n++; back++; }
  return n;
}
/** The days from Monday to Sunday of this week. */
export const thisWeek = (a: Pick<Arena, "days">, now: number) => { const monday = daysBack(now, (new Date(now).getDay() + 6) % 7), has = new Set(a.days), today = dayKey(now); return Array.from({ length: 7 }, (_, i) => { const day = dayKey(monday + i * DAY); return { day, done: has.has(day), today: day === today }; }); };
/** How long the row would be if yesterday were not missed; 0 when there is nothing to mend. */
export function broken(a: Arena, now: number): number { const has = new Set(a.days); return has.has(dayKey(daysBack(now, 1))) || !has.has(dayKey(daysBack(now, 2))) ? 0 : row({ days: [...a.days, dayKey(daysBack(now, 1))] }, now); }
export const mend = (a: Arena, now: number): Arena => (broken(a, now) && a.stars >= MEND ? { ...a, stars: a.stars - MEND, days: [...a.days, dayKey(daysBack(now, 1))].sort() } : a);

/** The tasks of a day: what has to be done, how often, and the prize. */
export const TASKS = [["three", 3, 25, (t: Today) => t.games], ["run", 3, 100, (t: Today) => t.best], ["five", 5, 50, (t: Today) => t.won], ["right", 50, 40, (t: Today) => t.right], ["real", 1, 30, (t: Today) => t.friends], ["long", 1, 30, (t: Today) => t.long]] as const;
export type TaskId = (typeof TASKS)[number][0];
export type PrizeId = TaskId | "day" | "sure";
export type Prize<Id extends PrizeId = PrizeId> = { id: Id; have: number; need: number; stars: number; /** open: something is left to do; ready: it can be taken; done: it was taken */ state: "open" | "ready" | "done" };
const prize = <Id extends PrizeId>(a: Arena, now: number, id: Id, have: number, need: number, stars: number): Prize<Id> => ({ id, have: Math.min(have, need), need, stars, state: a.got.includes(id === "sure" ? "sure" : `${dayKey(now)}:${id}`) ? "done" : have >= need ? "ready" : "open" });
export const tasks = (a: Arena, now: number): Prize<TaskId>[] => { const t = todayOf(a, now); return TASKS.map(([id, need, stars, of]) => prize(a, now, id, of(t), need, stars)); };
/** For the first battle of a day; every seventh day in a row brings more. */
export const daily = (a: Arena, now: number): Prize<"day"> => { const run = row(a, now), done = a.days.includes(dayKey(now)), n = done ? run : run + 1; return prize(a, now, "day", done ? 1 : 0, 1, n % 7 ? 10 : 50); };
/** After ten battles the level is certain. */
export const sure = (a: Arena, now: number): Prize<"sure"> => prize(a, now, "sure", a.rated, SURE, SURE_PRIZE);
export function take(a: Arena, id: PrizeId, now: number): Arena {
  const p = [daily(a, now), sure(a, now), ...tasks(a, now)].find((x) => x.id === id); if (p?.state !== "ready") return a;
  const today = dayKey(now); return { ...a, stars: a.stars + p.stars, got: [...a.got.filter((g) => g === "sure" || g.startsWith(today)), id === "sure" ? "sure" : `${today}:${id}`] };
}
/** How many prizes wait to be taken. */
export const waiting = (a: Arena, now: number) => [daily(a, now), sure(a, now), ...tasks(a, now)].filter((p) => p.state === "ready").length;

/** Buys a frame for the picture and puts it on; one that is owned is only put on or taken off. */
export function wear(a: Arena, id: FrameId): Arena {
  const price = FRAMES.find(([x]) => x === id)![1]; if (a.own.includes(id)) return { ...a, frame: a.frame === id ? "" : id };
  return a.stars < price ? a : { ...a, stars: a.stars - price, own: [...a.own, id], frame: id };
}
