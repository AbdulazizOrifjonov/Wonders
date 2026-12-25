import assert from "node:assert/strict";
import { test } from "node:test";
import { begins, press, state, username, type Side } from "../lib/arena.ts";
import { fileOf } from "../lib/art.ts";
import { CAST, CAST_IDS, castOf, castPerson, isCast, someone } from "../lib/cast.ts";
import { existsSync } from "node:fs";
import { mind, plan } from "../lib/rival.ts";
import { played, start, type Arena } from "../lib/stars.ts";

/** The same dice every time, so the numbers below do not change from run to run. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** One whole game by the rules of lib/arena.ts between a learner who finds `skill` of the words in about `pace` milliseconds, and an AI player. */
function game(a: Arena, skill: number, pace: number, count: number, random: () => number, quick = 1) {
  const sides: [Side, Side] = [{ joined: 0, start: 0, picks: [] }, { joined: 0, picks: [] }], m = mind(a, "mix", quick, random); let now = begins(...sides), hits = 0, time = 0;
  for (let i = 0; i < count; i++) {
    let s = state(count, sides[0], sides[1], now); while (s.phase !== "ask") { now = s.until; s = state(count, sides[0], sides[1], now); if (s.phase === "over") throw new Error("ended early"); }
    const firsts = s.firsts, it = plan(m, count, i, sides, firsts, random), good = random() < skill, took = Math.min(9_500, pace * (0.6 + random() * 0.8)), acts = [[0, good, took], [1, it.right, it.wait]] as [0 | 1, boolean, number][];
    for (const [who, right, wait] of acts.sort((x, y) => x[2] - y[2])) { const p = press(count, sides, who, i, 0, right, wait, s.opens + wait); if (p) { sides[who].picks.push(p); if (who === 0 && right) { hits++; time += wait; } } }
    now = state(count, sides[0], sides[1], s.opens + 10_001).phase === "ask" ? s.opens + 10_001 : s.opens + Math.max(took, it.wait) + 1;
  }
  const end = state(count, sides[0], sides[1], now + 60_000); return { end, right: hits, pace: hits ? time / hits : undefined };
}

test("an AI player is about as good as the learner: both win, whoever the learner is", () => {
  for (const [skill, pace, count] of [[0.3, 6_000, 10], [0.5, 4_000, 10], [0.65, 2_800, 20], [0.8, 1_800, 10], [0.92, 1_300, 30], [0.99, 1_100, 10]]) {
    const random = dice(skill * 1000 + count); let a = start, won = 0, lost = 0, run = 0, most = 0; const GAMES = 240, margins: number[] = [];
    for (let n = 0; n < GAMES; n++) {
      const g = game(a, skill, pace, count, random), w = g.end.winner; won += Number(w === 0); lost += Number(w === 1); run = w === 1 ? run + 1 : 0; most = Math.max(most, run); margins.push(Math.abs(g.end.score[0] - g.end.score[1]) / (count * 15));
      a = played(a, { won: w === 0 ? 1 : w === null ? 0.5 : 0, right: g.right, count, level: "mix", how: "bot", at: n * 1000, pace: g.pace }).arena;
    }
    const text = `skill ${skill}, ${pace} ms, ${count} words: won ${won}, lost ${lost} of ${GAMES}, at most ${most} lost in a row, median distance ${margins.sort((x, y) => x - y)[GAMES / 2].toFixed(2)}`; if (process.env.SHOW) console.log(text);
    assert.ok(won > GAMES * 0.32 && won < GAMES * 0.68 && lost > GAMES * 0.28, text); assert.ok(most <= 7, text);
  }
});
test("ten players, five and five, whose names nobody can ever take", () => {
  assert.equal(CAST_IDS.length, 10); assert.equal(new Set(CAST_IDS.map((id) => CAST[id].user)).size, 10); assert.deepEqual([CAST_IDS.slice(0, 5), CAST_IDS.slice(5)], [["jasur", "sardor", "temur", "bekzod", "islom"], ["malika", "nilufar", "zilola", "shahnoza", "kamola"]]);
  for (const id of CAST_IDS) { assert.equal(username(CAST[id].user), null, `${CAST[id].user} would keep a person from it`); assert.equal(castOf(CAST[id].user), id); assert.ok(existsSync(`public/3d/${fileOf(id)}`), id); const p = castPerson(id, { words: 2_000, level: 3 }, 1); assert.ok(p.card.words > 1_600 && p.card.words < 2_400 && p.card.won < p.card.games, id); }
  assert.ok(!isCast("toString") && !isCast("person") && castOf("jasur") === null); const met = CAST_IDS.slice(0, 5).map((id) => CAST[id].user); for (let i = 0; i < 40; i++) assert.ok(!met.includes(CAST[someone(met)].user));
});
