import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { live } from "../lib/live.ts";
import { memory, moved, redis } from "../lib/store.ts";

// The list of every phone and computer in the panel: who has no username is seen there too, though not who it is.
const world = () => { const time = { now: 1_798_480_000_000 }, clock = () => time.now, box = memory(clock); return { time, clock, box, l: live(box, clock) }; }, id = (n: number) => n.toString(16).padStart(16, "0");

test("four phones that open Wonders are four lines of the list at once, without a username, the newest first", async () => {
  const { l, time } = world(); for (const [i, how] of ["tab.android.uz", "app.android.ru", "home.apple.en", "tab.windows.uz.me"].entries()) { time.now += 1_000; assert.ok(await l.sign(id(i + 1), true, true, how)); }
  const { all, guests } = await l.guests(); assert.equal(all, 4); assert.deepEqual(guests.map((g) => [g.way, g.kind, g.tongue, g.fresh, g.named]), [["tab", "windows", "uz", true, true], ["home", "apple", "en", true, false], ["app", "android", "ru", true, false], ["tab", "android", "uz", true, false]]);
  assert.deepEqual(await l.now().then(({ online, today, fresh, games }) => [online, today, fresh, games]), [4, 4, 4, 0], "the panel hears of them with its next question"); const n = await l.numbers([]); assert.deepEqual([n.how.kind.android, n.how.way.tab, n.how.tongue.uz], [2, 2, 2], "the username does not disturb the counting");
  assert.ok(guests.every((g) => g.id.length < 16), "the whole number stays on the server");
});
test("tomorrow nobody is new any more, and a device that is known only by its number has its line too", async () => {
  const { l, time } = world(); await l.sign(id(1), true, true, "tab.android.uz"); await l.sign(id(2), true); time.now += 86_400_000; await l.sign(id(2), true); const { guests } = await l.guests();
  assert.deepEqual(guests.map((g) => [g.fresh, g.kind, g.named]), [[false, undefined, false], [false, "android", false]]); assert.equal((await l.now()).fresh, 0);
});
test("a long list comes page by page, and nothing but the known words is written down", async () => {
  const { l, time } = world(); for (let i = 1; i <= 70; i++) { time.now += 10; await l.sign(id(i), true, true); } const one = await l.guests(), two = await l.guests(50); assert.deepEqual([one.all, one.guests.length, two.guests.length], [70, 50, 20]); assert.equal(new Set([...one.guests, ...two.guests].map((g) => g.id)).size, 70);
  await l.sign(id(70), false, false, "tab.android.uz.ali_01"); assert.equal((await l.guests()).guests[0].kind, undefined, "no name gets in with it");
});
test("the database gives the last ones first, and the old memory is taken over before that", async () => {
  const real = globalThis.fetch, asked: string[][] = [], set = new Map<string, number>(), count = new Map<string, number>();
  globalThis.fetch = (async (_: unknown, init: RequestInit) => { const c = JSON.parse(String(init.body)).map(String) as string[]; asked.push(c); if (c[0] === "ZADD") for (let i = 3; i < c.length; i += 2) set.set(c[i + 1], +c[i]); if (c[0] === "INCRBY") count.set(c[1], (count.get(c[1]) ?? 0) + +c[2]);
    return Response.json({ result: c[0] === "ZRANGE" ? [...set].sort((x, y) => y[1] - x[1]).slice(+c[2], +c[3] + 1).flatMap(([who, at]) => [who, String(at)]) : c[0] === "ZCOUNT" ? set.size : c[0] === "INCRBY" ? count.get(c[1]) : c[0] === "HSCAN" ? ["0", []] : null }); }) as typeof fetch;
  try { const old = memory(); await old.stamp("devices", id(1), 5, true); const box = moved(redis("http://base", "x"), old); await box.stamp("devices", id(2), 9, true); assert.deepEqual(await box.last("devices", 0, 50), [[id(2), 9], [id(1), 5]]); assert.deepEqual(asked.find(([c]) => c === "ZRANGE"), ["ZRANGE", "devices", "0", "49", "REV", "WITHSCORES"]); assert.deepEqual(await box.last("devices", 1, 1), [[id(1), 5]]); } finally { globalThis.fetch = real; }
});
test("a device says that somebody there has a username, and never which one", async () => {
  const kept = new Map<string, string>(), g = globalThis as any; g.document = { hidden: false, documentElement: { lang: "uz" } }; Object.defineProperty(navigator, "onLine", { value: true, configurable: true }); g.localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }; g.matchMedia = () => ({ matches: false }); g.window = g; const now = Date.now; let at = now(); Date.now = () => at;
  try { const { due, known, signed } = await import("../lib/presence.ts"); const one = due()!; assert.match(one.how ?? "", /^\w+\.\w+\.uz$/); signed(one); at += 61_000; assert.equal(due()!.how, undefined, "nothing has changed"); known(true); at += 61_000; const two = due()!; assert.match(two.how ?? "", /^\w+\.\w+\.uz\.me$/); signed(two); at += 61_000; assert.equal(due()!.how, undefined, "said once"); } finally { Date.now = now; delete g.document; delete g.localStorage; delete g.matchMedia; delete g.window; }
});
test("the open panel renews itself from the moment its numbers are there", () => {
  const code = readFileSync("components/Admin.tsx", "utf8"); assert.match(code, /const open = typeof state === "object" && !!state;/); assert.match(code, /setInterval\(see, LIVE\)[\s\S]{0,400}\}, \[open\]\);/); assert.doesNotMatch(code, /\[typeof state\]/, "typeof null is \"object\": nothing would change when the numbers arrive");
});
