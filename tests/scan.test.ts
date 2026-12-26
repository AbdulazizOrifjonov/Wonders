import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { search } from "../lib/dictionary.ts";
import { gloss, PAST, PHRASES } from "../lib/gloss.ts";
import { LOOKS } from "../lib/looks.ts";
import { answer, badges, empty, join, longest, makeGroup, MAX_NAME, parse, pickLook, type Progress } from "../lib/progress.ts";
import { fileOf } from "../lib/art.ts";
import { MAX_SCAN, scan } from "../lib/scan.ts";

const own = (text: string, word: string) => gloss(text).find((p) => p.text.toLowerCase() === word);
test("a list with translations keeps the translations of the book", () => {
  const { words } = scan("boarding pass - chiqish taloni\nluggage - yuk\nto arrive - yetib kelmoq"), get = (w: string) => words.find((x) => x.word === w);
  assert.match(get("boarding pass")!.uz, /chiqish taloni/); assert.ok(get("luggage")!.uz); assert.ok(get("arrive")!.uz);
});
test("words are found in English, Uzbek and Russian text, each once, without the smallest words", () => {
  for (const [text, word] of [["The teacher opened the window. The window was old.", "window"], ["O'qituvchi derazani ochdi", "window"], ["Учитель открыл окно", "window"]]) {
    const { words } = scan(text); assert.equal(words.filter((w) => w.word === word).length, 1, text); assert.ok(!words.some((w) => ["the", "a", "was", "be"].includes(w.word)), text); assert.ok(words.every((w) => w.uz || w.ru));
  }
});
test("noise from a bad photo gives no words, and a huge text is survived", () => {
  assert.equal(scan("").words.length, 0); assert.equal(scan("|| ~~ 12 ;; %% xqzv jjkw").words.filter((w) => w.sure).length, 0);
  assert.deepEqual(scan("window ".repeat(Math.floor(MAX_SCAN / 7))).words.map((w) => w.word), ["window"]);
});
test("past forms that look like other words are read as the verb, unless they name a thing", () => {
  assert.equal(own("I saw him", "saw")?.word, "see"); assert.notEqual(own("Give me the saw", "saw")?.word, "see"); assert.equal(own("She left early", "left")?.word, "leave"); assert.notEqual(own("Turn left here", "left")?.word, "leave");
  assert.ok(Object.values(PAST).every((v) => /^[a-z]+$/.test(v))); assert.ok(Object.values(PHRASES).every(([uz, ru]) => uz && /[а-яё]/i.test(ru)));
});
test("a chosen search language is kept to", () => {
  assert.ok(search("book", 10, "en").every((h) => h.lang === "en")); assert.equal(search("kitob", 5, "uz")[0].word, "book"); assert.ok(search("книга", 5, "ru").some((h) => h.word === "book")); assert.equal(search("kitob", 5, "ru").length, 0);
});
test("a group made from a picture gets a free name and each word once", () => {
  const w = { word: "book", uz: "kitob", ru: "книга" }, one = makeGroup(empty, "Rasm 23.12", [w, w]), two = makeGroup(one.next, "Rasm 23.12", [w]);
  assert.deepEqual([one.name, two.name, one.next.groups[0].words.length], ["Rasm 23.12", "Rasm 23.12 2", 1]); assert.equal(empty.groups.length, 0);
});
test("name and figure are kept, damaged ones are put right", () => {
  const back = parse(JSON.stringify({ ...pickLook(empty, "personScarf"), name: "Lola" })); assert.deepEqual([back.name, back.look], ["Lola", "personScarf"]);
  assert.equal(parse(JSON.stringify({ look: "person" })).look, "personDoppi", "nobody had chosen the one who stood there before"); assert.equal(parse(JSON.stringify(empty)).picked, false); const hoodie = parse(JSON.stringify(pickLook(empty, "person"))); assert.equal(hoodie.look, "person", "now somebody has");
  assert.equal(join({ ...empty, name: "A" }, hoodie).look, "person", "a choice made on another phone is not lost");
  const bad = parse(JSON.stringify({ name: 5, look: "../x" })); assert.deepEqual([bad.name, bad.look, bad.picked], ["", "personDoppi", false]); assert.equal(parse(JSON.stringify({ name: "x".repeat(99) })).name.length, MAX_NAME);
  assert.equal(LOOKS.length, 18, "all the figures of the picture"); for (const l of LOOKS) for (const dir of ["", "160/", "640/", "960/"]) assert.ok(existsSync(`public/3d/${dir}${fileOf(l)}`), l);
});
test("awards follow the work and a missed day does not take one away", () => {
  const now = new Date(2026, 11, 23, 15).getTime(), days = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((d) => [`2026-11-0${d}`, 3])), p: Progress = { ...empty, days };
  assert.equal(longest(p, now), 7); assert.equal(badges(p, now).find((b) => b.id === "week")!.done, true); assert.equal(badges(empty, now).some((b) => b.done), false);
  assert.equal(badges(answer(empty, "book", true, now), now).find((b) => b.id === "first")!.done, true); assert.ok(badges(p, now).every((b) => b.have <= b.need));
});
