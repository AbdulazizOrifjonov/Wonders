import { PLANS, type Premium } from "./plans.ts";
import { dueCards, review, type Card } from "./practice.ts";

export type Saved = { word: string; uz: string; ru: string };
export type Group = { name: string; words: Saved[] };
/** The 3D figures a learner can choose from; the names are models in lib/models.ts. */
export const LOOKS = ["person", "personDoppi", "personGlasses", "personGirl", "personBun", "personScarf"] as const;
export type Look = (typeof LOOKS)[number];
/** `days` counts the answers given on each day, `recent` keeps the last searches, `goal` is answers a day. */
export type Progress = { saved: Saved[]; cards: Card[]; missed: string[]; groups: Group[]; days: Record<string, number>; recent: string[]; goal: number; premium: Premium | null; name: string; look: Look };
export const MAX_NAME = 24;
export const GOALS = [10, 20, 30, 50];
export const empty: Progress = { saved: [], cards: [], missed: [], groups: [], days: {}, recent: [], goal: 20, premium: null, name: "", look: "person" };
const DAY = 86_400_000;

/** Reads what the browser kept. Anything damaged is dropped, never the whole list. */
export function parse(raw: string | null): Progress {
  let data: any;
  try { data = JSON.parse(raw ?? ""); } catch { return empty; }
  const list = (x: unknown): any[] => (Array.isArray(x) ? x : []);
  const words = (x: unknown): Saved[] => list(x).filter((s) => typeof s?.word === "string").map((s) => ({ word: s.word, uz: String(s.uz ?? ""), ru: String(s.ru ?? "") }));
  const days = data?.days && typeof data.days === "object" ? Object.entries(data.days) : [];
  return {
    saved: words(data?.saved),
    cards: list(data?.cards).filter((c) => typeof c?.id === "string" && Number.isFinite(c.box) && Number.isFinite(c.due)),
    missed: list(data?.missed).filter((m) => typeof m === "string"),
    groups: list(data?.groups).filter((g) => typeof g?.name === "string" && g.name).map((g) => ({ name: g.name, words: words(g.words) })),
    days: Object.fromEntries(days.filter(([d, n]) => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(n))) as Record<string, number>,
    recent: list(data?.recent).filter((r) => typeof r === "string"),
    goal: GOALS.includes(data?.goal) ? data.goal : empty.goal,
    premium: PLANS.some((x) => x.id === data?.premium?.plan) && Number.isFinite(data.premium.until) ? { plan: data.premium.plan, until: data.premium.until } : null,
    name: typeof data?.name === "string" ? data.name.slice(0, MAX_NAME) : "",
    look: LOOKS.includes(data?.look) ? data.look : empty.look,
  };
}

const without = (words: Saved[], word: string) => words.filter((s) => s.word !== word);
const toggle = (words: Saved[], word: Saved) => (words.some((s) => s.word === word.word) ? without(words, word.word) : [word, ...words]);
export const toggleSaved = (p: Progress, word: Saved): Progress => ({ ...p, saved: toggle(p.saved, word) });

/** Group names are unique: asking for the same name again changes nothing. */
export function addGroup(p: Progress, name: string): Progress {
  const clean = name.trim().slice(0, 40);
  return !clean || p.groups.some((g) => g.name === clean) ? p : { ...p, groups: [...p.groups, { name: clean, words: [] }] };
}
export const dropGroup = (p: Progress, name: string): Progress => ({ ...p, groups: p.groups.filter((g) => g.name !== name) });
export const toggleInGroup = (p: Progress, name: string, word: Saved): Progress => ({ ...p, groups: p.groups.map((g) => (g.name === name ? { ...g, words: toggle(g.words, word) } : g)) });

