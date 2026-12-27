// The rules of a group game of Word Battle, one and the same on the server and on every phone. As in a battle of two (lib/arena.ts) everything on the
// screen follows from the time and from what was pressed, so all see the same question in the same moment.
import { cleanLevel } from "./arena.ts";
import type { Look } from "./looks.ts";
import type { FrameId } from "./stars.ts";

/** The number of these rules: a phone with the page of a former version is asked to take the new one. */
export const CROWD = 1;
/** find: one right translation out of four. truth: a word with one translation, right or wrong. mix: both, half and half. */
export const KINDS = ["mix", "find", "truth"] as const, COUNTS = [10, 15, 20, 30] as const, TEAMS = [0, 2, 3, 4] as const, SEATS = 60, LEAST = 2, NAME = 24;
export type Kind = (typeof KINDS)[number];
export type Sort = Exclude<Kind, "mix">;
export type Meaning = { uz: string; ru: string };
/** One question. In "truth" the only option is what is claimed; there 0 says "true" and 1 "false". */
export type Quiz = { word: string; sort: Sort; options: Meaning[] };
export type Rule = { kind: Kind; count: number; level: string; teams: number; /** the one who opened the room plays too; if not, their screen shows the questions to all */ plays: boolean };
/** Which question, which option, right or not, after how many milliseconds, and when (the server's clock). */
export type Press = [i: number, option: number, right: 0 | 1, took: number, at: number];
export type Mate = { id: string; name: string; look: Look; photo: number; user?: string; frame?: FrameId | ""; joined: number; team?: number; left?: number };
/** One line of the table. `last`: what the question before brought, null without an answer. */
export type Line = { id: string; points: number; hits: number; run: number; last: number | null; ms: number };

/** Milliseconds. LIMITS: for one question. LATE: an answer that was pressed in time may be so long on its way. SHOWN: the right answer and the table are looked at. START: 3, 2, 1. */
export const LIMITS: Record<Sort, number> = { find: 12_000, truth: 8_000 }, LATE = 700, SHOWN = 4_500, START = 4_600;
/** Whoever has not answered so many questions in a row is no longer waited for, until they answer again. */
const QUIET = 2;

const of = <T>(list: readonly T[], x: unknown, other: T): T => list.find((y) => y === x) ?? other;
export const RULE: Rule = { kind: "mix", count: 10, level: "mix", teams: 0, plays: true };
export const cleanRule = (x: any, old: Rule = RULE): Rule => ({ kind: of(KINDS, x?.kind, old.kind), count: of<number>(COUNTS, x?.count, old.count), level: x?.level === undefined ? old.level : cleanLevel(x.level), teams: of<number>(TEAMS, x?.teams, old.teams), plays: typeof x?.plays === "boolean" ? x.plays : old.plays });
export const cleanName = (x: unknown) => String(x ?? "").replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim().slice(0, NAME);
/** Six digits, also when they are written "482 915". */
export const cleanCode = (x: unknown): string | null => /^[1-9]\d{5}$/.exec(String(x ?? "").replace(/[\s-]/g, ""))?.[0] ?? null;
/** The room in what a camera has read: the address in the QR code, or the number alone. */
export const roomIn = (text: string): string | null => cleanCode(/[?&]room=(\d{6})(?!\d)/.exec(text)?.[1] ?? text);

export type Walk = { phase: "ready" | "ask" | "shown" | "over"; /** the question, from 0 */ i: number; opens: number; /** when this phase ends, 0: never */ until: number; /** when each finished question closed */ closes: number[] };
/** Where a round is now. `closeOf`: when all who are waited for have answered question i. */
export function walk(at: number, sorts: Sort[], closeOf: (i: number, opens: number) => number, now: number): Walk {
  const closes: number[] = []; if (now < at) return { phase: "ready", i: 0, opens: at, until: at, closes };
  let opens = at;
  for (let i = 0; i < sorts.length; i++) {
    const end = Math.min(opens + LIMITS[sorts[i]] + LATE, Math.max(opens, closeOf(i, opens))); if (now < end) return { phase: "ask", i, opens, until: end, closes };
    closes.push(end); if (now < end + SHOWN) return { phase: "shown", i, opens, until: end + SHOWN, closes }; opens = end + SHOWN;
  }
  return { phase: "over", i: Math.max(0, sorts.length - 1), opens, until: 0, closes };
}

