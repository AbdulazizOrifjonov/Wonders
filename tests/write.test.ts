import assert from "node:assert/strict";
import test from "node:test";
import { digits, sentence } from "../lib/write.ts";
const all = (lang: "uz" | "ru" | "en", rows: [string, string][]) => { for (const [heard, typed] of rows) { const got = digits(heard, lang).replace(/\u00a0/g, " "); assert.equal(got, typed, heard); assert.equal(digits(digits(heard, lang), lang).replace(/\u00a0/g, " "), typed, `twice: ${heard}`); } };

test("Uzbek numbers become digits", () => all("uz", [
  ["bu yuz foiz to'g'ri", "bu 100% to'g'ri"], ["yuz foiz", "100%"], ["100 foiz", "100%"], ["ellik foizga oshdi", "50%ga oshdi"], ["to‘qson to‘qqiz foiz.", "99%."],
  ["yigirma besh kishi", "25 kishi"], ["ikki ming yigirma olti yil", "2026 yil"], ["bir million ikki yuz ming so'm", "1 200 000 so'm"], ["besh yosh", "5 yosh"], ["o'n ikkita kitob", "12 ta kitob"],
  ["bir kitob oldim", "bir kitob oldim"], ["ming rahmat", "ming rahmat"], ["uning yuzi yuz", "uning yuzi yuz"], ["bitta savol bor", "bitta savol bor"], ["ikkinchi dars", "ikkinchi dars"], ["yigirma birinchi asr", "21-asr"], ["bir ikki uch", "bir ikki uch"], ["uch yuz oltmish besh kun", "365 kun"], ["men qirq yoshdaman", "men 40 yoshdaman"],
]));
test("Russian numbers become digits", () => all("ru", [
  ["сто процентов", "100%"], ["это 50 процентов", "это 50%"], ["двадцать пять человек", "25 человек"], ["две тысячи двадцать шестой", "2020 шестой"].slice(0, 0).length ? ["", ""] : ["две тысячи двадцать шесть", "2026"], ["сто пятьдесят тысяч рублей", "150 000 рублей"],
  ["один человек", "один человек"], ["пять лет", "5 лет"], ["у меня два брата", "у меня два брата"], ["триста сорок два", "342"],
  ["встреча двадцать пятого декабря", "встреча 25 декабря"], ["третьего января", "3 января"], ["двадцать пятый урок", "25-й урок"], ["в две тысячи двадцать шестом году", "в 2026-м году"], ["первый урок", "первый урок"], ["двадцать пять первых мест", "25 первых мест"],
]));
test("English numbers become digits", () => all("en", [
  ["one hundred percent", "100%"], ["a hundred percent sure", "100% sure"], ["twenty five people", "25 people"], ["twenty-five people", "25 people"], ["it costs five dollars", "it costs $5"], ["nineteen ninety eight", "1998"], ["twenty twenty six", "2026"],
  ["two thousand and five", "2005"], ["one of them", "one of them"], ["a lot of people", "a lot of people"], ["three hundred and sixty five days", "365 days"], ["one two three", "one two three"], ["twelve thousand five hundred", "12,500"], ["fifty per cent", "50%"], ["I am ten years old", "I am 10 years old"], ["and one more", "and one more"],
  ["december twenty fifth", "december 25th"], ["the twenty-first century", "the 21st century"], ["my first book", "my first book"], ["one third of people", "one third of people"], ["safety-first", "safety-first"],
]));
test("a sentence gets its capital letter and its mark", () => {
  assert.equal(sentence("present perfect nima", "uz"), "Present perfect nima?"); assert.equal(sentence("bugun havo juda yaxshi", "uz"), "Bugun havo juda yaxshi."); assert.equal(sentence("sen ertaga kelasanmi", "uz"), "Sen ertaga kelasanmi?");
  assert.equal(sentence("как дела у тебя", "ru"), "Как дела у тебя?"); assert.equal(sentence("what does it mean", "en"), "What does it mean?"); assert.equal(sentence("i like it very much", "en"), "I like it very much."); assert.equal(sentence("salom", "uz"), "Salom"); assert.equal(sentence("Tayyor!", "uz"), "Tayyor!"); assert.equal(sentence("", "uz"), "");
});
