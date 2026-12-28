// How many people are in the app now, and on which days: counted by devices. A device is a random number that it has made itself (lib/presence.ts); beside it stands only how Wonders is open there: as an app or in a browser, on what kind of device and in which language.
import { TITLES, titleOf } from "./progress.ts";
import { store, type Store } from "./store.ts";

/** An open page gives a sign once a minute; after so long without one it is closed. */
export const HERE = 100_000;
const DEVICES = "devices", DAYS = "days", FRESH = "fresh", GAMES = "games", HOW = "how", ALL = "all", DAY = 86_400_000, MONTH = 40 * 86_400, EVER = 3_650 * 86_400, ZONE = 5 * 3_600_000 /* the day begins at midnight in Tashkent */;
export const dayOf = (at: number) => new Date(at + ZONE).toISOString().slice(0, 10);
export type Numbers = { now: number; online: number; today: number; week: number; month: number; /** every device that has ever opened Wonders */ all: number; /** devices that came today for the first time */ fresh: number; users: number; /** usernames that were taken today */ joined: number; /** games of Word Battle, today and in all */ games: number; gamesAll: number; /** the oldest first, today last */ days: Day[]; /** how many learners carry each title, the beginners first (titleOf in lib/progress.ts) */ titles: number[]; /** devices of the last 30 days, each once */ how: How; /** what all who have a username have done together */ done: { learned: number; answers: number; xp: number }; lasting: boolean };
/** How Wonders is open: in its own app, from the home screen, in a tab of a browser; the kind of device; the language. */
const WAYS = { way: ["app", "home", "tab"], kind: ["android", "apple", "windows", "other"], tongue: ["uz", "ru", "en"] } as const, SAYS = new RegExp(`^(${WAYS.way.join("|")})\\.(${WAYS.kind.join("|")})\\.(${WAYS.tongue.join("|")})$`);
export type How = { [K in keyof typeof WAYS]: Record<(typeof WAYS)[K][number], number> };
/** One day: devices, new devices, new usernames and games. */
export type Day = { day: string; n: number; fresh: number; joined: number; games: number };
export function live(box: Store = store(), clock: () => number = Date.now) {
  return {
    /** A sign of life; `first`: the device's first one on this day; `fresh`: its first one ever; `how`: said once a day, and when it has changed. */
    async sign(device: unknown, first: unknown, fresh?: unknown, how?: unknown): Promise<boolean> {
      if (typeof device !== "string" || !/^[0-9a-f]{16}$/.test(device)) return false; const now = clock();
      await box.stamp(DEVICES, device, now, first === true); if (typeof how === "string" && SAYS.test(how)) await box.put(HOW, device, `${how}.${Math.floor(now / DAY)}`, true); if (first === true) await box.bump(`${DAYS}:${dayOf(now)}`, 1, MONTH);
      if (fresh === true) { const n = await box.bump(`${FRESH}:${ALL}`, 1, EVER); if (n === 1) await box.bump(`${FRESH}:${ALL}`, Math.max(0, (await box.since(DEVICES, 0)) - 1), EVER); /* those who came before this was counted */ await box.bump(`${FRESH}:${dayOf(now)}`, 1, MONTH); } return true;
    },
    /** A game of Word Battle has begun. */
    async game(): Promise<void> { await box.bump(`${GAMES}:${dayOf(clock())}`, 1, MONTH); await box.bump(`${GAMES}:${ALL}`, 1, EVER); },
    /** The two numbers that change by the minute. */
    async now(): Promise<Pick<Numbers, "now" | "online" | "today">> { const now = clock(), midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE; const [online, today] = await Promise.all([box.since(DEVICES, now - HERE), box.since(DEVICES, midnight)]); return { now, online, today }; },
    async numbers(users: { since: number; level?: number; learned?: number; answers?: number; xp?: number }[], span = 14): Promise<Numbers> {
      const now = clock(), midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE, names = Array.from({ length: span }, (_, i) => dayOf(now - (span - 1 - i) * DAY)), titles = Array<number>(TITLES).fill(0), joined: Record<string, number> = {};
      for (const u of users) { titles[titleOf(u.level ?? 1)]++; const d = dayOf(u.since); joined[d] = (joined[d] ?? 0) + 1; }
      const how = Object.fromEntries(Object.entries(WAYS).map(([k, all]) => [k, Object.fromEntries(all.map((x) => [x, 0]))])) as Record<string, Record<string, number>>, late = Math.floor(now / DAY) - 30;
      for (const said of Object.values(await box.all<string>(HOW))) { const [way, kind, tongue, day] = String(said).split("."); if (Number(day) > late && way in how.way) { how.way[way]++; how.kind[kind]++; how.tongue[tongue]++; } }
      const sum = (of: "learned" | "answers" | "xp") => users.reduce((n, u) => n + (u[of] ?? 0), 0), done = { learned: sum("learned"), answers: sum("answers"), xp: sum("xp") };
      const [online, today, week, month, known] = await Promise.all([now - HERE, midnight, now - 7 * DAY, now - 30 * DAY, 0].map((at) => box.since(DEVICES, at)));
      const [ever, gamesAll, ...rows] = (await box.many<number>([`${FRESH}:${ALL}`, `${GAMES}:${ALL}`, ...[DAYS, FRESH, GAMES].flatMap((x) => names.map((d) => `${x}:${d}`))])).map((n) => n ?? 0);
      const days = names.map((day, i): Day => ({ day, n: i === span - 1 ? Math.max(rows[i], today) : rows[i], fresh: rows[span + i], joined: joined[day] ?? 0, games: rows[2 * span + i] })), last = days[span - 1];
      const most = Math.max(last.n, online), inWeek = Math.max(week, most), inMonth = Math.max(month, inWeek); // without a database some stamps get lost: a longer time never shows fewer devices than a shorter one, and today is the same number here and in the chart
      return { now, online, today: most, week: inWeek, month: inMonth, all: Math.max(known, ever, inMonth), fresh: last.fresh, users: users.length, joined: last.joined, games: last.games, gamesAll, days, titles, how: how as How, done, lasting: box.lasting };
    },
  };
}
