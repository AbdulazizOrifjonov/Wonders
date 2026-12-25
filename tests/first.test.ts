import assert from "node:assert/strict";
import { test } from "node:test";
import { username } from "../lib/arena.ts";
import { greets, handle, newcomer } from "../lib/first.ts";
import { empty } from "../lib/progress.ts";

test("only somebody who has done nothing yet is a newcomer, so an update never greets anybody anew", () => {
  assert.equal(newcomer(empty, null), true); assert.equal(newcomer(empty, "ali_01"), false);
  const word = { word: "book", uz: "kitob", ru: "книга" };
  for (const some of [{ name: "Ali" }, { saved: [word] }, { recent: ["book"] }, { games: 1 }, { days: { "2026-12-25": 3 } }, { groups: [{ name: "x", words: [] }] }]) assert.equal(newcomer({ ...empty, ...some }, null), false, JSON.stringify(some));
  assert.equal(greets(empty, null), false, "where nothing can be remembered, nobody is asked at every opening");
});
test("a username is proposed from the name", () => {
  assert.deepEqual(["Jasur Rahimov", "Жасур Қодиров", "O'g'iloy G'aniyeva", "Li", "", "Abdulazizbek Orifjonovich", "5 ali vali"].map(handle), ["jasur_rahimov", "jasur_qodirov", "ogiloy_ganiyeva", "", "", "abdulazizbek", "ali_vali"]);
  for (const n of ["Jasur Rahimov", "Шахноза Юсупова", "Zoë Müller", "Abdulazizbek Orifjonovich"]) assert.ok(username(handle(n)), n);
});
