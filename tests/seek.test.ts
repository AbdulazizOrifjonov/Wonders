import assert from "node:assert/strict";
import test from "node:test";
import { READY, state } from "../lib/arena.ts";
import { levelWords } from "../lib/dictionary.ts";
import { FOUND } from "../lib/arena.ts";
import { duels, WAITS, type View } from "../lib/duel.ts";
import { players, type Person } from "../lib/players.ts";
import { memory, type Store } from "../lib/store.ts";

const words = (l: string) => levelWords(l, 300);
async function world(names: string[], wrap: (box: Store, time: { now: number }) => Store = (b) => b) {
  const time = { now: 5_000_000 }, clock = () => time.now, plain = memory(clock), box = wrap(plain, time), people = players(plain, clock), game = duels(words, box, clock);
  const who = await Promise.all(names.map(async (user, i) => (await people.claim({ user, key: "abcdef0123456789"[i].repeat(32), card: { name: user } })) as Person)); return { time, box, plain, game, who };
}
const phase = (v: View, now: number) => state(v.count, v.sides[0], v.sides[1], now).phase;

test("two strangers who want to play are brought together, and the battle begins by itself", async () => {
  const { time, game, who: [ali, vali] } = await world(["ali_01", "vali_01"]), a = await game.seek(ali, null, 10, "A2") as View; assert.deepEqual([a.me, a.random, phase(a, time.now)], [0, true, "waiting"]);
  time.now += 1_500; const still = await game.seek(ali, a.id, 10, "A2", a.memo) as View; assert.equal(still.id, a.id, "the same battle waits on");
  time.now += 700; const b = await game.seek(vali, null, 30, "C1") as View; assert.deepEqual([b.id, b.me, b.count, b.level, b.people.map((p) => p!.user)], [a.id, 1, 10, "A2", ["ali_01", "vali_01"]], "the one who came first has chosen the words");
  time.now += 800; const found = await game.seek(ali, a.id, 10, "A2", a.memo) as View; assert.equal(found.people[1]!.user, "vali_01"); assert.equal(phase(found, time.now), "lobby"); assert.equal(phase(found, time.now + FOUND), "ready"); assert.equal(phase(found, time.now + FOUND + READY), "ask", "nobody has to press anything");
  assert.equal(((await game.look(a.id, "ali_01", true)) as View).me, 0);
});
test("whoever has gone is not given to anybody", async () => {
  const { time, game, who: [ali, vali, gani] } = await world(["ali_01", "vali_01", "gani_01"]), a = await game.seek(ali, null, 10, "mix") as View; await game.leave(a.id, "ali_01"); const b = await game.seek(vali, null, 10, "mix") as View; assert.deepEqual([b.me, b.id === a.id], [0, false], "a search that was ended");
  time.now += WAITS + 100; const c = await game.seek(gani, null, 10, "mix") as View; assert.deepEqual([c.me, phase(c, time.now)], [0, "waiting"], "a phone that is silent");
  time.now += 100; const back = await game.seek(vali, b.id, 10, "mix") as View; assert.deepEqual([back.me, back.id], [0, b.id], "the older one waits"); const met = await game.seek(gani, c.id, 10, "mix") as View; assert.deepEqual([met.id, met.me], [b.id, 1], "and the younger one comes, though both had begun to wait");
});
test("many who search at once are all paired, each with one other, though the store shows old things", async () => {
  let luck = 11; const chance = () => (luck = (luck * 48271) % 2147483647) / 2147483647, N = 8;
  const { time, game, plain, who } = await world(Array.from({ length: N }, (_, i) => `player_${i}`), (box, time) => { const former = new Map<string, { value: unknown; until: number }>(); return { ...box, // a reader gets the former value for up to two seconds
    get: async <T>(k: string) => { const f = former.get(k); return k === "queue" && f && f.until > time.now && chance() < 0.3 ? structuredClone(f.value) as T | null : box.get<T>(k); }, set: async (k, v, s) => { former.set(k, { value: await box.get(k), until: time.now + 2_000 }); await box.set(k, v, s); } }; });
  const at = new Map<string, View>(); let steps = 0;
  while (steps++ < 60) { for (const p of who) { const v = at.get(p.user); if (v?.sides[1]) continue; time.now += 1 + Math.floor(chance() * 180); at.set(p.user, await game.seek(p, v?.id, 10, "mix", v?.memo) as View); } if (who.every((p) => at.get(p.user)!.sides[1])) break; time.now += 700; }
  const pairs = new Map<string, string[]>(); for (const p of who) { const v = at.get(p.user)!, last = (await game.look(v.id, p.user, false)) as View; assert.ok(last.sides[1], `${p.user} has somebody`); assert.notEqual(last.me, null, `${p.user} is in the battle`); pairs.set(v.id, [...(pairs.get(v.id) ?? []), p.user]); }
  assert.deepEqual([...pairs.values()].map((x) => x.length), Array(N / 2).fill(2)); assert.ok(steps < 12, `after ${steps} questions`); assert.deepEqual(((await plain.get<unknown[]>("queue")) ?? []).filter((x: any) => time.now - x.last < 1).length, 0);
});
test("the little pictures reach the other one only", async () => {
  const { time, game, who: [ali, vali, gani] } = await world(["ali_01", "vali_01", "gani_01"]), a = await game.make(ali, "vali_01", 10, "A1") as View; await game.reply(a.id, vali, true);
  assert.equal(await game.say(a.id, "ali_01", 2), true); assert.deepEqual((await game.look(a.id, "vali_01", false))!.said, [2, time.now]); assert.equal((await game.look(a.id, "ali_01", false))!.said, undefined);
  for (const n of [-1, 99, "2", null]) assert.equal(await game.say(a.id, "ali_01", n), null); assert.equal(await game.say(a.id, gani.user, 1), null, "a stranger sends nothing");
});
