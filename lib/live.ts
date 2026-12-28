// How many people are in the app now, and on which days: counted by devices. A device is a random number that it has made itself (lib/presence.ts); beside it stands only how Wonders is open there: as an app or in a browser, on what kind of device, in which language, and whether somebody there has a username (never which one).
import { TITLES, titleOf } from "./progress.ts";
import { store, type Store } from "./store.ts";

/** An open page gives a sign once a minute; after so long without one it is closed. */
export const HERE = 100_000;
const DEVICES = "devices", DAYS = "days", FRESH = "fresh", GAMES = "games", HOW = "how", BORN = "born" /* since 28 December 2026 */, PAGE = 50, ALL = "all", DAY = 86_400_000, MONTH = 40 * 86_400, EVER = 3_650 * 86_400, ZONE = 5 * 3_600_000 /* the day begins at midnight in Tashkent */;
export const dayOf = (at: number) => new Date(at + ZONE).toISOString().slice(0, 10);
export type Numbers = { now: number; online: number; today: number; week: number; month: number; /** every device that has ever opened Wonders */ all: number; /** devices that came today for the first time */ fresh: number; users: number; /** usernames that were taken today */ joined: number; /** games of Word Battle, today and in all */ games: number; gamesAll: number; /** the oldest first, today last */ days: Day[]; /** how many learners carry each title, the beginners first (titleOf in lib/progress.ts) */ titles: number[]; /** devices of the last 30 days, each once */ how: How; /** what all who have a username have done together */ done: { learned: number; answers: number; xp: number }; lasting: boolean };
/** How Wonders is open: in its own app, from the home screen, in a tab of a browser; the kind of device; the language. */
const WAYS = { way: ["app", "home", "tab"], kind: ["android", "apple", "windows", "other"], tongue: ["uz", "ru", "en"] } as const, SAYS = new RegExp(`^(${WAYS.way.join("|")})\\.(${WAYS.kind.join("|")})\\.(${WAYS.tongue.join("|")})(\\.me)?$`);
const WAYS_OF: Record<string, true> = { app: true, home: true, tab: true };
export type How = { [K in keyof typeof WAYS]: Record<(typeof WAYS)[K][number], number> };
/** One device in the list of the panel, as far as it is known. */
export type Guest = { /** a part of its number */ id: string; seen: number; /** it came today for the first time */ fresh: boolean; way?: keyof How["way"]; kind?: keyof How["kind"]; tongue?: keyof How["tongue"]; /** somebody there has a username */ named: boolean };
/** One day: devices, new devices, new usernames and games. */
export type Day = { day: string; n: number; fresh: number; joined: number; games: number };
export function live(box: Store = store(), clock: () => number = Date.now) {
  return {
    /** A sign of life; `first`: the device's first one on this day; `fresh`: its first one ever; `how`: said once a day, and when it has changed. */
    async sign(device: unknown, first: unknown, fresh?: unknown, how?: unknown): Promise<boolean> {
      if (typeof device !== "string" || !/^[0-9a-f]{16}$/.test(device)) return false; const now = clock();
      await box.stamp(DEVICES, device, now, first === true); const said = typeof how === "string" ? SAYS.exec(how) : null; if (said) await box.put(HOW, device, `${said.slice(1, 4).join(".")}.${Math.floor(now / DAY)}${said[4] ?? ""}`, true); if (first === true) await box.bump(`${DAYS}:${dayOf(now)}`, 1, MONTH);
      if (fresh === true) { await box.put(BORN, device, now, true); const n = await box.bump(`${FRESH}:${ALL}`, 1, EVER); if (n === 1) await box.bump(`${FRESH}:${ALL}`, Math.max(0, (await box.since(DEVICES, 0)) - 1), EVER); /* those who came before this was counted */ await box.bump(`${FRESH}:${dayOf(now)}`, 1, MONTH); } return true;
    },
    /** A game of Word Battle has begun. */
    async game(): Promise<void> { await box.bump(`${GAMES}:${dayOf(clock())}`, 1, MONTH); await box.bump(`${GAMES}:${ALL}`, 1, EVER); },
    /** The numbers that change by the minute. */
    async now(): Promise<Pick<Numbers, "now" | "online" | "today" | "fresh" | "games">> { const now = clock(), midnight = Math.floor((now + ZONE) / DAY) * DAY - ZONE; const [online, today, [fresh, games]] = await Promise.all([box.since(DEVICES, now - HERE), box.since(DEVICES, midnight), box.many<number>([FRESH, GAMES].map((x) => `${x}:${dayOf(now)}`))]); return { now, online, today, fresh: fresh ?? 0, games: games ?? 0 }; },
    /** Every device, those who were here last first: also who has no username is seen, though not who it is. */
    async guests(from = 0): Promise<{ now: number; all: number; guests: Guest[] }> {
      const now = clock(), [rows, all, how, born] = await Promise.all([box.last(DEVICES, from, PAGE), box.since(DEVICES, 0), box.all<string>(HOW), box.all<number>(BORN)]);
      return { now, all, guests: rows.map(([device, seen]) => { const [way, kind, tongue, , me] = String(how[device] ?? "").split("."), fresh = !!born[device] && dayOf(born[device]) === dayOf(now); return { id: device.slice(-10), seen, fresh, named: me === "me", ...(way in WAYS_OF && ({ way, kind, tongue } as Pick<Guest, "way" | "kind" | "tongue">)) }; }) };
    },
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
