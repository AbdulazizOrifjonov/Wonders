import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cleanCode, cleanName, cleanRule, closer, known, LATE, LIMITS, placeOf, roomIn, RULE, SEATS, SHOWN, sides, START, table, teamTable, walk, worth, type Press, type Rule, type Sort } from "../lib/crowd.ts";
import { levelWords } from "../lib/dictionary.ts";
import { drawCrowd, type Word } from "../lib/draw.ts";
import { party, seatOf, type View } from "../lib/party.ts";
import { battled, empty } from "../lib/progress.ts";
import { memory, type Store } from "../lib/store.ts";

const words = (l: string): Word[] => levelWords(l, 300), key = (n: number) => n.toString(16).padStart(32, "0"), id = (n: number) => seatOf(key(n))!, mate = (n: number, name = `O'yinchi ${n}`) => ({ id: id(n), name, look: "personDoppi" as const, photo: 0 });
/** A room with so many people; 0 is the host. */
async function world(people: number, rule: Partial<Rule> = {}) {
  const time = { now: 1_790_000_000_000 }, clock = () => time.now, box = memory(clock); let games = 0; const p = party(words, box, clock, async () => void games++), made = (await p.open(mate(0), rule))!, code = made.code;
  for (let i = 1; i < people; i++) { time.now += 50; assert.equal(typeof await p.join(code, mate(i)), "object"); }
  /** Asks a moment later, when every server has read anew. */
  const look = async (n = 0, more = {}): Promise<View> => { time.now += 1_000; return (await p.look(code, id(n), { full: true, ...more }))!; };
  return { time, clock, box, p, code, look, games: () => games };
}
const begun = async (w: Awaited<ReturnType<typeof world>>) => { const v = await w.p.begin(w.code, id(0)); assert.ok(typeof v === "object" && v?.round?.quiz, String(v)); w.time.now = v.round.at + 100; return v.round as NonNullable<View["round"]> & { quiz: NonNullable<NonNullable<View["round"]>["quiz"]> }; };

