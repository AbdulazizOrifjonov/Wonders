import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { FAST, LIMIT, LOST as AWAY_AFTER, POINT, READY, SHOWN, state } from "../lib/arena.ts";
import { levelWords } from "../lib/dictionary.ts";
import { draw } from "../lib/draw.ts";
import { duels, type View } from "../lib/duel.ts";
import { listen, LOST, pause } from "../lib/ring.ts";
import { newer } from "../lib/newer.ts";
import { cleanCard, cleanPhoto, HERE, players } from "../lib/players.ts";
import { parse } from "../lib/progress.ts";
import { memory, redis, type Store } from "../lib/store.ts";
import { norm } from "../lib/text.ts";

const K = (c: string) => c.repeat(32), words = (l: string) => levelWords(l, 300), JPEG = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]).toString("base64")}`;
function world() { const time = { now: 5_000_000 }, clock = () => time.now, box = memory(clock); return { time, box, people: players(box, clock), game: duels(words, box, clock) }; }

test("a username belongs to the phone that took it", async () => {
  const { people, time } = world(), card = { name: " Ali <b> ", look: "personDoppi", level: 3, xp: 340, streak: 5, games: 2, won: 9, week: [1, 2, "x"], badges: ["first", "hack"] };
  const mine = await people.claim({ user: "@Ali_01", key: K("a"), card, photo: JPEG }); assert.ok(typeof mine === "object"); assert.deepEqual([mine.user, mine.card.name, mine.card.look, mine.card.won, mine.card.week.length, mine.card.badges], ["ali_01", "Ali b", "personDoppi", 2, 7, ["first"]]);
  assert.ok(!JSON.stringify(mine).includes("trace"), "the trace of the key stays on the server"); assert.ok(!JSON.stringify(await people.find("ali_01")).includes("trace"));
  assert.equal(await people.claim({ user: "ali_01", key: K("b"), card }), "taken"); assert.equal(await people.claim({ user: "ali", key: K("a"), card }), "name"); assert.equal(await people.claim({ user: "ali_02", key: "short", card }), "name");
  assert.ok((await people.photo("ali_01"))!.length > 300); time.now += 1000; const again = await people.claim({ user: "ali_01", key: K("a"), card }); assert.ok(typeof again === "object" && again.photo === mine.photo, "the picture stays when it is not mentioned");
  await people.claim({ user: "ali_new", key: K("a"), card, before: "ali_01" }); assert.equal(await people.find("ali_01"), null); assert.ok(typeof (await people.claim({ user: "ali_01", key: K("b"), card })) === "object", "the former name is free");
  await people.claim({ user: "thief", key: K("c"), card, before: "ali_new" }); assert.ok(await people.find("ali_new"), "nobody frees the name of another");
  const bare = await people.claim({ user: "ali_new", key: K("a"), card, photo: null }); assert.ok(typeof bare === "object" && bare.photo === 0); assert.equal(await people.photo("ali_new"), null);
});
test("with the name and the password everything comes back on a new phone, and nothing smaller covers the copy", async () => {
  const { people, box } = world(), key = K("a"), had = { name: "Ali", look: "robot", xp: 500 }, text = JSON.stringify({ saved: ["book"] });
  await people.claim({ user: "ali_01", key, card: had, photo: JPEG, copy: text, login: true });
  const back = await people.claim({ user: "ali_01", key, card: { name: "" }, copy: "{}", login: true, last: K("f") }); assert.ok(typeof back === "object"); assert.deepEqual([back.copy, back.card.name, back.photo > 0], [text, "Ali", true]);
  assert.equal(await people.claim({ user: "ali_01", key: K("b"), card: {}, copy: "{}", login: true, last: K("f") }), "taken", "a wrong password");
  await people.claim({ user: "ali_01", key, card: { xp: 20 }, copy: "less" }); const still = await people.claim({ user: "ali_01", key, card: {}, copy: null as never, login: true }); assert.ok(typeof still === "object" && still.copy === text, "an app with less does not cover the copy");
  assert.ok(!JSON.stringify(await people.find("ali_01")).includes("book"), "nobody else sees it");
  const more = await people.claim({ user: "ali_01", key: K("c"), last: K("a"), card: { ...had, xp: 480 }, copy: "more" }); assert.ok(typeof more === "object" && await box.get("copy2:ali_01") === "more", "a new password, and a few points less"); assert.equal(await people.claim({ user: "ali_01", key, card: had }), "taken");
  await people.claim({ user: "ali_02", key: K("d"), last: K("c"), before: "ali_01", card: had, copy: "more", login: true }); assert.equal(await people.find("ali_01"), null, "a new name frees the former one");
  await people.claim({ user: "vali_01", key: K("e"), card: { name: "Vali", xp: 5 }, copy: "vali", login: true }); const other = await people.claim({ user: "vali_01", key: K("e"), last: K("d"), before: "ali_02", card: had, copy: "ali", login: true });
  assert.ok(typeof other === "object" && other.copy === "vali" && other.card.name === "Vali", "whoever goes over to another name of theirs finds what belongs to it"); assert.ok(await people.find("ali_02"), "and the first one stays");
  await people.claim({ user: "ali_02", key: K("d"), card: {}, copy: null }); assert.equal(await box.get("copy2:ali_02"), null, "deleted for good");
});
test("no answer of the server signs anybody out, except that the owner of the site has deleted the account", () => {
  const text = readFileSync("lib/useMe.ts", "utf8"); assert.equal(text.match(/user: null/g)?.length, 2, "who never chose a name, and who lost it to the owner of the site"); assert.equal(text.match(/leave\(\)/g)?.length, 2); assert.equal(text.match(/if \(got === "gone"\) (?:\{ )?leave\(\)/g)?.length, 2, "both only after that one answer"); assert.match(text, /x\?\.gone === true \? "gone"/); assert.equal(readFileSync("app/api/people/route.ts", "utf8").match(/gone: true/g)?.length, 1); assert.match(text, /const ERA = 2;/); assert.match(readFileSync("lib/players.ts", "utf8"), /export const ERA = 2;/);
});
test("only a small real JPEG becomes a picture, and a damaged card harms nobody", () => {
  assert.ok(cleanPhoto(JPEG)); for (const bad of [null, "", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/jpeg;base64,PHNjcmlwdD4=", `data:image/jpeg;base64,${"A".repeat(100_000)}`, JPEG + "<"]) assert.equal(cleanPhoto(bad), null);
  for (const x of [null, 5, "x", { week: 3, level: -4, name: { a: 1 } }]) { const c = cleanCard(x); assert.deepEqual([c.level, c.week.length, c.look, c.won], [1, 7, "personDoppi", 0]); }
});
test("a word has four different answers and only one of them is right", () => {
  for (const level of ["A1", "A2", "B1", "B2", "C1", "C2", "mix"]) {
    const { asks, right } = draw(words, level, 100); assert.equal(asks.length, 100, level); assert.equal(new Set(asks.map((a) => a.word)).size, 100);
    const all = new Map((level === "mix" ? ["A1", "A2", "B1", "B2"] : [level]).flatMap(words).toReversed().map((w) => [w.word, w])); // "help" stands in two levels: the first one counts
    asks.forEach((a, i) => { const w = all.get(a.word)!; assert.equal(a.options.length, 4); for (const l of ["uz", "ru"] as const) { assert.equal(new Set(a.options.map((o) => norm(o[l]))).size, 4, a.word); a.options.forEach((o, k) => assert.equal(w[l].some((x) => norm(x) === norm(o[l])), k === right[i], `${a.word}: ${o[l]}`)); assert.notEqual(norm(a.options[right[i]][l]), norm(a.word)); } });
  }
  const spread = [0, 0, 0, 0]; for (const r of draw(words, "A1", 100).right) spread[r]++; assert.ok(spread.every((n) => n > 5), `the right answer stands in every place: ${spread}`);
});
test("two friends play a whole battle and see the same", async () => {
  const { people, game, time, box } = world(), ali = await people.claim({ user: "ali_01", key: K("a"), card: { name: "Ali", level: 2 } }), aziza = await people.claim({ user: "aziza", key: K("b"), card: { name: "Aziza", level: 4 } }); assert.ok(typeof ali === "object" && typeof aziza === "object");
  assert.equal(await game.make(ali, "nobody_here", 5, "A1"), "nobody"); assert.equal(await game.make(ali, "ali_01", 5, "A1"), "self");
  const made = await game.make(ali, "aziza", 5, "A1") as View; assert.deepEqual([made.count, made.me, made.asks!.length, made.people[1]!.card.name], [5, 0, 5, "Aziza"]); assert.ok(made.right.every((r) => r === -1), "the answers are not told");
  assert.equal((await people.here("ali_01", K("a")))!.length, 0); assert.equal(await people.here("aziza", K("a")), null, "nobody reads the calls of another"); const calls = (await people.here("aziza", K("b")))!; assert.deepEqual([calls.length, calls[0].from.card.name, calls[0].id], [1, "Ali", made.id]);
  time.now += 2_000; const yes = await game.reply(made.id, aziza, true) as View; assert.equal(yes.me, 1); assert.equal((await people.here("aziza", K("b")))!.length, 0, "an answered call is gone");
  assert.equal(await game.start(made.id, "aziza"), null, "only the one who called begins"); time.now += 1_000; await game.start(made.id, "ali_01"); time.now += READY;
  const right = (await box.get<{ right: number[] }>(`match:${made.id}`))!.right; let v!: View;
  for (let i = 0; i < 5; i++) {
    time.now += 800; v = (await game.pick(made.id, "ali_01", i, i === 2 ? (right[i] + 1) % 4 : right[i], 800))!; assert.equal(v.right[i], right[i], "whoever has answered sees the right one");
    const other = (await game.look(made.id, "aziza", false))!; assert.equal(other.right[i], -1, "the other one does not yet"); assert.equal(other.sides[0].picks[i][1], -1); assert.ok(!other.asks);
    time.now += 300; v = (await game.pick(made.id, "aziza", i, right[i], i === 1 ? 700 : 1_100))!; assert.equal((await game.pick(made.id, "aziza", i, right[i], 100))!.sides[1]!.picks.length, i + 1, "a second press changes nothing");
    time.now += SHOWN;
  }
  const s = state(5, v.sides[0], v.sides[1], time.now); assert.deepEqual([s.phase, s.score, s.right, s.firsts, s.winner], ["over", [55, 60], [4, 5], [0, 1, 1, 0, 0], 1]);
  const last = (await game.look(made.id, "ali_01", true))!; assert.deepEqual(last.right, right); assert.deepEqual(last.sides, (await game.look(made.id, "aziza", true))!.sides);
});
test("each phone hears when the other one was last there, so a lost connection is told at once", async () => {
  const { people, game, time } = world(), [ali, vali] = await Promise.all(["ali_01", "vali_01"].map((user, i) => people.claim({ user, key: K("ab"[i]), card: { name: user } }))) as Exclude<Awaited<ReturnType<typeof people.claim>>, string>[];
  const made = await game.make(ali, "vali_01", 5, "A1") as View; await game.reply(made.id, vali, true); await game.start(made.id, "ali_01");
  await game.look(made.id, "vali_01", false); const there = time.now, a = (await game.look(made.id, "ali_01", false))!; assert.equal(a.last, there);
  for (let i = 0; i < 10; i++) { time.now += 1_000; await game.look(made.id, "ali_01", false); } // Vali's phone is silent now
  const later = (await game.look(made.id, "ali_01", false))!; assert.ok(later.now - later.last! >= AWAY_AFTER, "Ali sees that Vali is away"); await game.look(made.id, "vali_01", false);
  const back = (await game.look(made.id, "ali_01", false))!; assert.equal(back.last, time.now, "and that he is back"); assert.equal(newer(back, { ...back, last: there }).last, back.last, "an older reply does not take him away again");
});
test("a page of an older version is asked to renew, it never counts in another way", () => {
  assert.match(readFileSync("app/api/battle/route.ts", "utf8"), /a\.v !== RULES && a\.do !== "leave"\) return no\("old", 409\)/); assert.match(readFileSync("lib/useMe.ts", "utf8"), /\{ v: RULES, do: /);
});
test("a no, a call taken back, an open link and a stranger", async () => {
  const { people, game, time } = world(), one = async (user: string, key: string) => (await people.claim({ user, key: K(key), card: { name: user } })) as Exclude<Awaited<ReturnType<typeof people.claim>>, string>;
  const [ali, vali, gani] = [await one("ali_01", "a"), await one("vali_01", "b"), await one("gani_01", "c")];
  const a = await game.make(ali, "vali_01", 10, "mix") as View; assert.equal(await game.reply(a.id, gani, true), "full"); await game.reply(a.id, vali, false); const no = (await game.look(a.id, "ali_01", false))!; assert.equal(state(10, no.sides[0], no.sides[1], time.now).phase, "refused");
  const b = await game.make(ali, "vali_01", 10, "A2") as View; await game.leave(b.id, "ali_01"); assert.equal((await people.here("vali_01", K("b")))!.length, 0, "a call taken back rings no more");
  const c = await game.make(ali, null, 10, "A2") as View; assert.equal((await game.look(c.id, undefined, false))!.me, null); assert.equal((await game.reply(c.id, gani, true) as View).me, 1); assert.equal(await game.reply(c.id, vali, true), "full"); assert.equal((await game.look(c.id, "ali_01", false))!.people[1]!.user, "gani_01");
  time.now += 60_000; assert.equal(await game.pick(c.id, "vali_01", 0, 0, 500), null, "a stranger does not play"); for (const id of [null, "zzzzzzzz", "../../x", 5]) assert.equal(await game.look(id, "ali_01", true), null);
  await game.make(ali, "vali_01", 10, "A2"); time.now += 181_000; assert.equal((await people.here("vali_01", K("b")))!.length, 0, "an old call is forgotten"); time.now += 60_000; assert.ok(time.now - (await people.find("gani_01"))!.seen > HERE); void LIMIT;
});
test("with a database connected the same words go to Redis", async () => {
  const all = new Map<string, string>(), asked: string[] = [], server = createServer((q, r) => { let body = ""; q.on("data", (d) => (body += d)).on("end", () => { const [c, k, v, ex, s] = JSON.parse(body); asked.push(`${c} ${k} ${ex ?? ""} ${s ?? ""} ${q.headers.authorization}`); if (k === "broken") r.statusCode = 500; if (c === "SET") all.set(k, v); if (c === "DEL") all.delete(k); r.end(JSON.stringify({ result: c === "GET" ? (all.get(k) ?? null) : "OK" })); }); });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done)); const box = redis(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, "tok");
  try { assert.equal(await box.get("a"), null); await box.set("a", { n: [1, "o'"] }, 60); assert.deepEqual(await box.get("a"), { n: [1, "o'"] }); await box.drop("a"); assert.equal(await box.get("a"), null); assert.equal(asked[1], "SET a EX 60 Bearer tok"); await assert.rejects(box.get("broken")); } finally { server.close(); }
});
test("a store that shows old things for a while loses no answer and turns no phone back", async () => {
  const time = { now: 5_000_000 }, clock = () => time.now, plain = memory(clock), former = new Map<string, { value: unknown; until: number }>(); let old = 0, luck = 7; const chance = () => (luck = (luck * 48271) % 2147483647) / 2147483647;
  const box: Store = { ...plain, // what Vercel's cache was seen to do: up to two seconds after writing, some readers still get the former value
    get: async <T>(k: string) => { const f = former.get(k); if (k.startsWith("seat:") && f && f.until > time.now && chance() < 0.3) { old++; return structuredClone(f.value) as T | null; } return plain.get<T>(k); },
    set: async (k, v, s) => { former.set(k, { value: await plain.get(k), until: time.now + 2_500 }); await plain.set(k, v, s); } };
  const people = players(box, clock), game = duels(words, box, clock), N = 30, names = ["ali_01", "aziza"] as const, [ali, aziza] = [await people.claim({ user: names[0], key: K("a"), card: { name: "Ali" } }), await people.claim({ user: names[1], key: K("b"), card: { name: "Aziza" } })]; assert.ok(typeof ali === "object" && typeof aziza === "object");
  const made = await game.make(ali, "aziza", N, "A2") as View, id = made.id, seen: [View, View] = [made, await game.reply(id, aziza, true) as View], take = (k: 0 | 1, v: View | null) => { assert.ok(v, "the battle is there"); const now = newer(seen[k], v); for (const w of [0, 1] as const) assert.ok((now.sides[w]?.picks.length ?? 0) >= (seen[k].sides[w]?.picks.length ?? 0)); seen[k] = now; };
  while (!seen[0].sides[1]) { time.now += 300; take(0, await game.look(id, names[0], false, seen[0].memo)); } take(0, await game.start(id, names[0], seen[0].memo)); time.now += READY; const right = (await plain.get<{ right: number[] }>(`match:${id}`))!.right;
  for (let i = 0; i < N; i++) {
    time.now += 500; take(0, await game.pick(id, names[0], i, right[i], 500, seen[0].memo)); time.now += 300; for (const k of [0, 1] as const) take(k, await game.look(id, names[k], false, seen[k].memo));
    take(1, await game.pick(id, names[1], i, right[i], 800, seen[1].memo)); for (let n = 0; n < 12; n++) { time.now += SHOWN / 12; for (const k of [0, 1] as const) take(k, await game.look(id, names[k], false, seen[k].memo)); }
    for (const k of [0, 1] as const) assert.deepEqual(seen[k].sides.map((s) => s!.picks.length), [i + 1, i + 1], `word ${i + 1} on phone ${k}`);
  }
  assert.ok(old > 200, `old answers were met: ${old}`); for (const v of seen) assert.deepEqual(state(N, v.sides[0], v.sides[1], time.now).score, [N * (POINT + FAST), N * POINT]);
  assert.ok(!Buffer.from(made.memo, "base64url").toString("latin1").includes("picks"), "nobody can read the note, so it tells no right answer"); time.now += 10_000; assert.ok(await game.look(id, names[0], true, made.memo.slice(0, -2) + "xx"), "a forged note is passed over");
});

test("asking for calls goes on after a question that never got its answer", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1_000_000 }); const run = async (ms: number) => { for (let i = 0; i < ms; i += 100) { t.mock.timers.tick(100); for (let k = 0; k < 6; k++) await Promise.resolve(); } };
  let asked = 0, dead = true, away = false; const ear = listen(() => { asked++; return dead ? new Promise(() => {}) : Promise.resolve(); }, () => away);
  ear.later(500); await run(600); assert.equal(asked, 1); await run(LOST + 4_000); assert.equal(asked, 2, "the lost question is given up"); dead = false; await run(LOST + 4_100); const before = asked;
  await run(20_000); assert.ok(asked - before >= 1 && asked - before <= 2, `every fifteen seconds while the app is used: ${asked - before}`);
  away = true; await run(30_000); const hidden = asked; await run(30_000); assert.equal(asked, hidden, "a hidden page is silent"); away = false; ear.touch(); await run(200); assert.equal(asked, hidden + 1, "and asks at once when it is seen again");
  await run(1_200_000); const slow = asked; await run(60_000); assert.ok(asked - slow <= 4, `an app that only lies open asks seldom: ${asked - slow}`); ear.touch(); await run(200); assert.equal(asked, slow + (asked - slow)); const now = asked; await run(32_000); assert.ok(asked - now >= 2, "a touch makes it quick again");
  let tries = 0; const poor = listen(() => { tries++; return Promise.resolve(false); }, () => false); poor.later(0); await run(3_500); assert.equal(tries, 4, "a broken net is tried again at once"); await run(8_000); assert.ok(tries <= 6, `but not for ever: ${tries}`); poor.stop();
  ear.stop(); const end = asked; await run(60_000); assert.equal(asked, end); assert.deepEqual([pause(0), pause(200_000), pause(2_000_000), pause(0, 3_000)], [15_000, 45_000, 90_000, 3_000]);
});
test("the one who calls sees whether it rings, and a friend who comes later hears it too", async () => {
  const { people, game, time } = world(), ali = await people.claim({ user: "ali_01", key: K("a"), card: { name: "Ali" } }); await people.claim({ user: "vali_01", key: K("b"), card: { name: "Vali" } }); assert.ok(typeof ali === "object");
  time.now += 600_000; const made = await game.make(ali, "vali_01", 10, "A1") as View, look = async () => (await game.look(made.id, "ali_01", false))!.friend!;
  const first = await look(); assert.equal(first.rang, false); assert.ok(time.now - first.seen > HERE, "the friend is away");
  for (let i = 0; i < 300; i++) { time.now += 1_800; await look(); } // nine minutes: longer than a call lives
  const calls = (await people.here("vali_01", K("b")))!; assert.deepEqual(calls.map((c) => [c.id, c.from.user]), [[made.id, "ali_01"]], "it still rings when the friend opens the app"); const after = await look(); assert.equal(after.rang, true); assert.ok(time.now - after.seen < HERE);
  assert.equal((await game.look(made.id, "vali_01", false))!.friend, undefined); await game.leave(made.id, "ali_01"); time.now += 120_000; await game.look(made.id, "ali_01", false); assert.equal((await people.here("vali_01", K("b")))!.length, 0, "a call taken back does not come again");
});
test("the game is called Word Battle everywhere, and its old group of words follows", () => {
  const text = readFileSync("lib/ui.ts", "utf8"), shown = [...text.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]); for (const x of shown) assert.ok(!/баттл/i.test(x) && !/(?<!Word )battle/i.test(x), x);
  const w = (word: string) => ({ word, uz: "a", ru: "б" }), p = parse(JSON.stringify({ groups: [{ name: "Uy", words: [w("home")] }, { name: "Battle", words: [w("cat")] }, { name: "Баттл", words: [w("dog"), w("cat")] }] }));
  assert.deepEqual(p.groups.map((g) => [g.name, g.words.map((x) => x.word)]), [["Uy", ["home"]], ["Word Battle", ["cat", "dog"]]]); assert.deepEqual(parse(JSON.stringify(p)).groups, p.groups);
});
test("a page over the whole window stands in the middle, and a call comes from above", () => {
  const css = readFileSync("app/globals.css", "utf8"); assert.match(css, /body:has\(\.cover\) \{[^\n]*main \{ padding-left: 0; \}/); assert.match(css, /call-in/); const box = readFileSync("components/Calls.tsx", "utf8"); for (const x of ["Avatar", "nameOf(call.from)", "@{call.from.user}", "t.joinGo", "t.refuse"]) assert.ok(box.includes(x), x);
});
