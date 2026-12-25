import { createHash, timingSafeEqual } from "node:crypto";
import { username } from "./arena.ts";
import { BADGES, LOOKS, MAX_NAME, type Face, type Look } from "./progress.ts";
import { FIRST, isFrame, MOST as WORDS, type FrameId } from "./stars.ts";
import { store, type Store } from "./store.ts";

/** What others see of a learner. The numbers come from the learner's own phone, where everything they do is kept. */
export type Card = { name: string; look: Face; level: number; xp: number; streak: number; learned: number; answers: number; days: number; games: number; won: number; week: number[]; badges: string[]; /** the estimate of vocabulary from Word Battles, and from how many of them */ words: number; rated: number; /** around the picture */ frame: FrameId | "" };
export type Person = { user: string; card: Card; /** the number of the picture, 0 without one */ photo: number; seen: number };
/** `key` is made on the learner's phone and never shown to anybody: whoever has it is the owner of the name. Only its trace is kept here. */
type Kept = Person & { trace: string; since: number };
/** One line of the ranking. */
export type Place = Pick<Person, "user" | "photo"> & { name: string; look: Face; words: number; rated: number; frame: FrameId | ""; at: number };
export type Ranking = { top: Place[]; /** from 1; 0 for somebody who is not in it */ place: number; all: number };
export type Call = { id: string; from: Person; count: number; level: string; at: number };

const DAY = 86_400, KEEP = 400 * DAY, CALL = 180_000, FRESH = 45_000, BOARD = "board", RANKED = 1_000;
/** Without a sign for so long, somebody is no longer in the app. */
export const HERE = 90_000;
const trace = (key: string) => createHash("sha256").update(key).digest("hex");
const same = (key: string, kept: string) => { const a = Buffer.from(trace(key)), b = Buffer.from(kept); return a.length === b.length && timingSafeEqual(a, b); };
export const goodKey = (key: unknown): key is string => typeof key === "string" && /^[0-9a-f]{32}$/.test(key);

export function cleanCard(x: any): Card {
  const n = (v: unknown, most = 1e7) => Math.min(most, Math.max(0, Math.floor(Number(v)) || 0)), games = n(x?.games);
  return { name: String(x?.name ?? "").replace(/[\p{C}<>]/gu, "").trim().slice(0, MAX_NAME), look: LOOKS.find((l) => l === x?.look) ?? "person", level: Math.max(1, n(x?.level, 999)), xp: n(x?.xp), words: n(x?.words, WORDS) || FIRST, rated: n(x?.rated), frame: isFrame(x?.frame) ? x.frame : "", streak: n(x?.streak, 9999), learned: n(x?.learned), answers: n(x?.answers), days: n(x?.days, 9999), games, won: Math.min(games, n(x?.won)),
    week: Array.from({ length: 7 }, (_, i) => n(x?.week?.[i], 9999)), badges: BADGES.map(([id]) => id as string).filter((id) => Array.isArray(x?.badges) && x.badges.includes(id)) };
}
/** Only what everybody may see. */
export const open = (k: Kept): Person => ({ user: k.user, card: k.card, photo: k.photo, seen: k.seen });

const MOST = 90_000; // letters of a picture: 320 by 320 points are about 30,000
/** A small JPEG that the phone has made of the chosen picture; anything else is refused. */
export function cleanPhoto(data: unknown): Buffer | null {
  if (typeof data !== "string" || data.length > MOST) return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(data), b = m && Buffer.from(m[1], "base64");
  return b && b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : null;
}

