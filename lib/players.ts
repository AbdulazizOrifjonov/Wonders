import { createHash, timingSafeEqual } from "node:crypto";
import { username } from "./arena.ts";
import { boss, fair } from "./boss.ts";
import { letters } from "./letters.ts";
import { isLook, LEARNER, type Look } from "./looks.ts";
import { BOSS } from "./owner.ts";
import { BADGES, MAX_NAME } from "./progress.ts";
import { FIRST, isFrame, MOST as WORDS, type FrameId } from "./stars.ts";
import { brief, store, type Store } from "./store.ts";

/** What others see of a learner. The numbers come from the learner's own phone, where everything they do is kept. */
export type Card = { name: string; look: Look; level: number; xp: number; streak: number; learned: number; answers: number; days: number; games: number; won: number; week: number[]; badges: string[]; /** the estimate of vocabulary from Word Battles, and from how many of them */ words: number; rated: number; /** around the picture */ frame: FrameId | "" };
export type Person = { user: string; card: Card; /** the number of the picture, 0 without one */ photo: number; seen: number };
/** `key` is made on the learner's phone out of the username and the password, and never shown to anybody: whoever has it is the owner of the name. Only its trace is kept here. */
type Kept = Person & { trace: string; since: number; /** the experience in the copy of the progress that is kept for the owner */ kept?: number; /** given freely; only the owner of the site sees it */ mail?: string; /** the username the password was chosen with, after the owner of the site has given another one: the key was made with it (lib/useMe.ts) */ born?: string };
/** What stays behind where the owner of the site took a username away: the phone that comes with this trace is told so, or goes on under the name `to`. Without a trace it is meant for any phone. */
type Mark = { trace: string; to?: string; at: number };
/** One line of the list of all users, for the admin panel. */
export type Row = { name: string; look: Look; photo: number; level: number; seen: number; since: number; mail?: string; /** experience, games, learned words and answers; a line written before they were kept has none */ xp?: number; games?: number; learned?: number; answers?: number };
/** One line of the ranking. */
export type Place = Pick<Person, "user" | "photo"> & { name: string; look: Look; words: number; rated: number; frame: FrameId | ""; at: number };
export type Ranking = { top: Place[]; /** from 1; 0 for somebody who is not in it */ place: number; all: number };
export type Call = { id: string; from: Person; count: number; level: string; at: number };

const DAY = 86_400, KEEP = 400 * DAY, CALL = 180_000, FRESH = 120_000, RANKED = 1_000, COPY = 1_000_000 /* letters of a copy */;
/** Raised when all usernames have to go: names of a former era are not seen by anybody (on 2026-12-25 they began anew, with passwords). The phones ask with the same number (lib/useMe.ts). */
export const ERA = 2;
const BOARD = `board${ERA}`, USERS = `users${ERA}`;
/** Up to so many users the list is compared with the accounts each time it is read. */
const SURE = 300;
/** Without a sign for so long, somebody is no longer in the app. */
export const HERE = 270_000;
const trace = (key: string) => createHash("sha256").update(key).digest("hex");
const same = (key: string, kept: string) => { const a = Buffer.from(trace(key)), b = Buffer.from(kept); return a.length === b.length && timingSafeEqual(a, b); };
export const goodKey = (key: unknown): key is string => typeof key === "string" && /^[0-9a-f]{32}$/.test(key);

export function cleanCard(x: any): Card {
  const n = (v: unknown, most = 1e7) => Math.min(most, Math.max(0, Math.floor(Number(v)) || 0)), games = n(x?.games);
  return { name: String(x?.name ?? "").replace(/[\p{C}<>]/gu, "").trim().slice(0, MAX_NAME), look: isLook(x?.look) ? x.look : LEARNER, level: Math.max(1, n(x?.level, 999)), xp: n(x?.xp), words: n(x?.words, WORDS) || FIRST, rated: n(x?.rated), frame: isFrame(x?.frame) ? x.frame : "", streak: n(x?.streak, 9999), learned: n(x?.learned), answers: n(x?.answers), days: n(x?.days, 9999), games, won: Math.min(games, n(x?.won)),
    week: Array.from({ length: 7 }, (_, i) => n(x?.week?.[i], 9999)), badges: BADGES.map(([id]) => id as string).filter((id) => Array.isArray(x?.badges) && x.badges.includes(id)) };
}
export const cleanMail = (x: unknown): string => { const s = String(x ?? "").trim().toLowerCase(); return s.length <= 80 && /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(s) ? s : ""; };
/** Only what everybody may see. */
export const open = (k: Kept): Person => ({ user: k.user, card: k.card, photo: k.photo, seen: k.seen });

