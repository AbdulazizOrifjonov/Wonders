// How many people are in the app now, and on which days: counted by devices. A device is a random number that it has made itself (lib/presence.ts); nothing else is kept with it.
import { store, type Store } from "./store.ts";

/** An open page gives a sign once a minute; after so long without one it is closed. */
export const HERE = 100_000;
const DEVICES = "devices", DAYS = "days", FRESH = "fresh", GAMES = "games", ALL = "all", DAY = 86_400_000, MONTH = 40 * 86_400, EVER = 3_650 * 86_400, ZONE = 5 * 3_600_000 /* the day begins at midnight in Tashkent */;
export const dayOf = (at: number) => new Date(at + ZONE).toISOString().slice(0, 10);
export type Numbers = { now: number; online: number; today: number; week: number; month: number; /** every device that has ever opened Wonders */ all: number; /** devices that came today for the first time */ fresh: number; users: number; /** usernames that were taken today */ joined: number; /** games of Word Battle, today and in all */ games: number; gamesAll: number; days: { day: string; n: number }[]; lasting: boolean };
export function live(box: Store = store(), clock: () => number = Date.now) {
  return {
    /** A sign of life; `first`: the device's first one on this day; `fresh`: its first one ever. */
    async sign(device: unknown, first: unknown, fresh?: unknown): Promise<boolean> {
      if (typeof device !== "string" || !/^[0-9a-f]{16}$/.test(device)) return false; const now = clock();
      await box.stamp(DEVICES, device, now); if (first === true) await box.bump(`${DAYS}:${dayOf(now)}`, 1, MONTH);
      if (fresh === true) { const n = await box.bump(`${FRESH}:${ALL}`, 1, EVER); if (n === 1) await box.bump(`${FRESH}:${ALL}`, Math.max(0, (await box.since(DEVICES, 0)) - 1), EVER); /* those who came before this was counted */ await box.bump(`${FRESH}:${dayOf(now)}`, 1, MONTH); } return true;
    },
    /** A game of Word Battle has begun. */
    async game(): Promise<void> { await box.bump(`${GAMES}:${dayOf(clock())}`, 1, MONTH); await box.bump(`${GAMES}:${ALL}`, 1, EVER); },
    /** The two numbers that change by the minute. */
    async now(): Promise<Pick<Numbers, "now" | "online" | "today">> { const now = clock(), midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE; const [online, today] = await Promise.all([box.since(DEVICES, now - HERE), box.since(DEVICES, midnight)]); return { now, online, today }; },
    async numbers(users: { since: number }[]): Promise<Numbers> {
      const now = clock(), midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE, days = Array.from({ length: 14 }, (_, i) => dayOf(now - (13 - i) * DAY));
      const count = async (key: string) => (await box.get<number>(key)) ?? 0, today0 = dayOf(now);
      const [online, today, week, month, known, ever, fresh, games, gamesAll, ...counts] = await Promise.all([...[now - HERE, midnight, now - 7 * DAY, now - 30 * DAY, 0].map((at) => box.since(DEVICES, at)), ...[`${FRESH}:${ALL}`, `${FRESH}:${today0}`, `${GAMES}:${today0}`, `${GAMES}:${ALL}`, ...days.map((d) => `${DAYS}:${d}`)].map(count)]);
      return { now, online, today, week, month, all: Math.max(known, ever), fresh, users: users.length, joined: users.filter((u) => u.since >= midnight).length, games, gamesAll, days: days.map((day, i) => ({ day, n: i === 13 ? Math.max(counts[i], today) : counts[i] })), lasting: box.lasting };
    },
  };
}
