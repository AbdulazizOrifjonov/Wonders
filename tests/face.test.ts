// The teachers with a human face: the lips follow the letters, and everything the engine needs lies where it should.
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { test } from "node:test";
import { FACE, REST_FACE } from "../lib/face-mood.ts";
import { along, field, net, pictureOf } from "../lib/face.ts";
import FACES_DATA from "../lib/faces.json" with { type: "json" };
import { MOODS } from "../lib/mood.ts";
import { FACES, isFace, person, PEOPLE, TEACHERS, type Who } from "../lib/readers.ts";
import { lips, opening } from "../lib/speech.ts";
import { ui } from "../lib/ui.ts";

const at = (text: string, i: number) => { const l = lips(text, 10); l.sync(i, 0); return l.at(0); };
test("every sound has the shape a mouth gives it", () => {
  for (const c of "mbpМБП") assert.equal(at(`a${c}a`, 1).shut, 1, `${c} closes the lips`);
  for (const c of "fvФВ") assert.equal(at(`a${c}a`, 1).bite, 1, `${c}: the lower lip meets the teeth`);
  assert.ok(at("a", 0).open > at("e", 0).open && at("e", 0).open > at("i", 0).open); assert.ok(at("i", 0).wide > 0.8 && at("u", 0).round === 1 && at("a", 0).round < 0.1);
  for (const [text, i] of [["o'", 0], ["o‘", 0], ["oʻ", 1], ["oo", 1], ["у", 0]] as const) assert.ok(at(text, i).round > 0.9, text);
  assert.deepEqual({ ...at("shu", 0), index: 0 }, { ...at("shu", 1), index: 0 }); assert.equal(at("phone", 0).bite, 1); assert.equal(at("uphill", 1).bite, 1); // "ph" is one sound
  assert.equal(at("ona, uka", 3).open, 0); // a pause closes the mouth
});
test("the net is whole: every triangle has its points and nothing is lost in the reckoning", () => {
  assert.deepEqual(Object.keys(FACES_DATA).sort(), [...FACES].sort());
  for (const name of FACES) {
    assert.ok(isFace(name)); for (const p of pictureOf(name)) { const file = `public${p.split("?")[0]}`; assert.ok(existsSync(file), file); assert.ok(statSync(file).size < 80_000, "a phone reads it at once"); }
    const n = net(FACES_DATA[name] as never); assert.ok(n.points.every(Number.isFinite)); assert.ok(Math.max(...n.faces) < n.points.length / 11 && n.points.length / 11 < 65_536);
    let next = 0; for (const [from, count] of Object.values(n.parts)) { assert.equal(from, next); assert.equal(count % 3, 0); next += count; } assert.equal(next, n.faces.length); assert.ok(n.jaw > n.shut && n.gum < n.shut);
  }
});
test("points lie evenly along a line, and the skin goes exactly where its marks go", () => {
  assert.deepEqual(along([0, 0, 10, 0], 5).map((p) => p[0]), [0, 2, 4, 6, 8, 10]);
  const f = field([[400, 400], [600, 400], [500, 600], [500, 480]], [[0], [0], [0], [10]]); assert.ok(Math.abs(f(500, 480)[0] - 10) < 0.6); assert.ok(Math.abs(f(400, 400)[0]) < 0.6);
});
test("a teacher speaks with the voice of a girl or a boy as they look, feels everything and has a name", () => {
  for (const m of MOODS) assert.deepEqual(Object.keys(FACE[m]).sort(), Object.keys(REST_FACE).sort());
  assert.ok(FACE.happy.smile > FACE.calm.smile && FACE.sorry.smile < 0 && FACE.wow.big > 0.5 && FACE.wink.wink === 1);
  for (const sex of Object.values(TEACHERS)) assert.equal((Object.keys(PEOPLE) as Who[]).filter((w) => person(w).sex === sex).length, 3);
  for (const l of ["uz", "ru", "en"] as const) for (const k of ["botGirl", "botBoy", "faceGirl", "faceBoy"] as const) assert.ok(ui(l)[k]);
});
test("the lips close at m, b and p however loud the voice is, and a pause leaves no open mouth", () => {
  for (const loud of [0.4, 1]) for (const c of "mbp") assert.equal(opening(at(`a${c}a`, 1), loud), 0);
  assert.ok(opening(at("a", 0), 1) === 1 && opening(at("a", 0), 0.5) > 0.5); assert.ok(opening(at("s", 0), 1) < 0.35); assert.ok(opening(at("ha, ha", 2), 1) <= 0.1); assert.equal(opening(at("a", 0), 0), 0);
});
