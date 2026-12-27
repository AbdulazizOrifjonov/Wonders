import assert from "node:assert/strict";
import test from "node:test";
import { players, type Person } from "../lib/players.ts";
import { BOSS } from "../lib/owner.ts";
import { memory } from "../lib/store.ts";

// What the owner of the site can do with the usernames of others, and what their phones make of it.
delete process.env.ADMIN_PASSWORD; const K = (c: string) => c.repeat(32), JPEG = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]).toString("base64")}`;
const world = () => { const time = { now: 1_790_000_000_000 }, clock = () => time.now, box = memory(clock); return { time, clock, box, people: players(box, clock) }; }, names = async (w: ReturnType<typeof world>) => (await w.people.users()).map((u) => u.user).sort();
const card = { name: "Ali", xp: 500, level: 4, words: 900, rated: 3 }, isPerson = (x: unknown): x is Person & { copy?: string } => typeof x === "object";

test("a deleted account is gone everywhere, and its phone does not bring it back by itself", async () => {
  const w = world(); await w.people.claim({ user: "ali_01", key: K("a"), card, photo: JPEG, copy: "hammasi", login: true }); await w.people.claim({ user: "vali_01", key: K("b"), card: { ...card, name: "Vali" }, login: true });
  assert.equal(await w.people.remove("ali_01"), null); assert.deepEqual(await names(w), ["vali_01"]); assert.equal(await w.people.find("ali_01"), null); assert.equal(await w.people.photo("ali_01"), null); assert.equal(await w.box.get("copy2:ali_01"), null); assert.deepEqual((await w.people.ranking("ali_01")).top.map((p) => p.user), ["vali_01"]);
  assert.equal(await w.people.here("ali_01", K("a")), null); assert.equal(await w.people.claim({ user: "ali_01", key: K("a"), card, copy: "hammasi" }), "gone", "the phone says who it is, as after every answer like this"); assert.deepEqual(await names(w), ["vali_01"]);
  assert.ok(isPerson(await w.people.claim({ user: "ali_01", key: K("c"), card: { name: "Boshqa" }, login: true })), "the name is free for somebody else"); assert.equal(await w.people.claim({ user: "ali_01", key: K("a"), card }), "gone", "the former phone still hears that its account is gone");
  assert.equal(await w.people.remove("ali_01"), null); const again = await w.people.claim({ user: "ali_01", key: K("a"), card, login: true }); assert.ok(isPerson(again), "whoever writes the name and the password again begins anew"); assert.equal(again.copy, undefined);
  await w.box.drop("person2:ali_01"); assert.ok(isPerson(await w.people.claim({ user: "ali_01", key: K("a"), card })), "and from then on the phone brings a forgotten account back, as always");
  assert.equal(await w.people.remove("hech_kim"), "nobody"); assert.equal(await w.people.remove("<b>"), "nobody");
});

test("another username: the phone follows by itself, everything stays, and the password opens the new name", async () => {
  const w = world(); await w.people.claim({ user: "ali_01", key: K("a"), card, photo: JPEG, copy: "hammasi", mail: "ali@mail.uz", login: true }); const since = (await w.people.users())[0].since; w.time.now += 5_000;
  assert.deepEqual(await w.people.rename("ali_01", "@Ali_Yangi"), { user: "ali_yangi" }); assert.deepEqual(await names(w), ["ali_yangi"]); const [row] = await w.people.users(); assert.deepEqual([row.name, row.xp, row.level, row.mail, row.since], ["Ali", 500, 4, "ali@mail.uz", since]); assert.ok(await w.people.photo("ali_yangi")); assert.equal(await w.people.photo("ali_01"), null); assert.equal((await w.people.ranking("ali_yangi")).place, 1); assert.equal((await w.people.ranking("ali_01")).place, 0);
  assert.equal(await w.people.here("ali_01", K("a")), null); const phone = await w.people.claim({ user: "ali_01", key: K("a"), card: { ...card, xp: 510 }, copy: "yana" }); assert.ok(isPerson(phone)); assert.equal(phone.user, "ali_yangi"); assert.ok(await w.people.here("ali_yangi", K("a"))); assert.deepEqual(await names(w), ["ali_yangi"]); assert.equal(await w.box.get("copy2:ali_yangi"), "yana");
  // a new phone: the key is made of the name and the password, so that of the new name fits only after the server has said with which name the password was chosen
  assert.equal(await w.people.claim({ user: "ali_yangi", key: K("d"), card: {}, login: true }), "born:ali_01"); assert.equal(await w.people.claim({ user: "ali_yangi", key: K("d"), last: K("f"), card: {}, login: true }), "born:ali_01", "a wrong password stays outside");
  const back = await w.people.claim({ user: "ali_yangi", key: K("d"), last: K("a"), card: {}, copy: "{}", login: true }); assert.ok(isPerson(back)); assert.equal(back.copy, "yana"); assert.equal(await w.people.claim({ user: "ali_yangi", key: K("e"), card: {}, login: true }), "taken", "from now on the key belongs to the new name");
});

test("the former name after a change: its owner is led to the new one, others may take it, and nobody loses anything", async () => {
  const w = world(); await w.people.claim({ user: "ali_01", key: K("a"), card, copy: "hammasi", login: true }); await w.people.rename("ali_01", "ali_02"); await w.people.rename("ali_02", "ali_03");
  const old = await w.people.claim({ user: "ali_01", key: K("a"), card: {}, copy: "{}", login: true }); assert.ok(isPerson(old)); assert.deepEqual([old.user, old.copy], ["ali_03", "hammasi"], "the former name and the password still open the account, also after two changes");
  assert.ok(isPerson(await w.people.claim({ user: "ali_01", key: K("b"), card: { name: "Begona" }, login: true }))); const still = await w.people.claim({ user: "ali_01", key: K("a"), card }); assert.ok(isPerson(still)); assert.equal(still.user, "ali_03"); assert.equal((await w.people.find("ali_01"))!.card.name, "Begona");
  assert.equal(await w.people.claim({ user: "ali_02", key: K("a"), last: K("a"), before: "ali_03", card, login: true }).then((x) => isPerson(x) && x.user), "ali_02", "they may choose the former name themselves again"); assert.deepEqual(await names(w), ["ali_01", "ali_02"]);
  await w.people.rename("ali_02", "ali_05"); await w.people.remove("ali_05"); assert.equal(await w.people.claim({ user: "ali_02", key: K("a"), card }), "gone", "changed and then deleted"); assert.deepEqual(await names(w), ["ali_01"]);
});

test("what cannot be changed says why", async () => {
  const w = world(); for (const [user, key] of [["ali_01", "a"], ["vali_01", "b"], [BOSS, "c"]]) await w.people.claim({ user, key: K(key), card, login: true });
  assert.equal(await w.people.rename("ali_01", "vali_01"), "taken"); assert.equal(await w.people.rename("ali_01", "a b"), "name"); assert.equal(await w.people.rename("ali_01", "admin"), "name"); assert.equal(await w.people.rename("ali_01", BOSS), "taken", "nobody becomes the owner"); assert.equal(await w.people.rename("yoq_odam", "yangi_nom"), "nobody"); assert.equal(await w.people.rename(BOSS, "yangi_nom"), "own"); assert.equal(await w.people.remove(BOSS), "own", "the owner cannot shut themself out");
  assert.deepEqual(await w.people.rename("ali_01", "ali_01"), { user: "ali_01" }); assert.deepEqual(await names(w), [BOSS, "ali_01", "vali_01"].sort());
});

test("the list says what the accounts say: a lost line comes back, an old one is made new, a deleted one does not return", async () => {
  const w = world(); await w.people.claim({ user: "ali_01", key: K("a"), card, login: true }); await w.people.claim({ user: "vali_01", key: K("b"), card: { ...card, name: "Vali" }, login: true }); const had = await w.box.all<object>("users2");
  await w.box.put("users2", "ali_01", null, true); assert.deepEqual(await names(w), ["ali_01", "vali_01"], "found in the ranking"); assert.ok((await w.box.all<object>("users2")).ali_01);
  await w.box.put("users2", "vali_01", { ...had.vali_01, xp: undefined, name: "Eski" }, true); assert.deepEqual((await w.people.users()).filter((u) => u.user === "vali_01").map((u) => [u.name, u.xp]), [["Vali", 500]]);
  w.time.now += 1_000; await w.people.remove("vali_01"); await w.box.put("users2", "vali_01", had.vali_01, true); assert.deepEqual(await names(w), ["ali_01"], "another server of the site wrote its old line once more"); await w.box.drop("person2:ali_01"); assert.deepEqual(await names(w), ["ali_01"], "forgotten by the memory, not deleted: it stays in the list");
  w.time.now += 1_000; assert.equal(await w.people.remove("ali_01"), null, "also a forgotten one can be deleted"); assert.deepEqual(await names(w), []); assert.equal(await w.people.claim({ user: "ali_01", key: K("a"), card }), "gone"); assert.ok(isPerson(await w.people.claim({ user: "ali_01", key: K("e"), card, login: true })));
});

test("a new account stands in the list at once, also when another one came a moment before", async () => {
  const w = world(); for (const [i, user] of ["ali_01", "vali_01", "sami_01"].entries()) await w.people.claim({ user, key: K("abc"[i]), card: { name: user }, login: true });
  assert.deepEqual(Object.keys((await w.box.get<object>("users2"))!).sort(), ["ali_01", "sami_01", "vali_01"], "written, not only remembered by this one server");
});