/** A new group filled at once. If the name is taken, a number is added; the name that was used comes back too. */
export function makeGroup(p: Progress, name: string, words: Saved[]): { next: Progress; name: string } {
  const clean = name.trim().slice(0, 36) || "1", taken = new Set(p.groups.map((g) => g.name));
  let free = clean; for (let n = 2; taken.has(free); n++) free = `${clean} ${n}`;
  return { next: { ...p, groups: [...p.groups, { name: free, words: [...new Map(words.map((w) => [w.word, w])).values()] }] }, name: free };
}

export const remember = (p: Progress, query: string): Progress => {
  const q = query.trim();
  return q ? { ...p, recent: [q, ...p.recent.filter((r) => r !== q)].slice(0, 12) } : p;
};

/** The day on the learner's own clock, so an evening answer is never counted for tomorrow. */
export function dayKey(now: number): string {
  const d = new Date(now), two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
const daysBack = (now: number, back: number) => { const d = new Date(now); d.setHours(12, 0, 0, 0); return d.getTime() - back * DAY; };

export function answer(p: Progress, word: string, right: boolean, now: number): Progress {
  const card = review(p.cards.find((c) => c.id === word) ?? { id: word, box: 0, due: now }, right, now);
  const missed = p.missed.filter((m) => m !== word), today = dayKey(now);
  return { ...p, cards: [...p.cards.filter((c) => c.id !== word), card], missed: right ? missed : [word, ...missed], days: { ...p.days, [today]: (p.days[today] ?? 0) + 1 } };
}

/** Days in a row with at least one answer. Today still counts as open until it ends. */
export function streak(p: Progress, now: number): number {
  let back = p.days[dayKey(now)] ? 0 : 1, run = 0;
  while (p.days[dayKey(daysBack(now, back))]) { run++; back++; }
  return run;
}
export const week = (p: Progress, now: number) => [6, 5, 4, 3, 2, 1, 0].map((back) => { const at = daysBack(now, back); return { at, count: p.days[dayKey(at)] ?? 0 }; });

export const SETS = ["new", "today", "missed", "learned"] as const;
export type SetName = (typeof SETS)[number];
/** The four lists on the "My words" page: saved but never practised, due now, answered wrong, learned. */
export function sets(p: Progress, now: number): Record<SetName, string[]> {
  const seen = new Set(p.cards.map((c) => c.id));
  return { new: p.saved.filter((s) => !seen.has(s.word)).map((s) => s.word), today: dueCards(p.cards, now).map((c) => c.id), missed: p.missed, learned: p.cards.filter((c) => c.box > 0).map((c) => c.id) };
}
export const learned = (p: Progress, words: string[]) => { const known = new Set(p.cards.filter((c) => c.box > 0).map((c) => c.id)); return words.filter((w) => known.has(w)).length; };

/** Awards are worked out from what the learner has done, so they can never be out of step with it. */
export const BADGES = [["first", "star", 1], ["words", "book", 25], ["group", "cards", 1], ["answers", "target", 100], ["week", "flame", 7], ["learned", "trophy", 50], ["month", "rocket", 30], ["master", "crown", 500]] as const;
export type BadgeId = (typeof BADGES)[number][0];
export function badges(p: Progress, now: number) {
  const known = p.cards.filter((c) => c.box > 0).length, run = longest(p, now), answers = Object.values(p.days).reduce((a, b) => a + b, 0);
  const have: Record<BadgeId, number> = { first: answers, words: p.saved.length, group: p.groups.filter((g) => g.words.length).length, answers, week: run, learned: known, month: run, master: known };
  return BADGES.map(([id, art, need]) => ({ id, art, need, have: Math.min(need, have[id]), done: have[id] >= need }));
}
/** The longest run of days ever, so that a missed day does not take an award away. */
export function longest(p: Progress, now: number): number {
  let best = streak(p, now), run = 0, before = 0;
  for (const day of Object.keys(p.days).filter((d) => p.days[d] > 0).sort()) { const at = Date.parse(`${day}T12:00:00Z`); run = at - before === DAY ? run + 1 : 1; before = at; best = Math.max(best, run); }
  return best;
}
