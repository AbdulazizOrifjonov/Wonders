import assert from "node:assert/strict";
import { generateKeyPairSync, pbkdf2Sync, sign, type KeyObject } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { boss, fair, givePass, goodPass, goodTicket, GUESSES, TRIES } from "../lib/boss.ts";
import { DOOR } from "../lib/door.ts";
import { dayOf, HERE, live } from "../lib/live.ts";
import { cleanLink, MOST, news } from "../lib/news.ts";
import { BOSS, OWNED, ownersName, signedPart, ticketIn, TITLE } from "../lib/owner.ts";
import { players } from "../lib/players.ts";
import { memory, moved, redis } from "../lib/store.ts";
import { average, ticks } from "../lib/chart.ts";
import { adminText } from "../content/admin.ts";

// A password for these tests alone; the real one is written nowhere in the project.
const WORD = "Sinov-parol-7", keyOf = (word: string, user = BOSS) => pbkdf2Sync(word.normalize("NFKC"), `wonders:${user}`, 250_000, 16, "sha256").toString("hex");
const SMALL = keyOf("sinov-parol-7"), LARGE = keyOf(WORD), WRONG = keyOf("boshqa-parol"), JPEG = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]).toString("base64")}`;
function world(word: string | null = WORD) { if (word) process.env.ADMIN_PASSWORD = word; else delete process.env.ADMIN_PASSWORD; const time = { now: 1_790_000_000_000 }, clock = () => time.now, box = memory(clock); return { time, box, clock, people: players(box, clock) }; }

test("only the password from the server's settings opens the owner's name, with a small or a capital first letter", async () => {
  const { box, clock } = world(); for (const k of [SMALL, LARGE]) assert.equal(typeof await boss(box, k, clock), "object"); assert.deepEqual(await boss(box, SMALL, clock), await boss(box, LARGE, clock), "both are one key");
  assert.equal(await boss(box, WRONG, clock), "no"); assert.equal(await boss(box, undefined, clock), "no"); assert.equal(await boss(world(null).box, SMALL, clock), "none", "without a password the name is like any other");
});
test("guessing ends after a few tries, on every address together, and opens again later", async () => {
  const { box, clock, time } = world(); for (let i = 0; i < TRIES; i++) assert.equal(await boss(box, WRONG, clock), "no"); assert.equal(await boss(box, WRONG, clock), "many"); assert.equal(await boss(box, LARGE, clock), "many");
  assert.equal(await boss({ ...box }, LARGE, clock), "many", "another server knows it too"); time.now += 6 * 3_600_000; assert.equal(typeof await boss(box, LARGE, clock), "object");
  for (let i = 0; i < 100; i++) { time.now += 70_000; assert.equal(typeof await boss(box, LARGE, clock), "object", "the right password is never counted"); }
});
test("nobody else can take the owner's name, and the owner gets it back from whoever had it", async () => {
  const before = world(null), had = await before.people.claim({ user: BOSS, key: WRONG, card: { name: "Begona", xp: 900 }, copy: "begona", photo: JPEG }); assert.equal(typeof had, "object"); process.env.ADMIN_PASSWORD = WORD;
  assert.equal(await before.people.claim({ user: BOSS, key: WRONG, card: {} }), "taken"); assert.equal(await before.people.here(BOSS, WRONG), null, "the old key opens nothing any more");
  const mine = await before.people.claim({ user: BOSS, key: SMALL, card: { name: "Abdulaziz" }, login: true }); assert.ok(typeof mine === "object" && mine.copy === undefined && mine.photo === 0, "nothing of the other one comes along"); assert.equal(await before.people.photo(BOSS), null);
  assert.ok(await before.people.here(BOSS, LARGE), "the other first letter is the same person"); assert.equal(await before.people.claim({ user: BOSS, key: keyOf("yana"), last: WRONG, card: {} }), "taken");
  const own = world(null); await own.people.claim({ user: BOSS, key: WRONG, card: { name: "Abdulaziz", xp: 50 }, copy: "meniki" }); process.env.ADMIN_PASSWORD = WORD;
  const kept = await own.people.claim({ user: BOSS, key: LARGE, last: WRONG, card: { name: "Abdulaziz", xp: 50 }, copy: "meniki" }); assert.ok(typeof kept === "object"); assert.equal(await own.box.get(`copy2:${BOSS}`), "meniki", "the owner who only changes the password keeps everything");
});
test("the third question is the name, and a surname may follow it", () => { for (const n of ["Abdulaziz", "abdulaziz", " Abdulaziz  Orifjonov"]) assert.ok(ownersName(n), n); for (const n of ["", "Aziz", "Abdulazizbek", null]) assert.ok(!ownersName(n), String(n)); });
test("a pass is long, belongs to the password it was given for, and ends", async () => {
  const { box, time } = world(), pass = await givePass(box); assert.match(pass, /^[0-9a-f]{64}$/); assert.ok(await goodPass(box, pass)); for (const x of ["", null, pass.slice(1), "0".repeat(64)]) assert.ok(!(await goodPass(box, x)));
  process.env.ADMIN_PASSWORD = "Boshqa-parol-8"; assert.ok(!(await goodPass(box, pass)), "a new password ends it"); process.env.ADMIN_PASSWORD = WORD; time.now += 61 * 86_400_000; assert.ok(!(await goodPass(box, pass)));
});
test("the list of users has everybody with name, surname and address, and nobody who left the name", async () => {
  const { people, time } = world(), K = (c: string) => c.repeat(32); await people.claim({ user: "ali_01", key: K("a"), card: { name: "Ali Valiyev" }, mail: " Ali@Mail.uz " }); time.now += 5_000; await people.claim({ user: "vali_01", key: K("b"), card: { name: "Vali" }, mail: "not an address" });
  let all = await people.users(); assert.deepEqual(all.map((u) => [u.user, u.name, u.mail]), [["vali_01", "Vali", undefined], ["ali_01", "Ali Valiyev", "ali@mail.uz"]]); assert.ok(!JSON.stringify(all).includes("trace"));
  assert.ok(!JSON.stringify(await people.find("ali_01")).includes("mail.uz"), "nobody else sees the address"); await people.claim({ user: "ali_01", key: K("a"), card: { name: "Ali Valiyev" } }); assert.equal((await people.users()).find((u) => u.user === "ali_01")!.mail, "ali@mail.uz", "it stays when it is not mentioned");
  await people.claim({ user: "ali_02", key: K("a"), before: "ali_01", card: { name: "Ali" }, mail: "" }); all = await people.users(); assert.deepEqual(all.map((u) => u.user).sort(), ["ali_02", "vali_01"]); assert.equal(all.find((u) => u.user === "ali_02")!.mail, undefined);
});
test("devices are counted: now, today, in a week, and day by day", async () => {
  const { box, clock, time } = world(), l = live(box, clock), id = (n: number) => n.toString(16).padStart(16, "0"); for (let i = 0; i < 5; i++) assert.ok(await l.sign(id(i), true)); assert.ok(!(await l.sign("ali_01", true))); assert.ok(!(await l.sign(undefined, true)));
  const three = [{ since: time.now }, { since: time.now - 3 * 86_400_000 }, { since: time.now }]; let n = await l.numbers(three); assert.deepEqual([n.online, n.today, n.week, n.month, n.all, n.users, n.joined, n.days.length, n.days[13].n, n.lasting], [5, 5, 5, 5, 5, 3, 2, 14, 5, false]); time.now += HERE + 1; await l.sign(id(1), false); assert.equal((await l.now()).online, 1);
  time.now += 86_400_000; await l.sign(id(1), true); n = await l.numbers(three); assert.deepEqual([n.online, n.today, n.week, n.days[12].n, n.days[13].n], [1, 1, 5, 5, 1]); time.now += 8 * 86_400_000; n = await l.numbers(three); assert.deepEqual([n.week, n.month, n.all, n.joined], [0, 5, 5, 0]);
});
test("everybody who ever came is counted once, also those who came before it was counted, and so are the games", async () => {
  const { box, clock, time } = world(), l = live(box, clock), id = (n: number) => n.toString(16).padStart(16, "0"); for (let i = 0; i < 4; i++) await l.sign(id(i), true); // before there was such a number
  await l.sign(id(9), true, true); let n = await l.numbers([]); assert.deepEqual([n.all, n.fresh], [5, 1]); await l.sign(id(10), true, true); await l.sign(id(10), false); n = await l.numbers([]); assert.deepEqual([n.all, n.fresh], [6, 2]);
  for (let i = 0; i < 3; i++) await l.game(); assert.deepEqual([(await l.numbers([])).games, (await l.numbers([])).gamesAll], [3, 3]); time.now += 86_400_000; await l.game(); n = await l.numbers([]); assert.deepEqual([n.games, n.gamesAll, n.fresh, n.all], [1, 4, 0, 6]);
  const { signed, due } = await import("../lib/presence.ts"), kept = new Map<string, string>(); (globalThis as any).document = { hidden: false }; Object.defineProperty(navigator, "onLine", { value: true, configurable: true }); (globalThis as any).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }; const first = due()!; assert.ok(first.fresh && first.first, "a device says once that it is new"); signed(first); assert.ok(kept.get("wonders.device")); delete (globalThis as any).localStorage; delete (globalThis as any).document;
});
test("a ticket of the owner's computer opens the panel once, for a few minutes, and nobody else can write one", async () => {
  const { box, clock, time } = world(null), pair = () => { const { privateKey } = generateKeyPairSync("ed25519"); return { key: privateKey, door: privateKey.export({ format: "jwk" }).x! }; }, mine = pair(), other = pair(); let run = 0;
  const ticket = (key: KeyObject, life = 600_000) => { const until = (time.now + life).toString(36), once = `nonce-of-the-test-${run++}`; return `${until}.${once}.${sign(null, Buffer.from(signedPart(until, once)), key).toString("base64url")}`; };
  const good = ticket(mine.key); assert.ok(await goodTicket(box, good, clock, mine.door)); assert.ok(!(await goodTicket(box, good, clock, mine.door)), "once"); assert.ok(!(await goodTicket(box, ticket(other.key), clock, mine.door)), "another key"); assert.ok(!(await goodTicket(box, ticket(mine.key), clock, "")), "no key at all");
  const late = ticket(mine.key); time.now += 600_001; assert.ok(!(await goodTicket(box, late, clock, mine.door)), "too late"); assert.ok(!(await goodTicket(box, ticket(mine.key, 86_400_000), clock, mine.door)), "nobody writes one for a whole day");
  const [until, once, mark] = ticket(mine.key).split("."); for (const x of [`${(parseInt(until, 36) + 1).toString(36)}.${once}.${mark}`, `${until}.${once}x.${mark}`, `${until}.${once}`, "", null, {}]) assert.ok(!(await goodTicket(box, x, clock, mine.door)), String(x));
  const whole = ticket(mine.key); assert.equal(ticketIn(`https://wonders-sigma.vercel.app/admin#k=${whole}`), whole); assert.equal(ticketIn(whole), whole); for (const x of ["", "https://wonders-sigma.vercel.app/battle?room=123456", "123456"]) assert.equal(ticketIn(x), null);
});
test("the key of the owner's computer is on no page of the project, and the open half is a real key", () => {
  assert.match(readFileSync(".gitignore", "utf8"), /^\/data\/admin\.json$/m); assert.ok(DOOR === "" || Buffer.from(DOOR, "base64url").length === 32); const { d } = existsSync("data/admin.json") ? JSON.parse(readFileSync("data/admin.json", "utf8")) : { d: "" };
  if (d) for (const f of ["lib/door.ts", "lib/boss.ts", "scripts/admin.ts", "Admin.cmd", "README.md"]) assert.ok(!readFileSync(f, "utf8").includes(d), f);
});
test("news are cleaned, kept in order, and go away with their picture", async () => {
  const { box, clock, time } = world(), n = news(box, clock); assert.equal(await n.add({ title: "  " }), "title"); assert.equal(await n.add({ title: "a", link: "javascript:alert(1)" }), "link"); assert.equal(await n.add({ title: "a", photo: "data:image/svg+xml;base64,AAAA" }), "photo");
  const one = await n.add({ title: "Yangi\n" + "x".repeat(200), text: "Salom\n\n\n\ndo'stlar", link: "/battle", photo: JPEG }); assert.ok(typeof one === "object"); assert.equal(one.title.length, TITLE); assert.equal(one.text, "Salom\n\ndo'stlar"); assert.ok((await n.photo(one.id))!.length > 300);
  for (let i = 0; i < MOST; i++) { time.now += 1_000; await n.add({ title: `n${i}` }); } const all = await n.all(); assert.equal(all.length, MOST); assert.equal(all[0].title, `n${MOST - 1}`); assert.equal(await n.photo(one.id), null, "the picture of the oldest one is gone too");
  assert.ok(await n.drop(all[0].id)); assert.ok(!(await n.drop("zzzzzz"))); assert.equal((await n.all()).length, MOST - 1);
  assert.deepEqual(["/battle", "t.me/wonders", "https://t.me/a b", "http://x", "data:text/html,1", ""].map(cleanLink), ["/battle", "https://t.me/wonders", "https://t.me/a%20b", "", "", ""]); for (const x of ["//other.example", "/\\other.example"]) assert.match(cleanLink(x), /^https:/, "an address of another site never looks like a page of this one");
});
test("the address of the panel answers nobody without the password", async () => {
  delete (globalThis as { wondersStore?: unknown }).wondersStore; process.env.ADMIN_PASSWORD = WORD; registerHooks({ resolve: (name, from, next) => next(name.startsWith("@/") ? new URL(`../${name.slice(2)}.ts`, import.meta.url).href : name, from) }); const { POST } = await import("../app/api/admin/route.ts"), ask = async (body: object, head = {}) => { const r = await POST(new Request("http://x/api/admin", { method: "POST", headers: { host: "x", ...head }, body: JSON.stringify(body) })); return [r.status, await r.json()] as [number, any]; };
  assert.deepEqual(await ask({ do: "door", ticket: "aaaaaa.bbbbbbbbbbbbbbbbbbbb." + "c".repeat(86) }), [403, { error: "ticket" }]); for (const what of ["now", "look", "users", "remove", "rename", "news", "send", "drop", "list"]) assert.deepEqual(await ask({ do: what, title: "x", user: "ali_01", to: "ali_02" }), [401, { error: "pass" }], what); assert.deepEqual(await ask({ do: "in", user: "ali_01", key: LARGE, name: "Abdulaziz" }), [403, { error: "who" }]);
  assert.deepEqual(await ask({ do: "in", user: BOSS, key: WRONG, name: "Abdulaziz" }), [403, { error: "who" }]); assert.deepEqual(await ask({ do: "in", user: BOSS, key: LARGE, name: "Ali" }), [403, { error: "name" }]); assert.equal((await ask({ do: "in", user: BOSS, key: LARGE, name: "Abdulaziz" }, { origin: "https://evil.example" }))[0], 403);
  const [status, { pass }] = await ask({ do: "in", user: BOSS, key: SMALL, name: "Abdulaziz Orifjonov" }); assert.equal(status, 200); assert.equal((await ask({ do: "look", pass }))[1].users, 0); assert.equal((await ask({ do: "news", pass, title: "Salom" }))[1].news[0].title, "Salom"); assert.equal((await ask({ do: "users", pass, find: "ali" }))[1].all, 0);
  delete process.env.ADMIN_PASSWORD; assert.deepEqual(await ask({ do: "in", user: BOSS, key: SMALL, name: "Abdulaziz" }), [403, { error: "who" }], "nobody has the account yet"); assert.equal((await ask({ do: "look", pass }))[0], 401);
});
test("the owner's own account opens the panel without a question, and a stranger who took the name does not", async () => {
  const { box, clock, time, people } = world(null), shared = globalThis as { wondersStore?: unknown }; shared.wondersStore = box; const { POST } = await import("../app/api/admin/route.ts"), ask = async (body: object) => { const r = await POST(new Request("http://x/api/admin", { method: "POST", headers: { host: "x" }, body: JSON.stringify(body) })); return [r.status, await r.json()] as [number, any]; }, enter = (key: string) => ask({ do: "in", user: BOSS, key, name: "Abdulazizbek" });
  await people.claim({ user: BOSS, key: WRONG, card: { name: "Begona" } }); assert.deepEqual(await enter(WRONG), [409, { error: "lost" }], "the right name and password of an account that is not the owner's"); await box.drop(`person2:${BOSS}`);
  time.now = OWNED; await people.claim({ user: BOSS, key: LARGE, card: { name: "Abdulazizbek" } }); time.now = Date.now(); const [status, { pass }] = await enter(LARGE); assert.equal(status, 200); assert.equal((await ask({ do: "look", pass }))[1].users, 1);
  await people.claim({ user: "ali_01", key: WRONG, card: { name: "Ali", xp: 90 }, login: true }); assert.deepEqual(await ask({ do: "rename", pass, user: "ali_01", to: "a" }), [400, { error: "name" }]); assert.deepEqual(await ask({ do: "rename", pass, user: "ali_01", to: BOSS }), [409, { error: "taken" }]); assert.deepEqual(await ask({ do: "rename", pass, user: "ali_01", to: "ali_02" }), [200, { user: "ali_02" }]);
  const lines = async (by: string) => (await ask({ do: "users", pass, by }))[1].users; assert.deepEqual((await lines("top")).map((u: { user: string }) => u.user), ["ali_02", BOSS]); const by = (x: object[]) => x.map((u) => JSON.stringify(u)).sort(); assert.deepEqual(by(await lines("new")), by(await lines("top"))); assert.deepEqual(by(await lines("seen")), by(await lines("top")), "every order says the same about everybody");
  assert.deepEqual(await ask({ do: "remove", pass, user: BOSS }), [409, { error: "own" }]); assert.deepEqual(await ask({ do: "remove", pass, user: "ali_02" }), [200, { user: "ali_02" }]); assert.deepEqual(await ask({ do: "remove", pass, user: "ali_02" }), [404, { error: "nobody" }]); assert.equal((await ask({ do: "look", pass }))[1].users, 1); assert.deepEqual(await enter(WRONG), [403, { error: "who" }]); assert.deepEqual(await ask({ do: "in", user: "ali_01", key: LARGE }), [403, { error: "who" }]);
  const next = keyOf("Yangi-parol-9"); assert.equal(typeof await people.claim({ user: BOSS, key: next, last: LARGE, card: { name: "Abdulazizbek" } }), "object"); assert.equal((await ask({ do: "look", pass }))[0], 401, "a new password shuts out the devices of before"); assert.equal((await enter(next))[0], 200, "and the owner stays the owner"); assert.equal((await enter(LARGE))[0], 403);
  assert.ok(!(await goodPass(box, pass, null)) && !(await goodPass(box, pass, "")), "without an account there is nothing to hang on"); assert.ok(clock());
});
test("guessing at the owner's account ends, also with the key of before, while an old phone with an old password locks nobody out", async () => {
  const { box, time, people, clock } = world(null), K = (n: number) => n.toString(16).padStart(32, "0"); await people.claim({ user: BOSS, key: LARGE, card: { name: "Abdulazizbek" } }); for (let i = 0; i < 200; i++) assert.equal(await people.own(BOSS, WRONG), null); assert.ok(await people.own(BOSS, LARGE), "one wrong key, two hundred times, is one guess");
  for (let i = 0; i < GUESSES; i++) { time.now += 1_000; if (i % 3 === 0) assert.equal(await people.own(BOSS, K(i)), null); else assert.equal(await people.claim({ user: BOSS, key: i % 3 === 1 ? K(i) : K(0), last: K(i), card: {} }), "taken"); } assert.equal(await people.own(BOSS, LARGE), null); assert.equal(await people.claim({ user: BOSS, key: LARGE, card: {} }), "many"); time.now += 11_000; assert.ok(!(await fair({ ...box }, "", true, clock)), "another server knows it too");
  time.now += 6 * 3_600_000; assert.ok(await people.own(BOSS, LARGE), "and later it opens again"); for (let i = 0; i < 50; i++) await people.claim({ user: "ali_01", key: K(i), card: {} }); assert.ok(await people.own(BOSS, LARGE), "other names have nothing to do with it");
});
test("a database that is connected later takes over the names, the passwords and the progress from the cache", async () => {
  delete process.env.ADMIN_PASSWORD; const time = { now: OWNED }, clock = () => time.now, cache = memory(clock), base = memory(clock), before = players(cache, clock); await before.claim({ user: BOSS, key: LARGE, card: { name: "Abdulazizbek", xp: 620 }, copy: "hammasi", photo: JPEG }); await before.claim({ user: "ali_01", key: WRONG, card: { name: "Ali" } }); time.now += 86_400_000;
  const after = players(moved(base, cache), clock); assert.equal((await after.own(BOSS, LARGE))!.since, OWNED, "the owner stays the owner"); const back = await after.claim({ user: BOSS, key: LARGE, card: {}, login: true }); assert.ok(typeof back === "object" && back.copy === "hammasi"); assert.ok(await after.photo(BOSS)); assert.equal(await after.claim({ user: "ali_01", key: SMALL, card: {} }), "taken", "nobody takes a name of before"); assert.deepEqual((await after.users()).map((u) => u.user).sort(), [BOSS, "ali_01"]);
  assert.ok(await base.get(`person2:${BOSS}`), "it lies in the database now"); await after.claim({ user: "ali_02", key: WRONG, before: "ali_01", card: { name: "Ali" } }); assert.equal(await after.find("ali_01"), null, "a name that was given up does not come back"); assert.deepEqual((await after.users()).map((u) => u.user).sort(), [BOSS, "ali_02"]);
});
test("whoever does not come back is taken over too, once the owner has opened the panel: the account, the words and the picture", async () => {
  const time = { now: OWNED }, clock = () => time.now, cache = memory(clock), base = memory(clock); await players(cache, clock).claim({ user: "ali_01", key: WRONG, card: { name: "Ali", xp: 40 }, copy: "so'zlari", photo: JPEG }); time.now += 86_400_000;
  assert.deepEqual((await players(moved(base, cache), clock).users()).map((u) => u.user), ["ali_01"]); for (const k of ["person2:ali_01", "copy2:ali_01", "photo2:ali_01"]) { assert.ok(await base.get(k), k); await cache.drop(k); } await cache.drop("users2");
  const alone = players(base, clock); assert.deepEqual((await alone.users()).map((u) => [u.user, u.xp]), [["ali_01", 40]], "the cache may forget everything now"); const back = await alone.claim({ user: "ali_01", key: WRONG, card: {}, login: true }); assert.ok(typeof back === "object" && back.copy === "so'zlari"); assert.ok(await alone.photo("ali_01"));
});
test("thirty days in one answer: devices, new ones, usernames and games of each, and the titles of the learners", async () => {
  const { box, clock, time } = world(), l = live(box, clock), id = (n: number) => n.toString(16).padStart(16, "0"); await l.sign(id(1), true, true); await l.game(); time.now += 20 * 86_400_000; await l.sign(id(1), true); await l.sign(id(2), true, true); for (let i = 0; i < 3; i++) await l.game();
  const n = await l.numbers([{ since: time.now, level: 1 }, { since: time.now - 20 * 86_400_000, level: 7 }, { since: 1 }], 30), of = (i: number) => { const { day, ...rest } = n.days[i]; return rest; }; assert.equal(n.days.length, 30); assert.deepEqual(of(9), { n: 1, fresh: 1, joined: 1, games: 1 }); assert.deepEqual(of(29), { n: 2, fresh: 1, joined: 1, games: 3 }); assert.deepEqual(of(10), { n: 0, fresh: 0, joined: 0, games: 0 });
  assert.deepEqual([n.titles, n.fresh, n.joined, n.games, n.gamesAll], [[2, 0, 1, 0, 0, 0], 1, 1, 3, 4]); assert.deepEqual(average(n.days, 7), { now: 0.3, before: 0 }); assert.equal(average(n.days, 14).before, null, "days before the counting began are compared with nothing"); assert.deepEqual(average([], 7), { now: 0, before: null });
  assert.deepEqual([ticks(0), ticks(1), ticks(4), ticks(7), ticks(41), ticks(1240)], [[0, 1], [0, 1], [0, 1, 2, 3, 4], [0, 2, 4, 6, 8], [0, 10, 20, 30, 40, 50], [0, 500, 1000, 1500]]);
});
test("today is one number in the panel and in the chart, and a longer time never shows fewer devices, also where stamps got lost", async () => {
  const { box, clock, time } = world(), l = live(box, clock); await l.sign("1".padStart(16, "0"), true, true); await box.bump(`days:${dayOf(time.now)}`, 4, 86_400); const n = await l.numbers([], 30);
  assert.deepEqual([n.today, n.days[29].n, n.week, n.month, n.all], [5, 5, 5, 5, 5]);
});
test("a database is asked sparingly: signs of life go out together, and thirty days are one question", async () => {
  const asked: string[][] = [], real = globalThis.fetch, set = new Map<string, number>(); globalThis.fetch = (async (_: unknown, init: RequestInit) => { const c = JSON.parse(String(init.body)).map(String) as string[]; asked.push(c); if (c[0] === "ZADD") for (let i = 3; i < c.length; i += 2) set.set(c[i + 1], Math.max(+c[i], set.get(c[i + 1]) ?? 0)); return Response.json({ result: c[0] === "MGET" ? c.slice(1).map(() => null) : c[0] === "ZCOUNT" ? [...set.values()].filter((x) => x >= +c[2]).length : c[0] === "INCRBY" ? 2 : c[0] === "HSCAN" ? ["0", []] : null }); }) as typeof fetch;
  try {
    const l = live(redis("http://base", "x")), id = (n: number) => n.toString(16).padStart(16, "0"); for (let i = 0; i < 40; i++) await l.sign(id(i), false); assert.equal(asked.filter(([c]) => c === "ZADD").length, 1, "forty signs, one command so far"); await l.sign(id(50), true); assert.equal(asked.filter(([c]) => c === "ZADD").length, 2, "the first of a day does not wait"); assert.equal(set.size, 41); await l.sign(id(60), false); assert.equal((await l.now()).online, 42, "whoever waits is counted too");
    asked.length = 0; await l.numbers([], 30); assert.deepEqual(asked.map(([c]) => c).sort(), ["HSCAN", "MGET", "ZCOUNT", "ZCOUNT", "ZCOUNT", "ZCOUNT", "ZCOUNT"]);
  } finally { globalThis.fetch = real; }
});
test("what was counted before a database was connected is counted on there", async () => {
  const time = { now: 1_790_000_000_000 }, clock = () => time.now, cache = memory(clock), plain = memory(clock), base = { ...plain, stamp: async (list: string, who: string, at: number) => plain.stamp(list, who, Math.max(at, (await plain.all<number>(list))[who] ?? 0)) } /* the later one stays, as in Redis */, id = (n: number) => n.toString(16).padStart(16, "0"), old = live(cache, clock); for (let i = 0; i < 6; i++) await old.sign(id(i), true, true); await old.game(); await old.game(); time.now += 86_400_000;
  const l = live(moved(base, cache), clock); await l.sign(id(0), true); await l.sign(id(9), true, true); await l.game(); let n = await l.numbers([]); assert.deepEqual([n.all, n.week, n.today, n.gamesAll, n.games, n.days[12].n, n.days[12].fresh, n.days[13].fresh], [7, 7, 2, 3, 1, 6, 6, 1]); n = await l.numbers([]); assert.deepEqual([n.all, n.gamesAll, n.days[12].n], [7, 3, 6], "and only once");
});
test("the panel speaks three languages, and no page of others carries its words or a password", () => {
  for (const l of ["uz", "ru", "en"] as const) for (const [k, v] of Object.entries(adminText(l))) assert.ok(v && !/[—–]/.test(v), `${l} ${k}`);
  for (const f of ["lib/boss.ts", "lib/owner.ts", "lib/admin.ts", "app/api/admin/route.ts", "components/Admin.tsx", "components/Desk.tsx"]) assert.ok(!/ADMIN_PASSWORD\s*(\?\?|\|\||=[^=])/.test(readFileSync(f, "utf8")), `${f} has no password of its own`);
});
test("the three lines open and shut the menu of the panel on a phone and on a computer, which remembers it", () => {
  const desk = readFileSync("components/Desk.tsx", "utf8"), button = desk.split("<button").find((x) => x.includes('name="list"'))!; assert.ok(button); assert.doesNotMatch(button, /lg:hidden/); assert.match(button, /onClick=\{turn\}/); assert.match(desk, /putShut\(!shut\); else \{ drawer\.current\?\.showModal\(\)/); assert.match(desk, /inert=\{shut\}/); assert.match(desk, /drawer\.current\?\.close\(\)\}[^>]*>\s*<Icon name="x"/);
  assert.match(readFileSync("app/globals.css", "utf8"), /body:has\(\.desk\[data-shut\]\) main \{ padding-left: 0; \}/);
});
test("a date is written in the reader's language, also where the browser knows no Uzbek months", async () => {
  const { written } = await import("../lib/day.ts"), at = new Date(2026, 11, 26, 12).getTime();
  assert.equal(written(at, "uz", true), "26-dekabr, 2026"); assert.equal(written(at, "uz"), "26-dekabr"); assert.equal(written(at, "ru", true), "26 декабря 2026"); assert.equal(written(at, "en", true), "26 December 2026"); assert.equal(written(new Date(2026, 0, 1, 12).getTime(), "ru"), "1 января");
});
