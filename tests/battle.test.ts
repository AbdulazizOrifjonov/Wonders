import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { LIMIT, READY, SHOWN, state } from "../lib/arena.ts";
import { levelWords } from "../lib/dictionary.ts";
import { draw, duels, type View } from "../lib/duel.ts";
import { newer } from "../lib/newer.ts";
import { cleanCard, cleanPhoto, HERE, players } from "../lib/players.ts";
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
test("only a small real JPEG becomes a picture, and a damaged card harms nobody", () => {
  assert.ok(cleanPhoto(JPEG)); for (const bad of [null, "", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/jpeg;base64,PHNjcmlwdD4=", `data:image/jpeg;base64,${"A".repeat(100_000)}`, JPEG + "<"]) assert.equal(cleanPhoto(bad), null);
  for (const x of [null, 5, "x", { week: 3, level: -4, name: { a: 1 } }]) { const c = cleanCard(x); assert.deepEqual([c.level, c.week.length, c.look, c.won], [1, 7, "person", 0]); }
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
  const s = state(5, v.sides[0], v.sides[1], time.now); assert.deepEqual([s.phase, s.score, s.right, s.firsts, s.winner], ["over", [3, 2], [4, 5], [0, 1, 1, 0, 0], 0]);
  const last = (await game.look(made.id, "ali_01", true))!; assert.deepEqual(last.right, right); assert.deepEqual(last.sides, (await game.look(made.id, "aziza", true))!.sides);
});
test("a no, a call taken back, an open link and a stranger", async () => {
  const { people, game, time } = world(), one = async (user: string, key: string) => (await people.claim({ user, key: K(key), card: { name: user } })) as Exclude<Awaited<ReturnType<typeof people.claim>>, string>;
  const [ali, vali, gani] = [await one("ali_01", "a"), await one("vali_01", "b"), await one("gani_01", "c")];
  const a = await game.make(ali, "vali_01", 10, "mix") as View; assert.equal(await game.reply(a.id, gani, true), "full"); await game.reply(a.id, vali, false); const no = (await game.look(a.id, "ali_01", false))!; assert.equal(state(10, no.sides[0], no.sides[1], time.now).phase, "refused");
  const b = await game.make(ali, "vali_01", 10, "A2") as View; await game.leave(b.id, "ali_01"); assert.equal((await people.here("vali_01", K("b")))!.length, 0, "a call taken back rings no more");
  const c = await game.make(ali, null, 10, "A2") as View; assert.equal((await game.look(c.id, undefined, false))!.me, null); assert.equal((await game.reply(c.id, gani, true) as View).me, 1); assert.equal(await game.reply(c.id, vali, true), "full"); assert.equal((await game.look(c.id, "ali_01", false))!.people[1]!.user, "gani_01");
  time.now += 60_000; assert.equal(await game.pick(c.id, "vali_01", 0, 0, 500), null, "a stranger does not play"); for (const id of [null, "zzzzzzzz", "../../x", 5]) assert.equal(await game.look(id, "ali_01", true), null);
  await game.make(ali, "vali_01", 10, "A2"); time.now += 181_000; assert.equal((await people.here("vali_01", K("b")))!.length, 0, "an old call is forgotten"); assert.ok(time.now - (await people.find("gani_01"))!.seen > HERE); void LIMIT;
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
  assert.ok(old > 200, `old answers were met: ${old}`); for (const v of seen) assert.deepEqual(state(N, v.sides[0], v.sides[1], time.now).score, [N, 0]);
  assert.ok(!Buffer.from(made.memo, "base64url").toString("latin1").includes("picks"), "nobody can read the note, so it tells no right answer"); time.now += 10_000; assert.ok(await game.look(id, names[0], true, made.memo.slice(0, -2) + "xx"), "a forged note is passed over");
});