const MOST = 90_000; // letters of a picture: 320 by 320 points are about 30,000
/** A small JPEG that the phone has made of the chosen picture; anything else is refused. */
export function cleanPhoto(data: unknown): Buffer | null {
  if (typeof data !== "string" || data.length > MOST) return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(data), b = m && Buffer.from(m[1], "base64");
  return b && b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : null;
}

/** Whoever plays asks once a second, so the trace of a key is remembered for three minutes instead of being read each time: longer than FRESH, so a page that only stands open asks the database once in two minutes. */
const lately = new WeakMap<Store, Map<string, { trace: string; until: number; beat: number }>>(), rang = new Set<string>();
export function players(given?: Store, clock: () => number = Date.now) {
  const box = given ?? store(), quick = given ?? brief();
  const near = lately.get(box) ?? lately.set(box, new Map()).get(box)!;
  const at = (user: string) => `person${ERA}:${user}`, inbox = (user: string) => `calls${ERA}:${user}`, picture = (user: string) => `photo${ERA}:${user}`, copy = (user: string) => `copy${ERA}:${user}`, left = (user: string) => `gone${ERA}:${user}`;
  const read = (user: string) => box.get<Kept>(at(user)), rowOf = (k: Kept): Row => ({ name: k.card.name, look: k.card.look, photo: k.photo, level: k.card.level, seen: k.seen, since: k.since, xp: k.card.xp, games: k.card.games, learned: k.card.learned, answers: k.card.answers, ...(k.mail && { mail: k.mail }) });
  const write = async (k: Kept, soon = false) => { await box.set(at(k.user), k, KEEP); await box.put(USERS, k.user, rowOf(k), soon); };
  const marks = async (user: string) => (await box.get<Mark[]>(left(user))) ?? [], mark = async (user: string, m: Omit<Mark, "at">) => box.set(left(user), [{ ...m, at: clock() }, ...(await marks(user)).filter((x) => x.trace !== m.trace)].slice(0, 5), KEEP), unmark = async (user: string, m: Mark) => box.set(left(user), (await marks(user)).filter((x) => x.trace !== m.trace), KEEP);
  /** Everything under a username goes, and the name is free. */
  const clear = async (user: string) => { for (const key of [at(user), picture(user), copy(user)]) await box.drop(key); await quick.drop(inbox(user)); await box.put(USERS, user, null, true); near.delete(user); };
  /** The owner of a name, or null. */
  const own = async (user: unknown, sent: unknown): Promise<Kept | null> => { const name = username(user); if (!name || !goodKey(sent)) return null; let key: string = sent, guard = false; if (name === BOSS) { const b = await boss(box, sent, clock); if (typeof b === "object") key = b.key; else if (b !== "none") return null; else guard = true; } const k = await read(name), right = !!k && same(key, k.trace); if (!k || (guard && !(await fair(box, sent, right, clock))) || !right) return null; if (near.size > 5_000) near.clear(); near.set(name, { trace: k.trace, until: clock() + 180_000, beat: k.seen }); return k; };
  /** The name alone, for the many small questions of a battle. */
  const who = async (user: unknown, key: unknown): Promise<string | null> => { const name = username(user), k = name && name !== BOSS && near.get(name); return k && k.until > clock() && goodKey(key) && same(key, k.trace) ? name : ((await own(user, key))?.user ?? null); };
  /** Puts somebody at their place in the ranking. Two who arrive in the same moment may push one another out; the next battle of either brings them back. */
  const rank = async (k: Person, gone?: string | null) => {
    const all = (await box.get<Place[]>(BOARD)) ?? [], old = all.find((r) => r.user === k.user), { name, look, words, rated, frame } = k.card, row: Place = { user: k.user, photo: k.photo, name, look, words, rated, frame, at: old?.words === words ? old.at : clock() };
    if (!gone && (rated ? old && JSON.stringify(old) === JSON.stringify(row) : !old)) return;
    await box.set(BOARD, [...all.filter((r) => r.user !== k.user && r.user !== gone), ...(rated ? [row] : [])].sort((a, b) => b.words - a.words || a.at - b.at).slice(0, RANKED), KEEP);
  };
  return {
    own, who,
    /** What a pass of the admin panel hangs on (lib/boss.ts): it goes with the password of the owner's account. */
    trace: async (user: string): Promise<string | null> => (await read(user))?.trace ?? null,
    /** Takes a name, brings the owner's card, picture and copy up to date, or lets the owner in on another device (`login`): then the copy of everything learned comes back.
        `last` is the key before a new password or name. A former name of the same owner becomes free, unless the owner only goes over to another name that is theirs too. */
    async claim(ask: { user: unknown; key: unknown; card: unknown; photo?: unknown; before?: unknown; last?: unknown; login?: unknown; copy?: unknown; mail?: unknown }): Promise<(Person & { copy?: string; mail?: string }) | "name" | "taken" | "many" | "gone" | `born:${string}`> {
      const asked = username(ask.user), sentKey = ask.key; let user = asked; if (!asked || !user || !goodKey(sentKey)) return "name"; let key: string = sentKey;
      const b = user === BOSS ? await boss(box, key, clock) : "none"; if (b === "many") return b; if (b === "no") return "taken"; if (typeof b === "object") key = b.key;
      let was = await read(user); const last = goodKey(ask.last) ? ask.last : key, knows = (trace: string) => same(key, trace) || same(last, trace); let his = !!was && knows(was.trace);
      for (let i = 0; !his && user !== BOSS && i < 5; i++) { // the owner of the site took this name away, or gave another one
        const m: Mark | undefined = (await marks(user)).find((x) => !x.trace || knows(x.trace)); if (!m) break;
        if (m.to && username(ask.before) !== m.to) { user = m.to; was = await read(user); his = !!was && knows(was.trace); continue; }
        if (!m.to && ask.login !== true) return "gone"; user = asked; was = await read(user); if (!was) await unmark(user, m); break; // whoever writes the name and the password again begins anew
      }
      if (user !== asked && !his) return "taken"; if (was && user === BOSS && b === "none" && !(await fair(box, key + last, his, clock))) return his ? "many" : "taken"; if (was && !his && b === "none") return ask.login === true && was.born ? `born:${was.born}` : "taken"; const old = his ? was : null; // the owner of the site gets the name back from whoever had it, but nothing of theirs
      if (was && !his) { await box.drop(picture(user)); await box.drop(copy(user)); }
      const now = clock(), before = username(ask.before), former = before && before !== user && !old ? await own(before, last) : null, card = cleanCard(ask.card), back = old && ask.login === true ? await box.get<string>(copy(user)) : null; // the device puts it together with its own and sends the whole again
      const sent = back ? undefined : ask.photo, photo = sent === undefined ? undefined : cleanPhoto(sent), keep = !back && typeof ask.copy === "string" && ask.copy.length <= COPY && card.xp >= (old?.kept ?? 0) * 0.8 ? ask.copy : undefined; // a forgotten word takes some points away; a device with far less does not cover the copy
      const next: Kept = { user, card: back ? old!.card : card, photo: photo ? now : sent === null ? 0 : (old?.photo ?? 0), seen: now, trace: trace(key), since: old?.since ?? former?.since ?? now, kept: ask.copy === null ? 0 : keep !== undefined ? card.xp : old?.kept, mail: (ask.mail === undefined || (back && !ask.mail) ? old?.mail : cleanMail(ask.mail)) || undefined, ...(old?.born && same(key, old.trace) && { born: old.born }) };
      if (photo) await box.set(picture(user), photo.toString("base64"), KEEP); else if (sent === null) await box.drop(picture(user));
      if (keep !== undefined) await box.set(copy(user), keep, KEEP); else if (ask.copy === null) await box.drop(copy(user));
      await write(next, !old || old.card.name !== next.card.name || old.photo !== next.photo || old.mail !== next.mail); near.delete(user); if (!old) { const check = await read(user); if (check && !same(key, check.trace)) return "taken"; } // two people took it in the same moment
      if (former) { await clear(former.user); await letters(box, clock).moved(former.user, user); await rank(open(next), former.user); } else await rank(open(next));
      return { ...open(next), ...(back && { copy: back, mail: next.mail }) };
    },
    /** Everybody who has a username, those who were here last first. Without a database a line of the list may get lost, or come back after its account is gone, so the accounts themselves are asked, and those in the ranking are looked for too. */
    async users(): Promise<(Row & { user: string })[]> {
      const list = new Map(Object.entries(await box.all<Row | null>(USERS)).flatMap(([user, r]) => (r ? [[user, r] as const] : []))), out = (all: Map<string, Row>) => [...all].map(([user, r]) => ({ user, ...r })).sort((a, b) => b.seen - a.seen); if (list.size > SURE) return out(list);
      const names = [...new Set([...list.keys(), ...((await box.get<Place[]>(BOARD)) ?? []).map((r) => r.user)])].slice(0, 2 * SURE), real = await box.many<Kept>(names.map(at)), lost = names.filter((_, i) => !real[i]), gone = await box.many<Mark[]>(lost.map(left)), all = new Map<string, Row>();
      for (const [i, user] of names.entries()) { const k = real[i], row = list.get(user); if (k) { all.set(user, rowOf(k)); if (!row) await box.put(USERS, user, rowOf(k), true); } else if (row) { if ((gone[lost.indexOf(user)] ?? []).some((m) => m.at >= row.seen)) await box.put(USERS, user, null, true); else all.set(user, row); } } // an account that the memory has forgotten comes back with its phone
      return out(all);
    },
    /** The owner of the site takes a username away, with everything under it. Null when it is done. */
    async remove(given: unknown): Promise<"own" | "nobody" | null> {
      const user = username(given); if (!user) return "nobody"; if (user === BOSS) return "own"; const k = await read(user); if (!k && !(await box.all<Row | null>(USERS))[user]) return "nobody";
      await mark(user, { trace: k?.trace ?? "" }); await clear(user); await letters(box, clock).moved(user); const all = (await box.get<Place[]>(BOARD)) ?? []; if (all.some((r) => r.user === user)) await box.set(BOARD, all.filter((r) => r.user !== user), KEEP); return null;
    },
    /** The owner of the site gives somebody another username. The password, the results and the picture stay; the phone follows by itself, because it finds the mark under the former name. */
    async rename(given: unknown, wish: unknown): Promise<"own" | "nobody" | "name" | "taken" | { user: string }> {
      const user = username(given), to = username(wish); if (!user) return "nobody"; if (!to) return "name"; if (user === BOSS) return "own"; if (to === BOSS) return "taken"; const k = await read(user); if (!k) return "nobody"; if (to === user) return { user }; if (await read(to)) return "taken";
      const next: Kept = { ...k, user: to, born: k.born ?? user }; for (const place of [picture, copy]) { const x = await box.get<string>(place(user)); if (x) await box.set(place(to), x, KEEP); else await box.drop(place(to)); }
      await write(next, true); near.delete(to); const check = await read(to); if (check && check.trace !== k.trace) return "taken"; await mark(user, { trace: k.trace, to }); await clear(user); await letters(box, clock).moved(user, to); await rank(open(next), user); return { user: to };
    },
    find: async (user: unknown): Promise<Person | null> => { const name = username(user), k = name && (await read(name)); return k ? open(k) : null; },
    /** The best, and the place of one learner among all who have played. */
    async ranking(user: unknown): Promise<Ranking> { const all = (await box.get<Place[]>(BOARD)) ?? [], name = username(user); return { top: all.slice(0, 100), place: all.findIndex((r) => r.user === name) + 1, all: all.length }; },
    photo: async (user: unknown): Promise<Buffer | null> => { const name = username(user), data = name && (await box.get<string>(picture(name))); return data ? Buffer.from(data, "base64") : null; },
    /** "I am here": who calls me? */
    async here(user: unknown, key: unknown): Promise<Call[] | null> {
      const name = await who(user, key), now = clock(); if (!name) return null; const k = near.get(name);
      if (!k || now - k.beat > FRESH) { const me = await own(user, key); if (!me) return null; if (now - me.seen > FRESH) { await write({ ...me, seen: now }); near.get(name)!.beat = now; } }
      const all = ((await quick.get<Call[]>(inbox(name))) ?? []).filter((c) => now - c.at < CALL);
      for (const c of all) if (!rang.has(c.id)) { if (rang.size > 5_000) rang.clear(); rang.add(c.id); await quick.set(`rang:${c.id}`, now, CALL * 5 / 1000); } // the one who calls is told that it rings
      return all;
    },
    /** Whether a call has reached the phone of the friend. */
    rang: async (id: string) => !!(await quick.get(`rang:${id}`)),
    async call(to: string, call: Call) { const old = ((await quick.get<Call[]>(inbox(to))) ?? []).filter((c) => clock() - c.at < CALL && c.from.user !== call.from.user); await quick.set(inbox(to), [call, ...old].slice(0, 5), CALL / 1000); },
    async quiet(to: string, id: string) { const old = await quick.get<Call[]>(inbox(to)); if (old?.some((c) => c.id === id)) await quick.set(inbox(to), old.filter((c) => c.id !== id), CALL / 1000); },
  };
}