/** When a question closes before its time: with the last answer of all who are waited for. `gone`: when somebody left for the first time in this round. */
export function closer(ids: string[], picks: Map<string, Press[]>, gone: Map<string, number>) {
  const said = ids.map((id) => ({ away: gone.get(id) ?? Infinity, at: new Map(picks.get(id)?.map((p) => [p[0], p[4]])) }));
  const waited = (i: number, opens: number) => said.filter((x) => x.away > opens && !(i >= QUIET && Array.from({ length: QUIET }, (_, k) => i - 1 - k).every((k) => !x.at.has(k))));
  return { waited, closeOf: (i: number, opens: number) => { const all = waited(i, opens); return all.length ? Math.max(...all.map((x) => x.at.get(i) ?? x.away)) : Infinity; } };
}

const BASE: Record<Sort, number> = { find: 100, truth: 60 }, ROW = 10, MOST = 5;
/** What a right answer brings: up to twice the base for a quick one, and a little for every right answer in a row before it. */
export const worth = (sort: Sort, took: number, run: number) => BASE[sort] + Math.round(BASE[sort] * Math.max(0, 1 - took / LIMITS[sort])) + ROW * Math.min(MOST, Math.max(0, run - 1));
/** The table after so many finished questions, the best first. */
export function table(sorts: Sort[], ids: string[], picks: Map<string, Press[]>, closed: number): Line[] {
  return ids.map((id) => {
    const by = new Map(picks.get(id)?.map((p) => [p[0], p])), line: Line = { id, points: 0, hits: 0, run: 0, last: null, ms: 0 };
    for (let i = 0; i < closed; i++) { const p = by.get(i); line.run = p?.[2] ? line.run + 1 : 0; line.last = p ? (p[2] ? worth(sorts[i], p[3], line.run) : 0) : null; line.points += line.last ?? 0; line.hits += p?.[2] ?? 0; line.ms += p?.[3] ?? 0; }
    return line;
  }).sort((a, b) => b.points - a.points || b.hits - a.hits || a.ms - b.ms);
}
/** From 1; equal points share a place. */
export const placeOf = (lines: { points: number }[], points: number) => lines.filter((l) => l.points > points).length + 1;

/** Who plays in which team: the chosen one, and everybody else where the fewest are. */
export function sides(mates: Pick<Mate, "id" | "team" | "joined">[], teams: number): Record<string, number> {
  const out: Record<string, number> = {}; if (!teams) return out; const size = Array<number>(teams).fill(0);
  const has = (m: { team?: number }) => m.team !== undefined && m.team < teams; for (const m of mates) if (has(m)) { out[m.id] = m.team!; size[m.team!]++; }
  for (const m of mates.filter((m) => !has(m)).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1))) { const k = size.indexOf(Math.min(...size)); out[m.id] = k; size[k]++; }
  return out;
}
/** The points of a team are the average of its players, so a smaller team is not behind from the start. */
export const teamTable = (lines: Line[], team: Record<string, number>, teams: number) => Array.from({ length: teams }, (_, k) => { const all = lines.filter((l) => team[l.id] === k); return { team: k, size: all.length, points: all.length ? Math.round(all.reduce((n, l) => n + l.points, 0) / all.length) : 0 }; }).sort((a, b) => b.points - a.points);
/** The share of questions that was known, not guessed: of four options one is right by chance, of two every second. */
export const known = (all: { right: boolean; sort?: Sort }[]) => (all.length ? Math.max(0, all.reduce((n, x) => { const luck = x.sort === "truth" ? 0.5 : 0.25; return n + (Number(x.right) - luck) / (1 - luck); }, 0) / all.length) : 0);
