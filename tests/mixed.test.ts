import assert from "node:assert/strict";
import test from "node:test";
import { mixed, typed } from "../lib/mixed.ts";
test("English words inside Uzbek get their own spelling", () => {
  for (const [heard, want] of [["yuniversiti so'zi nima degani", "University so'zi nima degani?"], ["prezent perfekt nima", "Present Perfect nima?"], ["past simpl bilan prezent kontinius farqi", "Past Simple bilan Present Continuous farqi."], ["vikendda nima qilasan", "Weekendda nima qilasan?"], ["homvork yuz foiz tayyor", "Homework 100% tayyor."], ["bugun gramarni o'rganamiz", "Bugun grammarni o'rganamiz."]]) assert.equal(typed(heard, "uz"), want);
});
test("Russian words are written in Cyrillic, English ones in Latin", () => {
  assert.equal(typed("xorosho degan so'z kerak", "uz"), "Хорошо degan so'z kerak."); assert.equal(mixed("kak dela aytib bering", "uz"), "как дела aytib bering"); assert.equal(mixed("spasiba katta rahmat", "uz"), "спасибо katta rahmat");
  assert.equal(mixed("слово юниверсити", "ru"), "слово university"); assert.equal(mixed("объясни паст симпл и презент перфект", "ru"), "объясни Past Simple и Present Perfect");
});
test("ordinary speech stays as it was", () => {
  for (const s of ["bekor qilib eslatishni so'radim", "kompyuterda ishlayman va telefonim buzildi", "ingliz tilini o'rganyapman", "menejer ofisda", "rostini aytsam bunday bo'lishini kutmagandim", "chiroyli kitoblarimizdan birini oldim", "premium tarifni tanladim", "tirik qoldi"]) assert.equal(mixed(s, "uz"), s);
  for (const s of ["я люблю программирование", "в конце концов пришёл", "мне подарили хороший презент", "этот учебник видно издалека"]) assert.equal(mixed(s, "ru"), s);
  assert.equal(mixed("i went to school", "en"), "i went to school");
});
test("English names and the word I get their capitals", () => {
  assert.equal(typed("last monday i was learning english in london", "en"), "Last Monday I was learning English in London."); assert.equal(typed("i think i'm ready for ielts", "en"), "I think I'm ready for IELTS."); assert.equal(typed("bugun english dars bor", "uz").includes("Bugun"), true);
});
