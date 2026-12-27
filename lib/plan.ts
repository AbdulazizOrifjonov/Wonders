// The learner's own plan: from the words they know to the words they want, by a day they choose.
import { DAY, dayKey, daysBack, isDay } from "./day.ts";
import { SIZES } from "./stars.ts";

export const AIMS = ["ielts", "cefr", "general"] as const;
export type Aim = (typeof AIMS)[number];
/** From the very beginning up to the words of an educated native speaker. */
export const STAGES = [["zero", 0], ...SIZES, ["master", 15_000]] as const;
export type Stage = (typeof STAGES)[number][0];
export type Plan = { level: Stage; aim: Aim; goal: Stage; /** the last day, 2027-06-30 */ until: string; made: string };
export const wordsOf = (s: Stage) => STAGES.find(([id]) => id === s)![1];
/** The aims above one's own level. */
export const above = (level: Stage): Stage[] => STAGES.filter(([, n]) => n > wordsOf(level)).map(([id]) => id);
/** The level whose lessons somebody begins with: the first one they do not know yet. */
export const begin = (level: Stage) => (["A1", "A2", "B1", "B2", "C1", "C2"] as const).find((l) => wordsOf(l) > wordsOf(level)) ?? "C2";
/** More new words a day than this are forgotten faster than they are learned. */
export const MUCH = 40;
export type Load = { days: number; total: number; daily: number; weekly: number; monthly: number };
export function load(p: Pick<Plan, "level" | "goal" | "until">, from: number): Load {
  const total = Math.max(0, wordsOf(p.goal) - wordsOf(p.level)), days = Math.max(1, Math.round((Date.parse(`${p.until}T12:00:00`) - daysBack(from, 0)) / DAY)), daily = Math.max(1, Math.ceil(total / days));
  return { days, total, daily, weekly: Math.min(total, daily * 7), monthly: Math.min(total, daily * 30) };
}
/** A day so many months from now, as a date field writes it. */
export const inMonths = (now: number, months: number) => { const d = new Date(daysBack(now, 0)), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + months); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return dayKey(d.getTime()); };
export function cleanPlan(x: any): Plan | null {
  const stage = (s: unknown) => STAGES.find(([id]) => id === s)?.[0], level = stage(x?.level), goal = stage(x?.goal), aim = AIMS.find((a) => a === x?.aim);
  return level && goal && aim && isDay(x.until) && isDay(x.made) && wordsOf(goal) > wordsOf(level) ? { level, goal, aim, until: x.until, made: x.made } : null;
}
/** What the level test said (lib/level.ts), and when. */
export type Test = { level: Stage; right: number; at: number };
export const cleanTest = (x: any): Test | null => { const level = STAGES.find(([id]) => id === x?.level)?.[0]; return level && Number.isInteger(x.right) && x.right >= 0 && Number.isFinite(x.at) ? { level, right: x.right, at: x.at } : null; };
/** Answers a day that belong to a plan: at least five, at most a hundred. */
export const goalOf = (daily: number) => Math.min(100, Math.max(5, daily));
