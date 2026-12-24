import assert from "node:assert/strict";
import test from "node:test";
import type { Piece } from "../scripts/ear.ts";
import { known, tidy } from "../lib/mixed.ts";
import { choose, doubtful, gaps, wordsOf } from "../lib/tongues.ts";

/** "Hello, hov ari you." as pieces of the ear: one word every 0.4 s, each as sure as told. */
const said = (text: string, sure = -0.05, from = 0.3): Piece[] => text.split(" ").flatMap((w, i): Piece[] => [["▁", from + i * 0.4, sure], [w.slice(0, 2), from + i * 0.4 + 0.02, sure], ...(w.length > 2 ? [[w.slice(2), from + i * 0.4 + 0.1, sure] as Piece] : [])]);
const write = (a: Piece[], ...more: Piece[][]) => tidy(choose([a, ...more], known));
test("pieces become words with their place and certainty", () => {
  const w = wordsOf([["▁Hel", 0.2, -0.4], ["lo", 0.3, -0.1], [",", 0.5, -3], ["▁", 0.6, 0], ["dunyo", 0.7, -0.2]]); assert.deepEqual(w.map((x) => x.text), ["Hello,", "dunyo"]);
  assert.ok(Math.abs(w[0].sure + 0.28) < 0.001); assert.equal(w[1].at, 0.7);
});
test("where two hearings differ the surer and better known words win", () => {
  assert.equal(write(said("Hello, hov ari you.", -0.4), said("Hello, how are you?", -0.2)), "Hello, how are you?");
  assert.equal(write(said("Tank yo somuch, ustoz.", -0.4), said("Thank you so much, ustoz.", -0.2)), "Thank you so much, ustoz.");
  assert.equal(write(said("Bugun men universityga boraman, keyin до свидания deymiz.", -0.1), said("Bugun men university ga boraman, keyin do свидания deymiz.", -0.2)), "Bugun men universityga boraman, keyin до свидания deymiz."); // a clear phrase is not spoilt
  assert.equal(write(said("1, 2, 3.", -0.3), said("Bir, ikki, uch.", -0.1)), "1, 2, 3."); assert.equal(write([], said("Book.", -0.3)), "Book.");
});
test("only an unclear phrase is listened to again", () => {
  for (const s of ["Menga хорошо degan so'zning tarjimasi kerak.", "Bugun meetingga boraman.", "Could you please help me?", "Мне нужно подготовиться к экзамену."]) assert.equal(doubtful(said(s), known), false, s);
  assert.equal(doubtful(said("Hello, hov ari you."), known), true); assert.equal(doubtful(said("Bugun havo yaxshi", -0.9), known), true); assert.equal(doubtful([], known), true);
});
test("every word gets the spelling of its own language", () => {
  for (const [heard, want] of [["Kello.", "Hello."], ["Рахмат.", "Rahmat."], ["Коча.", "Ko'cha."], ["Dost", "Do'st"], ["Korochi, men tushunmadim.", "Короче, men tushunmadim."], ["Апли.", "Apple."], ["Menga present perfect kerak.", "Menga Present Perfect kerak."], ["Привет, как дела?", "Привет, как дела?"], ["Men Toshkentda yashayman.", "Men Toshkentda yashayman."], ["Hello, minami is Aziz.", "Hello, my name is Aziz."], ["Beltful degan so'z nima degani?", "Beautiful degan so'z nima degani?"], ["Minam bor.", "Minam bor."], ["Bugun meeting ga boraman.", "Bugun meetingga boraman."]]) assert.equal(write(said(heard, -0.4)), want);
  assert.equal(tidy(wordsOf(said("Hello.")), false), "Hello");
});
test("numbers: phones in groups, thousands apart", () => {
  assert.equal(write(said("Telefon raqamim 901, 123, 45, 67.")), "Telefon raqamim 91 123 45 67."); assert.equal(write(said("raqamim: 90, 123, 45, 67.")), "Raqamim: 90 123 45 67."); assert.equal(write(said("Narxi 250 000 so'm, chegirma 15%.")).replace(/\u00a0/g, " "), "Narxi 250 000 so'm, chegirma 15%.");
});
test("the parts of a long sentence are joined without a full stop in the middle", () => {
  const w = (s: string) => wordsOf(said(s)); assert.equal(tidy(w("Bugun men maktabga bordim."), true, { on: true }), "Bugun men maktabga bordim"); assert.equal(tidy(w("Keyin uyga qaytdim."), true, { middle: true }), "keyin uyga qaytdim."); assert.equal(tidy(w("Ilhomjon ham keldi"), true, { middle: true }), "Ilhomjon ham keldi.");
});
test("a voice without words is noticed, silence is not", () => {
  const sound = Int16Array.from({ length: 48_000 }, (_, i) => (i > 4000 && i < 40_000 ? 5000 * Math.sin(i / 8) : 0)), words = wordsOf([["Bu", 0.3, -0.1], ["▁degan", 1.6, -0.1], ["▁so'z", 2.1, -0.1]]);
  const [g, ...rest] = gaps(words, sound); assert.equal(rest.length, 0); assert.ok(g[0] > 0.3 && g[0] < 0.6 && g[1] > 1.5 && g[1] < 1.8); assert.equal(gaps(wordsOf([["В", 0.1, -0.1], ["▁2026", 0.3, -0.1], ["▁году", 1.6, -0.1], ["▁было", 2.1, -0.1]]), sound).length, 0); assert.equal(gaps(words, sound.map((v, i) => (i > 8000 && i < 25_000 ? 0 : v))).length, 0);
});