/** Whoever plays asks once a second, so the trace of a key is remembered for a minute instead of being read each time. */
const lately = new WeakMap<Store, Map<string, { trace: string; until: number; beat: number }>>(), rang = new Set<string>();
export function players(box: Store = store(), clock: () => number = Date.now) {
  const near = lately.get(box) ?? lately.set(box, new Map()).get(box)!;
  const at = (user: string) => `person:${user}`, inbox = (user: string) => `calls:${user}`, picture = (user: string) => `photo:${user}`;
  const read = (user: string) => box.get<Kept>(at(user)), write = (k: Kept) => box.set(at(k.user), k, KEEP);
  /** The owner of a name, or null. */
  const own = async (user: unknown, key: unknown): Promise<Kept | null> => { const name = username(user); if (!name || !goodKey(key)) return null; const k = await read(name); if (!k || !same(key, k.trace)) return null; if (near.size > 5_000) near.clear(); near.set(name, { trace: k.trace, until: clock() + 60_000, beat: k.seen }); return k; };
  /** The name alone, for the many small questions of a battle. */
  const who = async (user: unknown, key: unknown): Promise<string | null> => { const name = username(user), k = name && near.get(name); return k && k.until > clock() && goodKey(key) && same(key, k.trace) ? name : ((await own(user, key))?.user ?? null); };
  /** Puts somebody at their place in the ranking. Two who arrive in the same moment may push one another out; the next battle of either brings them back. */
  const rank = async (k: Person, gone?: string | null) => {
    const all = (await box.get<Place[]>(BOARD)) ?? [], old = all.find((r) => r.user === k.user), { name, look, words, rated, frame } = k.card, row: Place = { user: k.user, photo: k.photo, name, look, words, rated, frame, at: old?.words === words ? old.at : clock() };
    if (!gone && (rated ? old && JSON.stringify(old) === JSON.stringify(row) : !old)) return;
    await box.set(BOARD, [...all.filter((r) => r.user !== k.user && r.user !== gone), ...(rated ? [row] : [])].sort((a, b) => b.words - a.words || a.at - b.at).slice(0, RANKED), KEEP);
  };
  return {
    own, who,
    /** Takes a name, or brings the owner's card and picture up to date. A former name of the same owner becomes free. */
    async claim(ask: { user: unknown; key: unknown; card: unknown; photo?: unknown; before?: unknown }): Promise<Person | "name" | "taken"> {
      const user = username(ask.user), key = ask.key; if (!user || !goodKey(key)) return "name";
      const old = await read(user); if (old && !same(key, old.trace)) return "taken";
      const now = clock(), photo = ask.photo === undefined ? undefined : cleanPhoto(ask.photo), next: Kept = { user, card: cleanCard(ask.card), photo: photo ? now : ask.photo === null ? 0 : (old?.photo ?? 0), seen: now, trace: trace(key), since: old?.since ?? now };
      if (photo) await box.set(picture(user), photo.toString("base64"), KEEP); else if (ask.photo === null) await box.drop(picture(user));
      await write(next); near.delete(user); if (!old) { const check = await read(user); if (check && !same(key, check.trace)) return "taken"; } // two people took it in the same moment
      const before = username(ask.before); if (before && before !== user && (await own(before, key))) { await box.drop(at(before)); await box.drop(picture(before)); near.delete(before); await rank(open(next), before); } else await rank(open(next));
      return open(next);
    },
    find: async (user: unknown): Promise<Person | null> => { const name = username(user), k = name && (await read(name)); return k ? open(k) : null; },
    /** The best, and the place of one learner among all who have played. */
    async ranking(user: unknown): Promise<Ranking> { const all = (await box.get<Place[]>(BOARD)) ?? [], name = username(user); return { top: all.slice(0, 100), place: all.findIndex((r) => r.user === name) + 1, all: all.length }; },
    photo: async (user: unknown): Promise<Buffer | null> => { const name = username(user), data = name && (await box.get<string>(picture(name))); return data ? Buffer.from(data, "base64") : null; },
    /** "I am here": who calls me? */
    async here(user: unknown, key: unknown): Promise<Call[] | null> {
      const name = await who(user, key), now = clock(); if (!name) return null; const k = near.get(name);
      if (!k || now - k.beat > FRESH) { const me = await own(user, key); if (!me) return null; if (now - me.seen > FRESH) { await write({ ...me, seen: now }); near.get(name)!.beat = now; } }
      const all = ((await box.get<Call[]>(inbox(name))) ?? []).filter((c) => now - c.at < CALL);
      for (const c of all) if (!rang.has(c.id)) { if (rang.size > 5_000) rang.clear(); rang.add(c.id); await box.set(`rang:${c.id}`, now, CALL * 5 / 1000); } // the one who calls is told that it rings
      return all;
    },
    /** Whether a call has reached the phone of the friend. */
    rang: async (id: string) => !!(await box.get(`rang:${id}`)),
    async call(to: string, call: Call) { const old = ((await box.get<Call[]>(inbox(to))) ?? []).filter((c) => clock() - c.at < CALL && c.from.user !== call.from.user); await box.set(inbox(to), [call, ...old].slice(0, 5), CALL / 1000); },
    async quiet(to: string, id: string) { const old = await box.get<Call[]>(inbox(to)); if (old?.some((c) => c.id === id)) await box.set(inbox(to), old.filter((c) => c.id !== id), CALL / 1000); },
  };
}