test("the number, the name and the settings are cleaned", () => {
  assert.deepEqual(["482915", "482 915", "48-29-15", 482915, "082915", "48291", "4829155", "", null, "abc"].map(cleanCode), ["482915", "482915", "482915", "482915", null, null, null, null, null, null]);
  assert.deepEqual(["https://wonders-sigma.vercel.app/battle?room=482915", "https://x.uz/uz/battle?a=1&room=482915#x", "482915", "https://x.uz/battle?room=4829155", "https://x.uz/battle?id=482915", "salom"].map(roomIn), ["482915", "482915", "482915", null, null, null]);
  assert.equal(cleanName("  <b>Ali\n\n Valiyev</b> "), "bAli Valiyev/b"); assert.equal(cleanName("x".repeat(99)).length, 24); assert.equal(cleanName(null), "");
  assert.deepEqual(cleanRule({ kind: "poker", count: 1e9, level: "Z9", teams: 7, plays: "no" }), RULE); assert.deepEqual(cleanRule({ kind: "truth", count: 20, level: "B1", teams: 3, plays: false }), { kind: "truth", count: 20, level: "B1", teams: 3, plays: false }); assert.deepEqual(cleanRule({ teams: 2 }, { ...RULE, kind: "find" }), { ...RULE, kind: "find", teams: 2 });
  assert.equal(seatOf("short"), null); assert.match(seatOf(key(1))!, /^[0-9a-f]{10}$/); assert.notEqual(seatOf(key(1)), seatOf(key(2)));
});
test("a mixed game has both kinds, half of the claims are true, and every answer is right", () => {
  const all = new Map(["B2", "B1", "A2", "A1"].flatMap((l) => words(l).toReversed().map((w) => [w.word, w]))); // a word of two levels is taken from the easier one
  for (const kind of ["mix", "find", "truth"] as const) for (const count of [10, 15, 30]) {
    const { quiz, right, real } = drawCrowd(words, kind, "mix", count), truth = quiz.filter((q) => q.sort === "truth").length; assert.equal(quiz.length, count); assert.equal(new Set(quiz.map((q) => q.word)).size, count); assert.equal(truth, kind === "mix" ? Math.floor(count / 2) : kind === "truth" ? count : 0);
    const honest = quiz.filter((q, i) => q.sort === "truth" && right[i] === 0).length; assert.equal(honest, Math.floor(truth / 2));
    quiz.forEach((q, i) => { const w = all.get(q.word)!; assert.deepEqual(real[i], { uz: w.uz[0], ru: w.ru[0] }); if (q.sort === "find") { assert.equal(q.options.length, 4); assert.deepEqual(q.options[right[i]], real[i]); } else { assert.equal(q.options.length, 1); assert.equal(right[i] === 0, ["A1", "A2", "B1", "B2", "C1", "C2"].some((l) => words(l).some((x) => x.word === q.word && x.uz.includes(q.options[0].uz))), `${q.word}: ${q.options[0].uz}`); } });
  }
});
test("a question ends with the last answer of all who are waited for, or with its time", () => {
  const sorts: Sort[] = ["find", "truth", "find", "find"], picks = new Map<string, Press[]>([["a", [[0, 1, 1, 900, 1_900], [1, 0, 1, 500, 9_000], [2, 0, 1, 500, 30_000]]], ["b", [[0, 1, 0, 2_000, 3_000]]]]), none = new Map<string, number>(), at = 1_000, by = closer(["a", "b"], picks, none);
  assert.equal(walk(at, sorts, by.closeOf, 500).phase, "ready"); assert.equal(walk(at, sorts, by.closeOf, 2_999).phase, "ask"); const w = walk(at, sorts, by.closeOf, 3_000); assert.deepEqual([w.phase, w.i, w.until, w.closes], ["shown", 0, 3_000 + SHOWN, [3_000]]);
  const second = 3_000 + SHOWN; assert.equal(by.closeOf(1, second), Infinity, "b is still waited for"); assert.equal(walk(at, sorts, by.closeOf, second + LIMITS.truth + LATE).phase, "shown"); const third = second + LIMITS.truth + LATE + SHOWN; assert.equal(by.closeOf(2, third), Infinity, "silent once is not away");
  assert.equal(closer(["a", "b"], new Map([["a", [...picks.get("a")!, [3, 0, 1, 1, 70_000] as Press]], ["b", picks.get("b")!]]), none).closeOf(3, 60_000), 70_000, "after two silent questions nobody waits for b"); assert.equal(closer(["a", "b"], picks, new Map([["b", 9_500]])).closeOf(1, second), 9_500, "b has left"); assert.equal(closer(["a"], new Map(), new Map([["a", 5]])).closeOf(0, 10), Infinity, "with nobody left the time decides");
  assert.equal(walk(at, sorts, by.closeOf, 1e9).phase, "over"); assert.equal(walk(at, [], by.closeOf, 1e9).phase, "over");
});
test("quicker answers and a run of right ones bring more, and equal points share a place", () => {
  assert.equal(worth("find", 0, 1), 200); assert.equal(worth("find", 99_999, 1), 100); assert.equal(worth("truth", 4_000, 1), 90); assert.equal(worth("find", 12_000, 3), 120); assert.equal(worth("find", 12_000, 50), 150);
  const lines = table(["find", "truth"], ["a", "b", "c"], new Map<string, Press[]>([["a", [[0, 1, 1, 12_000, 1], [1, 0, 0, 100, 2]]], ["b", [[0, 1, 1, 12_000, 1]]], ["c", [[0, 2, 0, 100, 1], [1, 0, 1, 0, 2]]]]), 2);
  assert.deepEqual(lines.map((l) => [l.id, l.points, l.hits, l.run, l.last]), [["c", 120, 1, 1, 120], ["b", 100, 1, 0, null], ["a", 100, 1, 0, 0]].sort((x, y) => Number(y[1]) - Number(x[1]) || (x[0] === "a" ? 1 : -1))); assert.deepEqual(lines.map((l) => placeOf(lines, l.points)), [1, 2, 2]);
  assert.deepEqual(teamTable(lines, { a: 0, b: 1, c: 1 }, 2).map((x) => [x.team, x.size, x.points]), [[1, 2, 110], [0, 1, 100]]);
});
test("teams are even, and a chosen team stays", () => {
  const m = (n: number, team?: number) => ({ id: `m${n}`, joined: n, team }), count = (x: Record<string, number>, k: number) => Object.values(x).filter((y) => y === k).length;
  let s = sides(Array.from({ length: 11 }, (_, i) => m(i)), 3); assert.deepEqual([0, 1, 2].map((k) => count(s, k)), [4, 4, 3]); s = sides([m(0, 1), m(1, 1), m(2), m(3), m(4, 3)], 2); assert.deepEqual([s.m0, s.m1, s.m2, s.m3, s.m4], [1, 1, 0, 0, 0]); assert.deepEqual(sides([m(0)], 0), {});
});
test("a whole round: the same questions for all, no answer is given away early, and the table adds up", async () => {
  const w = await world(4, { kind: "mix", count: 10, level: "A1" }), r = await begun(w), rights: number[] = []; assert.equal(w.games(), 1); assert.equal(START > 3_000, true);
  for (let i = 0; i < 10; i++) {
    const v = await w.look(1); assert.equal(v.round!.right.length, i, "only finished questions have their answer"); assert.deepEqual(v.round!.quiz, r.quiz); assert.equal(v.round!.real.length, i, "nor its translation"); assert.ok(v.round!.table!.every((l) => l.hits <= i)); assert.deepEqual(Object.keys(v.round!.quiz![i]).sort(), ["options", "sort", "word"], "a question does not say what is right");
    const last = r.quiz[i].sort === "truth" ? 1 : 3; for (const n of [0, 1, 2]) await w.p.pick(w.code, id(n), 1, i, n % (last + 1), 1_000); let now = await w.look(3); assert.deepEqual([now.round!.said, now.round!.of, now.round!.right.length], [3, 4, i]); assert.equal(now.round!.mine.length, i);
    const got = await w.p.pick(w.code, id(3), 1, i, last, 1_000); assert.equal(got!.round!.right.length, i + 1, "the last answer closes it"); rights.push(got!.round!.right[i]); w.time.now = got!.round!.closes[i] + SHOWN + 50;
  }
  const end = await w.look(2), lines = end.round!.table!; assert.equal(end.round!.closes.length, 10); assert.equal(lines.length, 4); assert.deepEqual(lines, [...lines].sort((a, b) => b.points - a.points || b.hits - a.hits || a.ms - b.ms));
  assert.equal(lines.find((l) => l.id === id(0))!.hits, rights.filter((x) => x === 0).length); assert.equal(lines.find((l) => l.id === id(3))!.hits, rights.filter((x, i) => x === (r.quiz[i].sort === "truth" ? 1 : 3)).length); assert.equal(walk(r.at, r.quiz.map((q) => q.sort), (i) => end.round!.closes[i] ?? Infinity, w.time.now).phase, "over", "a phone works out the same end");
});
test("nobody answers twice, for another, too late, or from outside", async () => {
  const w = await world(3, { kind: "find", count: 10 }); await begun(w); await w.p.pick(w.code, id(1), 1, 0, 2, 500); await w.p.pick(w.code, id(1), 1, 0, 3, 500); assert.deepEqual((await w.look(1)).round!.mine, [[0, 2, 100]], "the first answer, and no longer than the question has been open");
  for (const [n, i, o] of [[1, 1, 0], [2, 0, 0], [1, 0, 4], [1, 0, -1], [1, 0, "1"], [1, 0, 1.5]] as const) await w.p.pick(w.code, id(2), n, i, o, 100); assert.deepEqual((await w.look(2)).round!.mine, []); await w.p.pick(w.code, id(77), 1, 0, 1, 100); assert.equal((await w.look(0)).round!.said, 1);
  w.time.now += LIMITS.find + LATE; await w.p.pick(w.code, id(2), 1, 0, 0, 100); const v = await w.look(2); assert.deepEqual(v.round!.mine, []); assert.equal(v.round!.right.length, 1, "the time is over"); assert.equal((await w.p.look(w.code, id(77)))!.here, false); assert.equal(await w.p.look("999998", id(1)), null);
});
test("only the host changes the game, begins it and sends somebody away", async () => {
  const w = await world(3); assert.equal(await w.p.begin(w.code, id(1)), "host"); assert.equal(await w.p.rule(w.code, id(1), { count: 30 }), "host"); const v = await w.p.rule(w.code, id(0), { count: 15, teams: 2 }) as View; assert.deepEqual([v.rule.count, v.rule.teams, v.rule.kind], [15, 2, "mix"]);
  let all = (await w.look(1)).crew!; assert.deepEqual(all.map((m) => m.team).sort(), [0, 0, 1]); const mine = all.find((m) => m.id === id(1))!.team!; await w.p.side(w.code, id(1), 1 - mine); all = (await w.look(1)).crew!; assert.equal(all.find((m) => m.id === id(1))!.team, 1 - mine);
  await w.p.rule(w.code, id(0), undefined, id(2)); const gone = await w.look(2); assert.equal(gone.here, false); assert.equal(await w.p.join(w.code, mate(2)), "out"); assert.equal((await w.look(0)).crew!.length, 2); await w.p.rule(w.code, id(0), undefined, id(1)); await w.look(0); assert.equal(await w.p.begin(w.code, id(0)), "few");
});
test("two presses begin one round, and the next one in the same room has other words", async () => {
  const w = await world(2, { kind: "find", count: 10, level: "A1" }), [a, b] = await Promise.all([w.p.begin(w.code, id(0)), w.p.begin(w.code, id(0))]) as View[]; assert.equal(a.round!.n, 1); assert.equal(b.round!.n, 1); assert.equal(w.games(), 1); const first = a.round!.quiz!.map((q) => q.word);
  w.time.now += 10 * (LIMITS.find + LATE + SHOWN) + START + 1_000; const next = await w.p.begin(w.code, id(0)) as View; assert.equal(next.round!.n, 2); assert.equal(next.code, w.code); assert.ok(next.round!.quiz!.every((q) => !first.includes(q.word))); assert.deepEqual(next.round!.mine, []);
});
test("when the host leaves another one takes over, and whoever left is not waited for", async () => {
  const w = await world(4, { kind: "find" }); await begun(w); await w.p.pick(w.code, id(1), 1, 0, 0, 300); await w.p.pick(w.code, id(2), 1, 0, 0, 300); await w.p.pick(w.code, id(3), 1, 0, 0, 300); assert.equal((await w.look(1)).round!.right.length, 0); await w.p.leave(w.code, id(0)); const v = await w.look(1); assert.equal(v.host, id(1)); assert.equal(v.round!.right.length, 1, "the question closes without the host"); const when = v.round!.closes[0];
  await w.p.join(w.code, mate(0)); const back = await w.look(0); assert.equal(back.host, id(0)); assert.ok(back.here); assert.equal(back.round!.closes[0], when, "what has passed does not change when somebody comes back");
});
test("whoever comes during a round plays from there on, and nobody has to wait for them", async () => {
  const w = await world(2, { kind: "find", teams: 2 }); await begun(w); await w.p.join(w.code, mate(8)); for (const n of [0, 1]) await w.p.pick(w.code, id(n), 1, 0, 0, 300); let v = await w.look(8); assert.equal(v.round!.right.length, 1); assert.ok(v.here && v.round!.quiz); w.time.now = v.round!.closes[0] + SHOWN + 100;
  await w.p.pick(w.code, id(8), 1, 1, 0, 300); for (const n of [0, 1]) await w.p.pick(w.code, id(n), 1, 1, 0, 300); v = await w.look(8); assert.deepEqual(v.round!.mine.map((m) => m[0]), [1]); assert.equal(v.round!.table!.length, 3); assert.equal(typeof v.round!.team![id(8)], "number");
});
test("a teacher's screen shows the questions without playing", async () => {
  const w = await world(3, { plays: false, teams: 2 }), r = await begun(w); assert.equal(r.shows, id(0)); await w.p.pick(w.code, id(0), 1, 0, 0, 100); for (const n of [1, 2]) await w.p.pick(w.code, id(n), 1, 0, 0, 100); const v = await w.look(0); assert.equal(v.round!.right.length, 1); assert.deepEqual(v.round!.table!.map((l) => l.id).sort(), [id(1), id(2)].sort()); assert.deepEqual(v.round!.mine, []);
});
test("a room holds so many and no more, and a place becomes free again", async () => {
  const w = await world(SEATS); assert.equal(await w.p.join(w.code, mate(500)), "full"); assert.equal(typeof await w.p.join(w.code, mate(3)), "object", "who is in may come in again"); await w.p.leave(w.code, id(5)); assert.equal(typeof await w.p.join(w.code, mate(500)), "object");
  const v = await w.look(0), size = JSON.stringify({ ...v }).length; assert.ok(size < 14_000, `${size} letters`); const small = await w.p.look(w.code, id(0), { stamp: v.stamp }); assert.equal(small!.crew, undefined, "people who are known already are not sent again"); assert.ok(JSON.stringify(small).length < 400);
});
test("several servers whose memory lags behind lose nobody and no answer", async () => {
  const time = { now: 1_790_000_000_000 }, clock = () => time.now, truth = memory(clock), seen = new Map<string, { at: number; value: unknown }[]>(), LAG = 1_500;
  /** Vercel's cache as one server sees it: what others wrote comes later. */
  const server = (): Store => ({ ...truth, get: async <T>(k: string) => ((seen.get(k)?.filter((x) => x.at <= time.now - LAG).at(-1)?.value ?? null) as T | null), set: async (k, v) => { const all = seen.get(k) ?? seen.set(k, []).get(k)!; all.push({ at: time.now, value: structuredClone(v) }); } });
  const S = [party(words, server(), clock), party(words, server(), clock), party(words, server(), clock)], made = (await S[0].open(mate(0), { kind: "find", count: 10 }))!, code = made.code; time.now += 5_000;
  for (let n = 1; n < 7; n++) assert.equal(typeof await S[n % 3].join(code, mate(n)), "object"); // six in the same moment, on three servers
  for (let s = 0; s < 12; s++) { time.now += 1_000; for (let n = 0; n < 7; n++) { const v = (await S[n % 3].look(code, id(n)))!; if (!v.here) await S[n % 3].join(code, mate(n)); } } // a phone that is missing sits down again (lib/useParty.ts)
  for (const x of S) assert.equal((await x.look(code, id(0), { full: true }))!.crew!.length, 7);
  const r = (await S[0].begin(code, id(0)) as View).round!; time.now = r.at + 200; for (let i = 0; i < 10; i++) {
    const right = new Map<number, number>(); for (let n = 0; n < 7; n++) { time.now += 100; await S[(n + i) % 3].pick(code, id(n), 1, i, n % 4, 200); }
    time.now += LAG + 1_000; const v = await Promise.all(S.map((x) => x.look(code, id(1), { full: true }))); for (const x of v) { assert.equal(x!.round!.right.length, i + 1, `question ${i} is closed everywhere`); assert.deepEqual(x!.round!.closes, v[0]!.round!.closes); assert.deepEqual(x!.round!.table, v[0]!.round!.table); } time.now = v[0]!.round!.closes[i] + SHOWN + 100;
  }
  time.now += 3_000; const end = await Promise.all(S.map((x) => x.look(code, id(1), { full: true }))); for (const x of end) { assert.equal(x!.round!.mine.length, 10); assert.equal(x!.round!.table!.reduce((n, l) => n + l.hits, 0), end[0]!.round!.table!.reduce((n, l) => n + l.hits, 0)); }
});
test("a group game counts as a game, and lucky guesses lift nobody", () => {
  const all = (n: number, right: number, sort?: Sort) => Array.from({ length: n }, (_, i) => ({ word: `w${i}`, right: i < right, sort })); for (const x of [all(10, 5, "truth"), all(20, 5)]) assert.ok(known(x) < 1e-9); assert.equal(known(all(10, 10, "truth")), 1); assert.equal(known([]), 0);
  const fight = { id: "482915-1", user: "", name: "x", look: "personDoppi" as const, photo: 0, mine: 900, theirs: 700, won: true, at: 1_790_000_000_000, how: "party" as const }, p = battled(empty, fight, all(10, 5, "truth"), "mix"), q = battled(p, fight, all(10, 10, "truth"), "mix"); assert.equal(p.games, 1); assert.equal(p.won, 1); assert.ok(p.arena.stars > 0); assert.ok(p.arena.words < empty.arena.words, "half of true and false is what a coin finds"); assert.equal(q, p, "once");
});
test("the page, the address and the phone agree on the version, and the way in stands on the page of Word Battle", () => {
  const read = (f: string) => readFileSync(f, "utf8"); assert.match(read("app/api/party/route.ts"), /a\.v !== CROWD && a\.do !== "leave"\) return no\("old", 409\)/); assert.match(read("lib/useParty.ts"), /\{ v: CROWD, do: /); assert.equal(read("components/BattleHome.tsx").match(/\/battle\?go=party/g)?.length, 2); assert.match(read("lib/share.ts"), /battle\?room=/);
});
