import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { letters, MOST } from "../lib/letters.ts";
import { live } from "../lib/live.ts";
import { news } from "../lib/news.ts";
import { players } from "../lib/players.ts";
import { memory } from "../lib/store.ts";
import { source } from "../scripts/count.ts";

// Messages of the owner to learners, and the numbers of the panel that came with them.
delete process.env.ADMIN_PASSWORD; const K = (c: string) => c.repeat(32), JPEG = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]).toString("base64")}`;
const world = () => { const time = { now: 1_790_000_000_000 }, clock = () => time.now, box = memory(clock); return { time, clock, box, people: players(box, clock), post: letters(box, clock) }; };
const three = async () => { const w = world(); for (const [user, key] of [["ali_01", "a"], ["vali_01", "b"], ["gani_01", "c"]]) await w.people.claim({ user, key: K(key), card: { name: user }, login: true }); w.time.now += 5_000; return w; };
const got = async (w: Awaited<ReturnType<typeof three>>, user: string, key: string, read?: number) => { const me = await w.people.own(user, K(key)); assert.ok(me, user); return w.post.of(me, read); };

test("a message reaches those who were picked and nobody else, and does not say who else has got it", async () => {
  const w = await three(), users = await w.people.users(), one = await w.post.add({ title: " Salom ", text: "Bugun mashq qiling", link: "/practice", to: ["ali_01", "@Vali_01", "ali_01", "yoq_odam"] }, users); assert.ok(typeof one === "object"); assert.deepEqual(one.to, ["ali_01", "vali_01"]);
  const [mine] = await got(w, "ali_01", "a"); assert.deepEqual([mine.title, mine.text, mine.link, mine.mine, "to" in mine], ["Salom", "Bugun mashq qiling", "/practice", true, false]); assert.equal((await got(w, "vali_01", "b")).length, 1); assert.deepEqual(await got(w, "gani_01", "c"), []);
  assert.equal(await w.people.own("ali_01", K("b")), null, "another key opens nobody's messages"); assert.deepEqual(await news(w.box, w.clock).all(), [], "it is no news for everybody");
  for (const to of [[], ["yoq_odam"], undefined, "ali_01", 5]) assert.equal(await w.post.add({ title: "x", to }, users), "to", String(to)); assert.equal(await w.post.add({ title: " ", to: "all" }, users), "title"); assert.equal(await w.post.add({ title: "x", link: "javascript:1", to: "all" }, users), "link"); assert.equal(await w.post.add({ title: "x", to: "all" }, []), "to");
});
test("a message to all goes to everybody who has a username then, and the owner sees who has opened it", async () => {
  const w = await three(), first = await w.post.add({ title: "Hammaga", to: "all" }, await w.people.users()); assert.ok(typeof first === "object"); w.time.now += 5_000; await w.people.claim({ user: "yangi_01", key: K("d"), card: {}, login: true }); assert.deepEqual(await got(w, "yangi_01", "d"), [], "whoever came later does not get the old ones");
  let [sent] = await w.post.sent(await w.people.users()); assert.deepEqual([sent.of, sent.read], [3, 0]); await got(w, "ali_01", "a", first.at); await got(w, "vali_01", "b", 12345); [sent] = await w.post.sent(await w.people.users()); assert.deepEqual([sent.of, sent.read], [3, 1], "only a moment of a message counts as read");
  w.time.now += 5_000; const second = await w.post.add({ title: "Ikkinchi", to: ["ali_01"] }, await w.people.users()); assert.ok(typeof second === "object"); assert.deepEqual((await got(w, "ali_01", "a")).map((l) => l.title), ["Ikkinchi", "Hammaga"]); assert.deepEqual((await w.post.sent(await w.people.users())).map((l) => [l.of, l.read]), [[1, 0], [3, 1]]);
  assert.ok(await w.post.drop(second.id)); assert.ok(!(await w.post.drop(second.id))); assert.equal((await got(w, "ali_01", "a")).length, 1);
});
test("messages go with the person and not with the name", async () => {
  const w = await three(), users = await w.people.users(); await w.post.add({ title: "Aliga", to: ["ali_01"] }, users); await w.post.add({ title: "Valiga", to: ["vali_01"] }, users); w.time.now += 5_000;
  assert.deepEqual(await w.people.rename("ali_01", "ali_yangi"), { user: "ali_yangi" }); assert.equal((await got(w, "ali_yangi", "a"))[0].title, "Aliga"); w.time.now += 5_000; await w.people.claim({ user: "ali_01", key: K("e"), card: {}, login: true }); assert.deepEqual(await got(w, "ali_01", "e"), [], "somebody else under the former name");
  assert.ok(typeof (await w.people.claim({ user: "ali_uch", key: K("f"), last: K("a"), before: "ali_yangi", card: {}, login: true })) === "object"); assert.equal((await got(w, "ali_uch", "f"))[0].title, "Aliga", "the learner has changed the name themself");
  await w.people.remove("vali_01"); w.time.now += 5_000; await w.people.claim({ user: "vali_01", key: K("9"), card: {}, login: true }); assert.deepEqual(await got(w, "vali_01", "9"), []); assert.equal((await w.post.sent(await w.people.users())).length, 1, "a message to nobody is no message");
});
test("the picture of a message lies under a number that nobody guesses, and goes with it", async () => {
  const w = await three(), users = await w.people.users(), one = await w.post.add({ title: "Rasm", photo: JPEG, to: "all" }, users); assert.ok(typeof one === "object" && one.photo); assert.match(one.id, /^[0-9a-z]{12}$/); assert.ok(!one.id.includes(w.time.now.toString(36))); const shown = news(w.box, w.clock); assert.ok(await shown.photo(one.id)); await w.post.drop(one.id); assert.equal(await shown.photo(one.id), null);
  for (let i = 0; i < MOST + 3; i++) await w.post.add({ title: String(i), to: "all" }, users); assert.equal((await w.post.sent(users)).length, MOST);
});
test("the panel knows how Wonders is open, once for every device, and what all have learned together", async () => {
  const w = world(), l = live(w.box, w.clock), id = (n: number) => n.toString(16).padStart(16, "0"); await l.sign(id(1), true, true, "tab.android.uz"); await l.sign(id(1), false, false, "app.android.uz"); await l.sign(id(2), true, true, "home.apple.ru"); await l.sign(id(3), true); for (const bad of ["app.android", "x.android.uz", "app.android.uz.99999", 5]) await l.sign(id(4), true, false, bad);
  const n = await l.numbers([{ since: 0, learned: 5, answers: 20, xp: 100 }, { since: 0 }, { since: 0, learned: 7, answers: 1, xp: 1 }]); assert.deepEqual(n.how, { way: { app: 1, home: 1, tab: 0 }, kind: { android: 1, apple: 1, windows: 0, other: 0 }, tongue: { uz: 1, ru: 1, en: 0 } }); assert.deepEqual(n.done, { learned: 12, answers: 21, xp: 101 });
  w.time.now += 31 * 86_400_000; assert.equal((await l.numbers([])).how.way.app, 0, "only the last thirty days");
});
test("the words of the dictionary were counted from the dictionary that is here", () => {
  const w = JSON.parse(readFileSync("lib/words.json", "utf8")); assert.equal(w.of, source(), "npm run count"); assert.ok(w.three > 40_000 && w.sure < w.three && w.words.en.words > w.three && w.words.uz.words > w.words.uz.sure); assert.deepEqual(w.show[0], ["salom", "hello", "привет"]); assert.deepEqual(Object.keys(w.levels), ["A1", "A2", "B1", "B2", "C1", "C2"]);
});
