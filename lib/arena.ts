// The rules of a battle, one and the same on the server and on both phones: everything on the screen follows from the time, from when the
// two came and from what they pressed. So nobody has to tell the phones "next word": both show it in the same moment.
/** One word with its four answers; which one is right only the server knows until the word is over. */
export type Ask = { word: string; options: { uz: string; ru: string }[] };
/** Which word, which answer, whether it was right, after how many milliseconds, and when (the server's clock). */
export type Pick = [word: number, option: number, right: 0 | 1, took: number, at: number];
export type Side = { joined: number; /** the one who called began the game */ start?: number; left?: number; no?: number; picks: Pick[] };
export type Phase = "waiting" | "refused" | "lobby" | "ready" | "ask" | "shown" | "over";
export type Who = 0 | 1;
export type State = { phase: Phase; /** the word, from 0 */ i: number; /** when this phase ends, 0 if nobody knows */ until: number; opens: number; /** who was first on each finished word */ firsts: (Who | null)[]; /** points: see POINT */ score: [number, number]; /** words found */ right: [number, number]; /** who went away before the end */ gone: Who | null; winner: Who | null };

export const MIN = 5, MAX = 100, COUNTS = [10, 20, 30, 50, 100] as const, LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
/** The number of these rules. A phone says by which it plays; one that still has the page of a former version is asked to take the new one (app/api/battle), or the two would see different games. */
export const RULES = 2;
/** A word that was found brings POINT to each of the two, and half as much again (FAST) to the quicker one. */
export const POINT = 10, FAST = 5;
/** Milliseconds. LIMIT: for one word. GRACE: how long the other one still has after the first right answer: enough to find it too, and a slow connection never decides who was first. SHOWN: the right answer is looked at. READY: 3, 2, 1. WAIT: then the game begins by itself. */
export const LIMIT = 10_000, GRACE = 4_000, SHOWN = 1_700, READY = 3_600, WAIT = 15_000;
/** Two who were brought together look at each other for so long before 3, 2, 1. */
export const FOUND = 2_500;
/** So many words in a row without an answer, and so long in all: that person has gone. Against somebody very quick five words pass in a few seconds, and a slower player is still there. */
const AWAY = 4, SILENT = 24_000;
/** Without a sign for so long, the connection of the other one is broken: the phone says so and waits. */
export const LOST = 9_000;

/** The signs that two players send each other: icons of public/icons.svg, each in its colour. */
export const SAYS = [["hand-waving", "#ffd166"], ["thumbs-up", "#8fd3ff"], ["fire", "#ff9f5a"], ["barbell", "#c9d8ff"], ["heart", "#ff8a9d"], ["lightning", "#ffe066"], ["moon", "#c3b2ff"], ["handshake", "#86e5bf"]] as const;
export const cleanCount = (n: unknown) => Math.min(MAX, Math.max(MIN, Math.round(Number(n)) || 30));
export const cleanLevel = (l: unknown): string => LEVELS.find((x) => x === l) ?? "mix";

/** When the first word opens: the one who called presses the button, or the game begins by itself. */
export const begins = (host: Side, guest: Side) => Math.min(host.start ? Math.max(host.start, guest.joined) : Infinity, guest.joined + WAIT) + READY;

