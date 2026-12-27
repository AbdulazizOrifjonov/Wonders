import { known as share, type Sort } from "./crowd.ts";
import { DAY, dayKey, daysBack } from "./day.ts";
import { isLook, LEARNER, type Look } from "./looks.ts";
import { cleanPlan, cleanTest, type Plan, type Test } from "./plan.ts";
import { PLANS, type Premium } from "./plans.ts";
import { dueCards, review, type Card } from "./practice.ts";
import { cleanArena, played, start, type Arena, type FrameId, type How } from "./stars.ts";
export { dayKey };

export type Saved = { word: string; uz: string; ru: string };
export type Group = { name: string; words: Saved[] };
/** One battle that is over: with whom, the points of each of the two, and what it brought. */
export type Fight = { id: string; user: string; name: string; look: Look; photo: number; mine: number; theirs: number; won: boolean; at: number; how?: How; stars?: number; /** the size of vocabulary before and after */ from?: number; to?: number; /** words answered rightly, and all of them */ right?: number; count?: number };
/** `days` counts the answers given on each day, `recent` keeps the last searches, `goal` is answers a day. */
export type Progress = { saved: Saved[]; cards: Card[]; missed: string[]; groups: Group[]; days: Record<string, number>; recent: string[]; goal: number; premium: Premium | null; name: string; look: Look; /** the learner has chosen the figure; until then it is LEARNER */ picked: boolean; /** the last battles, and how many there were */ fights: Fight[]; games: number; won: number; /** stars, the estimate of vocabulary and the tasks of Word Battle */ arena: Arena; /** from the questions at the start */ plan: Plan | null; /** what the level test said last */ test: Test | null; /** usernames */ friends: string[] };
export const MAX_NAME = 32;
export const GOALS = [10, 20, 30, 50];
export const empty: Progress = { saved: [], cards: [], missed: [], groups: [], days: {}, recent: [], goal: 20, premium: null, name: "", look: LEARNER, picked: false, fights: [], games: 0, won: 0, arena: start, plan: null, test: null, friends: [] };

/** The words missed in a battle were kept in a group named "Battle" until the game got its own name. */
function renamed(groups: Group[]): Group[] {
  const own = "Word Battle", old = groups.filter((g) => /^(Battle|Баттл)$/.test(g.name)); if (!old.length) return groups;
  const all = [...groups.filter((g) => g.name === own), ...old].flatMap((g) => g.words); let put = false;
  return groups.flatMap((g) => (g.name !== own && !old.includes(g) ? [g] : put ? [] : ((put = true), [{ name: own, words: [...new Map(all.map((w) => [w.word, w])).values()] }])));
}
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
    groups: renamed(list(data?.groups).filter((g) => typeof g?.name === "string" && g.name).map((g) => ({ name: g.name, words: words(g.words) }))),
    days: Object.fromEntries(days.filter(([d, n]) => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(n))) as Record<string, number>,
    recent: list(data?.recent).filter((r) => typeof r === "string"),
    goal: Number.isInteger(data?.goal) && data.goal >= 5 && data.goal <= 100 ? data.goal : empty.goal,
    premium: PLANS.some((x) => x.id === data?.premium?.plan) && Number.isFinite(data.premium.until) ? { plan: data.premium.plan, until: data.premium.until } : null,
    name: typeof data?.name === "string" ? data.name.slice(0, MAX_NAME) : "",
    ...(isLook(data?.look) && (data.picked ?? data.look !== "person") === true ? { look: data.look, picked: true } : { look: empty.look, picked: false }), // the boy in the blue hoodie stood there for everybody who had not chosen, before that was written down
    fights: list(data?.fights).filter((f) => typeof f?.id === "string" && typeof f.user === "string" && Number.isFinite(f.mine) && Number.isFinite(f.theirs) && Number.isFinite(f.at)).map((f) => ({ id: f.id, user: f.user, name: String(f.name ?? ""), look: isLook(f.look) ? f.look : f.how === "bot" ? "personScarf" : empty.look, photo: Number(f.photo) || 0, mine: f.mine, theirs: f.theirs, won: !!f.won, at: f.at, ...(["friend", "random", "bot", "party"].includes(f.how) && { how: f.how }), ...Object.fromEntries((["stars", "from", "to", "right", "count"] as const).filter((k) => Number.isFinite(f[k])).map((k) => [k, f[k]])) })),
    games: Math.max(0, Number(data?.games) || 0), won: Math.max(0, Number(data?.won) || 0),
    arena: cleanArena(data?.arena), plan: cleanPlan(data?.plan), test: cleanTest(data?.test), friends: [...new Set(list(data?.friends).filter((f) => typeof f === "string" && /^[a-z][a-z0-9_.]{3,19}$/.test(f)))].slice(0, 100) as string[],
  };
}

