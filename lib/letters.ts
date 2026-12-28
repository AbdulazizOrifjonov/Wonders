// Messages that the owner of the site writes to some learners, or to everybody who has a username. What is meant for all visitors is news (lib/news.ts).
import { randomBytes } from "node:crypto";
import { username } from "./arena.ts";
import { picture, written, type News, type Wrong } from "./news.ts";
import { store, type Store } from "./store.ts";

/** What a learner gets: it does not say who else has got it. */
export type Letter = News & { /** written to this learner, not to all visitors */ mine: true };
type Kept = News & { /** usernames; null: everybody who had one then */ to: string[] | null };
/** What the owner sees: to whom it went, how many they are and how many have opened it. */
export type Sent = Kept & { of: number; read: number };
export const MOST = 100; /** so many can be picked one by one */ export const PICKED = 1_000;
const LONG = 400 * 86_400, KEY = "letters", READ = "letters-read";
type Who = { user: string; since: number };
export function letters(box: Store = store(), clock: () => number = Date.now) {
  const all = async () => (await box.get<Kept[]>(KEY)) ?? [], save = (x: Kept[]) => box.set(KEY, x, LONG);
  /** A name that has become free may go to somebody else, who must not read what was written before. */
  const meant = (l: Kept, w: Who) => l.at >= w.since && (!l.to || l.to.includes(w.user));
  return {
    async add(ask: { title?: unknown; text?: unknown; link?: unknown; photo?: unknown; to?: unknown }, users: Who[]): Promise<Kept | Wrong | "to"> {
      const there = new Set(users.map((u) => u.user)), to = ask.to === "all" ? null : Array.isArray(ask.to) ? [...new Set(ask.to.slice(0, PICKED).map(username))].filter((u): u is string => !!u && there.has(u)) : []; if (to ? !to.length : !there.size) return "to";
      const w = written(ask); if (typeof w === "string") return w; const id = BigInt(`0x${randomBytes(8).toString("hex")}`).toString(36).padStart(12, "0").slice(-12); // its picture lies open under this number, so nobody may guess it
      const one: Kept = { id, at: clock(), title: w.title, text: w.text, link: w.link, photo: !!w.photo, to }, old = await all(); if (w.photo) await box.set(picture(id), w.photo, LONG);
      await save([one, ...old].slice(0, MOST)); for (const x of old.slice(MOST - 1)) if (x.photo) await box.drop(picture(x.id)); return one;
    },
    async drop(id: unknown) { const old = await all(), one = old.find((x) => x.id === id); if (!one) return false; await save(old.filter((x) => x !== one)); if (one.photo) await box.drop(picture(one.id)); return true; },
    /** What one learner has got, the newest first. `read`: the moment of the newest one that they have opened. */
    async of(who: Who, read?: unknown): Promise<Letter[]> {
      const mine = (await all()).filter((l) => meant(l, who)), at = Number(read); if (at && mine.some((l) => l.at === at)) await box.put(READ, who.user, at, true);
      return mine.map(({ to: _, ...l }) => ({ ...l, mine: true }));
    },
    async sent(users: Who[]): Promise<Sent[]> { const mine = await all(); if (!mine.length) return []; const read = await box.all<number>(READ); return mine.map((l) => { const got = users.filter((u) => meant(l, u)); return { ...l, of: got.length, read: got.filter((u) => (read[u.user] ?? 0) >= l.at).length }; }); },
    /** Somebody has another username now, or none any more. */
    async moved(user: string, to?: string) {
      const old = await all(); if (old.some((l) => l.to?.includes(user))) await save(old.flatMap((l) => { if (!l.to?.includes(user)) return [l]; const rest = l.to.flatMap((u) => (u !== user ? [u] : to ? [to] : [])); return rest.length ? [{ ...l, to: rest }] : []; }));
      const read = (await box.all<number>(READ))[user]; if (read) { await box.put(READ, user, null, true); if (to) await box.put(READ, to, read, true); }
    },
  };
}