export function state(count: number, host: Side, guest: Side | null, now: number): State {
  const s: State = { phase: "waiting", i: 0, until: 0, opens: 0, firsts: [], score: [0, 0], right: [0, 0], gone: null, winner: null };
  const end = (gone: Who | null): State => ({ ...s, phase: "over", until: 0, gone, winner: gone !== null ? (gone ? 0 : 1) : s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1 });
  const left = Math.min(host.left ?? Infinity, guest?.left ?? Infinity), leaver: Who = (host.left ?? Infinity) <= (guest?.left ?? Infinity) ? 0 : 1;
  if (guest?.no) return { ...s, phase: "refused" };
  if (!guest) return left <= now ? { ...s, phase: "refused", gone: 0 } : s;
  const from = begins(host, guest); if (left <= Math.min(now, from)) return end(leaver);
  if (now < from) return { ...s, phase: now < from - READY ? "lobby" : "ready", until: now < from - READY ? from - READY : from, opens: from };
  const by = [new Map(host.picks.map((p) => [p[0], p])), new Map(guest.picks.map((p) => [p[0], p]))], quiet = [0, 0], still = [0, 0];
  for (let i = 0, opens = from; i < count; i++) {
    const a = by[0].get(i), b = by[1].get(i), hit = [a, b].filter((p) => p?.[2]).map((p) => p![4]);
    const closes = Math.min(opens + LIMIT, a && b ? Math.max(a[4], b[4]) : hit.length ? hit[0] + GRACE : Infinity);
    if (left <= Math.min(now, closes)) return end(leaver);
    if (now < closes) return { ...s, i, opens, phase: "ask", until: closes };
    const first: Who | null = a?.[2] && b?.[2] ? (a[3] !== b[3] ? (a[3] < b[3] ? 0 : 1) : a[4] <= b[4] ? 0 : 1) : a?.[2] ? 0 : b?.[2] ? 1 : null;
    s.firsts.push(first); [a, b].forEach((p, k) => { if (!p?.[2]) return; s.right[k]++; s.score[k] += POINT + (first === k ? FAST : 0); });
    [a, b].forEach((p, k) => { quiet[k] = p ? 0 : quiet[k] + 1; still[k] = p ? 0 : still[k] + closes - opens; }); const away = quiet.map((n, k) => n >= AWAY && still[k] >= SILENT);
    if (now < closes + SHOWN) return { ...s, i, opens, phase: "shown", until: closes + SHOWN };
    if (away[0] || away[1]) return end(away[0] && away[1] ? null : away[0] ? 0 : 1);
    opens = closes + SHOWN;
  }
  return end(null);
}

/** What one word brought to one of the two. */
export const worth = (firsts: State["firsts"], who: Who, i: number, right: boolean) => (right ? POINT + (firsts[i] === who ? FAST : 0) : 0);

/** The answer of one player, or null when it comes too late, a second time or for another word. The phone says how long it took since the word
    stood on its own screen; the server believes it only as far as the way there and back can explain. */
export function press(count: number, sides: [Side, Side], who: Who, word: number, option: number, right: boolean, took: number, now: number): Pick | null {
  const s = state(count, sides[0], sides[1], now), since = now - s.opens;
  if (s.phase !== "ask" || s.i !== word || !Number.isInteger(option) || option < 0 || option > 3 || sides[who].picks.some((p) => p[0] === word)) return null;
  return [word, option, right ? 1 : 0, Math.round(Math.min(since, Math.max(since - 1_500, 150, Number(took) || since))), now];
}

/** Two pictures of one player, of which either may be out of date (see lib/duel.ts): together they hold everything that has happened. An answer
    that a phone may not see yet has -1 in place of the option; a known one is better. */
export function both<T extends Side>(a: T | null | undefined, b: T | null | undefined): T | null {
  if (!a || !b) return a ?? b ?? null;
  const picks = new Map(b.picks.map((p) => [p[0], p])); for (const p of a.picks) if (p[1] >= 0 || !picks.has(p[0])) picks.set(p[0], p);
  return { ...b, ...a, start: a.start ?? b.start, left: a.left ?? b.left, no: a.no ?? b.no, picks: [...picks.values()].sort((x, y) => x[0] - y[0]) };
}

/** A username, as in Instagram or Telegram: small Latin letters, digits, "_" and "."; null when it cannot be one. */
export const MIN_NAME = 4, MAX_USER = 20;
const TAKEN = /^(wonders|wonders[_.]?bot|admin|administrator|support|yordam|help|official|moderator|root|system|null|undefined)$/;
export const plain = (name: string) => name.trim().replace(/^@+/, "").toLowerCase();
export function username(name: unknown): string | null {
  const n = typeof name === "string" ? plain(name) : "";
  return n.length >= MIN_NAME && n.length <= MAX_USER && /^[a-z][a-z0-9_.]*[a-z0-9_]$/.test(n) && !/[_.]{2}/.test(n) && !TAKEN.test(n) ? n : null;
}
