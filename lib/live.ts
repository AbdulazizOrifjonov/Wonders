// How many people are in the app now, and on which days: counted by devices. A device is a random number that it has made itself (lib/presence.ts); nothing else is kept with it.
import { store, type Store } from "./store.ts";

/** An open page gives a sign once a minute; after so long without one it is closed. */
export const HERE = 100_000;
const DEVICES = "devices", DAYS = "days", DAY = 86_400_000, ZONE = 5 * 3_600_000 /* the day begins at midnight in Tashkent */;
export const dayOf = (at: number) => new Date(at + ZONE).toISOString().slice(0, 10);
export type Numbers = { now: number; online: number; today: number; week: number; all: number; users: number; days: { day: string; n: number }[]; lasting: boolean };
export function live(box: Store = store(), clock: () => number = Date.now) {
  return {
    /** A sign of life; `first`: the device's first one on this day. */
    async sign(device: unknown, first: unknown): Promise<boolean> {
      if (typeof device !== "string" || !/^[0-9a-f]{16}$/.test(device)) return false; const now = clock();
      await box.stamp(DEVICES, device, now); if (first === true) await box.bump(`${DAYS}:${dayOf(now)}`, 1, 40 * 86_400); return true;
    },
    /** The two numbers that change by the minute. */
    async now(): Promise<Pick<Numbers, "now" | "online" | "today">> { const now = clock(), midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE; const [online, today] = await Promise.all([box.since(DEVICES, now - HERE), box.since(DEVICES, midnight)]); return { now, online, today }; },
    async numbers(users: number): Promise<Numbers> {
      const now = clock(), midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE, days = Array.from({ length: 14 }, (_, i) => dayOf(now - (13 - i) * DAY));
      const [online, today, week, all, ...counts] = await Promise.all([box.since(DEVICES, now - HERE), box.since(DEVICES, midnight), box.since(DEVICES, now - 7 * DAY), box.since(DEVICES, 0), ...days.map(async (d) => (await box.get<number>(`${DAYS}:${d}`)) ?? 0)]);
      return { now, online, today, week, all, users, days: days.map((day, i) => ({ day, n: i === 13 ? Math.max(counts[i], today) : counts[i] })), lasting: box.lasting };
    },
  };
}