/** What this device learned and what comes back with the username, put together: no word, card or group of either is lost. Points and stars are those of the side that has more. */
export function join(here: Progress, back: Progress): Progress {
  const [big, small] = standing(here).xp > standing(back).xp ? [here, back] : [back, here], both = <T>(x: T[], y: T[], id: (v: T) => unknown) => { const had = new Set(x.map(id)); return [...x, ...y.filter((v) => !had.has(id(v)))]; }, word = (w: Saved) => w.word, self = (v: string) => v;
  return { ...big, saved: both(big.saved, small.saved, word), cards: both(big.cards, small.cards, (c) => c.id), missed: both(big.missed, small.missed, self), friends: both(big.friends, small.friends, self), name: big.name || small.name, ...(!big.picked && small.picked && { look: small.look, picked: true }), plan: big.plan ?? small.plan, test: (here.test?.at ?? 0) > (back.test?.at ?? 0) ? here.test : back.test, premium: big.premium ?? small.premium,
    groups: both(big.groups, small.groups, (g) => g.name).map((g) => ({ ...g, words: both(g.words, small.groups.find((x) => x.name === g.name)?.words ?? [], word) })), days: Object.fromEntries([...new Set([...Object.keys(big.days), ...Object.keys(small.days)])].map((d) => [d, Math.max(big.days[d] ?? 0, small.days[d] ?? 0)])) };
}

const without = (words: Saved[], word: string) => words.filter((s) => s.word !== word);
const toggle = (words: Saved[], word: Saved) => (words.some((s) => s.word === word.word) ? without(words, word.word) : [word, ...words]);
export const toggleSaved = (p: Progress, word: Saved): Progress => ({ ...p, saved: toggle(p.saved, word) });

export const pickLook = (p: Progress, look: Look): Progress => ({ ...p, look, picked: true });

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

/** A battle that is over counts once, however often its page is opened; its words count as answers. `level`: how hard its words were. */
export function battled(p: Progress, fight: Fight, words: { word: string; right: boolean; /** milliseconds */ took?: number; /** a question of a group game, where guessing may be easier */ sort?: Sort }[], level = "mix"): Progress {
  if (p.fights.some((f) => f.id === fight.id)) return p;
  const next = words.reduce((q, w) => answer(q, w.word, w.right, fight.at), p);
  const right = words.filter((w) => w.right).length, times = words.flatMap((w) => (w.right && w.took && w.sort !== "truth" ? [w.took] : [])), pace = times.length ? times.reduce((a, b) => a + b, 0) / times.length : undefined, { arena, stars } = played(p.arena, { won: fight.won ? 1 : fight.mine === fight.theirs ? 0.5 : 0, right, count: words.length, level, how: fight.how ?? "friend", at: fight.at, pace, ...(fight.how === "party" && { found: share(words) }) });
  return { ...next, fights: [{ ...fight, stars, from: p.arena.words, to: arena.words, right, count: words.length }, ...p.fights].slice(0, 20), games: p.games + 1, won: p.won + Number(fight.won), arena };
}

/** Somebody becomes a friend, or is no longer one. The list stays on this phone. */
export const befriend = (p: Progress, user: string): Progress => ({ ...p, friends: p.friends.includes(user) ? p.friends.filter((f) => f !== user) : [user, ...p.friends].slice(0, 100) });

/** The level of a learner: answers, learned words and won battles bring points, and every level needs a hundred more than the one before. */
export const TITLES = 6;
export function standing(p: Progress): { level: number; xp: number; from: number; to: number; title: number } {
  const known = p.cards.filter((c) => c.box > 0).length, xp = Object.values(p.days).reduce((a, b) => a + b, 0) * 2 + known * 8 + p.games * 5 + p.won * 25;
  const level = Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2), at = (n: number) => 50 * n * (n - 1);
  return { level, xp, from: at(level), to: at(level + 1), title: titleOf(level) };
}
/** 0 to 5: a beginner, ..., a legend. */
export const titleOf = (level: number) => [3, 6, 10, 15, 22].filter((n) => level >= n).length;
/** What others see (lib/players.ts), worked out on the learner's own phone. */
export const cardOf = (p: Progress, now: number) => { const s = standing(p); return { name: p.name.trim(), look: p.look, level: s.level, xp: s.xp, streak: streak(p, now), learned: p.cards.filter((c) => c.box > 0).length, answers: Object.values(p.days).reduce((a, b) => a + b, 0), days: Object.values(p.days).filter((n) => n > 0).length, games: p.games, won: p.won, week: week(p, now).map((d) => d.count), words: p.arena.words, rated: p.arena.rated, frame: p.arena.frame as FrameId | "", badges: badges(p, now).filter((b) => b.done).map((b) => b.id as string) }; };
