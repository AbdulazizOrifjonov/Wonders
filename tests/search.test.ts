import assert from "node:assert/strict";
import test from "node:test";
import { answer, bases, brief, entries, exact, knows, pieces, search, suggest } from "../lib/dictionary.ts";
import { norm, queryLangs, uzToLatin } from "../lib/text.ts";
import { distance, speller, stems } from "../lib/stems.ts";

test("spelling rules match the dictionary build", () => {
  for (const mark of "'\u2019\u2018\u02bb\u02bc`\u00b4") assert.equal(norm(`O${mark}qituvchi`), "o'qituvchi");
  assert.equal(norm("кни\u0301га Ёлка"), "книга елка");
  assert.deepEqual([queryLangs("book"), queryLangs("книга"), queryLangs("ўқитувчи")], [["en", "uz"], ["ru", "uz"], ["uz"]]);
  assert.deepEqual(["китоб", "ўқитувчи", "поезд"].map(uzToLatin), ["kitob", "o'qituvchi", "poyezd"]);
});
test("one word is found from four spellings", () => {
  for (const q of ["book", " BOOK ", "kitob", "китоб", "книга"]) assert.equal(search(q)[0]?.word, "book", q);
});
test("curly apostrophe, blank and odd input", () => {
  assert.equal(search("do\u2018st")[0].word, "friend");
  for (const q of ["", "   ", "%", "'; DROP TABLE entry;--", "zzzzqq"]) assert.deepEqual(search(q), [], q);
});
test("a short query finds the exact word first and keeps its beginnings", () => {
  const hits = search("bo", 50);
  assert.ok(hits.length > 1 && hits.every((h) => h.matched.toLowerCase().startsWith("bo")), JSON.stringify(hits.slice(0, 3)));
  assert.equal(search("go")[0].word, "go");
});
test("a word page holds every part of speech", () => {
  assert.deepEqual([...new Set(entries("Break").map((e) => e.pos))].sort(), ["noun", "verb"]);
  assert.deepEqual(entries("nosuchword"), []);
});
test("changed words lead to the dictionary word in three languages", () => {
  for (const [q, word] of [["books", "book"], ["went", "go"], ["children", "child"], ["mice", "mouse"], ["studied", "study"], ["gloves", "glove"],
    ["kitoblar", "book"], ["kitobimni", "book"], ["yuragim", "heart"], ["boraman", "go"], ["o'qiyapman", "read"], ["китоблар", "book"],
    ["книги", "book"], ["красивая", "beautiful"], ["читаю", "read"], ["мыши", "mouse"]]) {
    const words = search(q, 8).map((h) => h.word); assert.ok(words.includes(word), `${q}: ${words}`);
  }
  assert.equal(search("went")[0].word, "go"); assert.equal(search("mice")[0].word, "mouse"); assert.equal(search("better")[0].word, "better");
  for (const w of ["book", "beach", "blood", "pen", "mine"]) assert.deepEqual(bases(w), [], w);
  assert.deepEqual(bases("left"), ["leave"]);
  assert.deepEqual(bases("nosuchword"), []);
  assert.ok(stems("kitoblarimda", "uz").includes("kitob"));
});
test("a misspelled word gets a suggestion, nonsense does not", () => {
  assert.deepEqual([distance("book", "book", 2), distance("freind", "friend", 2), distance("cat", "elephant", 2)], [0, 1, 3]);
  for (const [q, word] of [["freind", "friend"], ["beutiful", "beautiful"], ["recieve", "receive"], ["maktabb", "maktab"], ["книгаа", "книга"]]) assert.ok(suggest(q).includes(word), `${q}: ${suggest(q)}`);
  for (const q of ["", " ", "zzzzqqqq", "%"]) assert.deepEqual(suggest(q), [], q);
});
test("a misspelled word shows the results of the right one at once, and says so", () => {
  for (const [q, right, word] of [["beatiful", "beautiful", "beautiful"], ["tommorow", "tomorrow", "tomorrow"], ["restaraunt", "restaurant", "restaurant"], ["wich", "which", "which"], ["dost", "do'st", "friend"], ["gosht", "go'sht", "meat"], ["hayr", "xayr", "bye"], ["oquvchi", "o'quvchi", "student"], ["uqituvchi", "o'qituvchi", "teacher"], ["yaxwi", "yaxshi", "good"], ["хорощо", "хорошо", "well"]] as const) {
    const a = answer(q, undefined, "uz"); assert.equal(a.fixed, right, q); assert.ok(a.hits.slice(0, 5).some((h) => h.word === word), `${q}: ${a.hits.slice(0, 5).map((h) => h.word)}`); }
  for (const q of ["book", "kitoblarim", "went", "beauti", "tomor", "ёлка", "ot", "Cristiano Ronaldo", "zzzzqqqq", ""]) assert.equal(answer(q, undefined, "uz").fixed, undefined, q); // right words, and words that are still being typed
  const rare = answer("calender", undefined, "uz"); assert.ok(!rare.fixed && rare.hits[0].word === "calender" && rare.near.includes("calendar")); // it is a word, but hardly the one that was meant
  const near = speller(["xayr", "hair", "o'qituvchi"]); assert.deepEqual(near("hayr", 1).sort((a, b) => a.d - b.d).map((x) => x.at), [0, 1]); assert.equal(near("oqituvchi", 1)[0].d, 0.25);
});
test("the forms of Uzbek and Russian words lead to the word itself", () => {
  for (const [q, word] of [["uyimizda", "house"], ["chiroyliroq", "beautiful"], ["kelmadi", "come"], ["yozilgan", "write"], ["bormayapman", "go"], ["o'qiyotgan", "read"], ["singlim", "sister"], ["shahrimizda", "city"], ["детей", "child"], ["пошла", "go"], ["людям", "people"], ["хочешь", "want"]] as const) assert.ok(answer(q, undefined, "uz").hits.slice(0, 5).some((h) => h.word === word), `${q}: ${answer(q, undefined, "uz").hits.slice(0, 5).map((h) => h.word)}`);
});
test("the most usual words of English begin with their most usual meaning", () => {
  for (const [q, uz] of [["is", "bo'lmoq"], ["am", "bo'lmoq"], ["have", "ega bo'lmoq"], ["has", "ega bo'lmoq"], ["can", "qila olmoq"], ["will", "-adi (kelasi zamon)"], ["do", "qilmoq"], ["does", "qilmoq"], ["birthday", "tug'ilgan kun"], ["maths", "matematika"], ["shoulder", "yelka"], ["turn on", "yoqmoq"], ["still", "hali ham"], ["wake", "uyg'onmoq"]] as const) assert.equal(answer(q, undefined, "uz").hits[0].uz[0], uz, q);
});
test("results can show one language only: English meanings are there, own translations go first", () => {
  const hits = search("bo", 30, undefined, "uz"), at = (h: { uz: string[] }) => Number(!h.uz.length), rest = hits.filter((h) => h.matched.toLowerCase() !== "bo").map(at);
  assert.deepEqual(rest, [...rest].sort()); assert.ok(search("book")[0].gloss, "an English meaning");
  assert.ok(hits.every((h) => (h.gloss ?? "").length <= 110));
});
test("everyday words show only their best translations, and always the one that was looked for", () => {
  for (const [word, pos] of [["bag", "noun"], ["face", "noun"], ["hot", "adjective"]] as const) { const e = entries(word).find((x) => x.pos === pos)!; assert.ok(e.ru.length > 0 && e.ru.length <= 3, word); }
  assert.ok(entries("go").find((x) => x.pos === "verb")!.ru.length <= 4);
  const hit = search("коробочка", 10).find((h) => h.word === "box"); assert.ok(hit?.ru.includes("коробочка") && !entries("box").some((e) => e.ru.includes("коробочка")));
});
test("months, countries, everyday verbs and British spellings are found in all three languages", () => {
  for (const [q, word] of [["yanvar", "January"], ["\u0444\u0435\u0432\u0440\u0430\u043b\u044c", "February"], ["dekabr", "December"], ["O'zbekiston", "Uzbekistan"], ["o\u02bbzbekiston", "Uzbekistan"], ["\u040e\u0437\u0431\u0435\u043a\u0438\u0441\u0442\u043e\u043d", "Uzbekistan"], ["\u0420\u043e\u0441\u0441\u0438\u044f", "Russia"], ["Toshkent", "Tashkent"], ["imtihon", "exam"], ["ha", "yes"], ["\u0434\u0430", "yes"], ["recognised", "recognize"], ["apologise", "apologize"], ["organisation", "organization"]]) assert.ok(exact(q, 8).some((h) => h.word === word), `${q}: ${exact(q, 8).map((h) => h.word)}`);
  for (const w of ["give up", "take off", "depend on", "a lot of", "must", "should", "yes", "exam", "January", "China", "Turkey"]) assert.ok(exact(w, 8).some((h) => h.uz.length && h.ru.length), w);
  assert.ok(exact("exercise", 3)[0].word === "exercise" && exact("wise", 3)[0].word === "wise");
});
test("a phrase that is not in the dictionary is answered with its own pieces", () => {
  const words = (q: string) => pieces(q).map((h) => h.word);
  assert.ok(words("my book").includes("my") && words("my book").includes("book")); assert.ok(words("a lot of people")[0] === "a lot of" && words("a lot of people").some((w) => w === "people" || w === "person"));
  assert.ok(words("\u0445\u043e\u0440\u043e\u0448\u0430\u044f \u043a\u043d\u0438\u0433\u0430").includes("book")); assert.ok(words("maktabga yozmoq").includes("school"));
  for (const q of ["", "book", "zzqq xxqq", "% %"]) assert.deepEqual(pieces(q), [], q);
});
test("a word that English lacks has a page of its own, and Uzbek and Russian lead to each other", () => {
  const [hit] = search("mardumxo'rlik"); assert.deepEqual([hit.head, hit.lang, hit.ru.length > 0], ["uz", "uz", true]);
  const dog = entries("собака", "ru"); assert.ok(dog[0].uz.includes("it") && dog[0].en.includes("dog"));
  assert.equal(entries("don")[0].head, "en"); assert.ok(entries("don", "uz")[0].ru.includes("зерно")); // one spelling, two languages
  assert.deepEqual(entries("собака", "en"), []); assert.equal(brief("собака").uz, "");
  assert.ok(exact("собака", 8).every((h) => h.head === "en") && exact("собака", 30, true).some((h) => h.head === "ru"));
});
test("a translation that nobody checked says so, and one that was checked stays alone", () => {
  const quasar = entries("quasar")[0]; assert.ok(quasar.uz.includes("kvazar") && quasar.guess & 1);
  const book = entries("book")[0]; assert.deepEqual([book.uz[0], book.guess], ["kitob", 0]); assert.ok(book.ipa.uk && book.senses.length && book.synonyms);
});
test("an unchecked translation does not stand beside a checked one", () => {
  const words = exact("kitob", 30).map((h) => h.word); assert.ok(words.includes("book") && !words.includes("giving") && !words.includes("illustrator"), words.join());
  assert.ok(exact("kvazar").some((h) => h.word === "quasar"), "a word with nothing better is still found");
});
test("names are found, but stand behind the words", () => {
  assert.ok(search("Криштиану Роналду")[0].word === "Cristiano Ronaldo" && search("Cristiano Ronaldo")[0].ru.length);
  const hits = search("frie", 30); assert.ok(hits.length === 30 && !hits.slice(0, 5).some((h) => h.pos === "name"));
});
test("dictation trusts only checked spellings", () => {
  for (const [w, l] of [["kitob", "uz"], ["собака", "ru"], ["quasar", "en"]] as const) assert.ok(knows(w, l), w);
  for (const [w, l] of [["hov", "uz"], ["рахмат", "ru"], ["cristiano ronaldo", "uz"], ["cristiano ronaldo", "en"]] as const) assert.ok(!knows(w, l), w);
});
test("the web is asked only when the very word is missing", () => {
  assert.deepEqual([answer("book").far, answer("kitoblarim").far, answer("went").far, answer("").far, answer("zq").far], [false, false, false, false, false]);
  const none = answer("zzzzqqqq"); assert.deepEqual([none.hits.length, none.far, none.split], [0, true, false]);
  const close = answer("maktabb"); assert.ok(close.far && close.fixed === "maktab" && close.hits[0].word === "school");
  assert.ok(answer("book", "ru").hits.length > 0, "nothing in the chosen language: all of them are looked in"); assert.ok(answer("my book").split);
});
test("two or three letters show everyday words first, not abbreviations and empty entries", () => {
  for (const [q, first] of [["c", "city"], ["ch", "child"], ["sh", "she"], ["chi", "child"], ["s", "see"], ["Ch", "child"], ["CH", "child"]] as const) {
    const hits = answer(q, undefined, "uz").hits; assert.equal(hits[0].word, first, `${q}: ${hits.slice(0, 5).map((h) => h.word)}`);
    assert.ok(hits.slice(0, 8).every((h) => h.uz.length && h.word !== "cD" && !h.word.startsWith(".")), `${q}: ${hits.slice(0, 8).map((h) => h.word)}`);
  }
  for (const [q, word] of [["it", "dog"], ["ot", "horse"], ["uy", "house"], ["go", "go"], ["он", "he"], ["a", "a"], ["choy", "tea"]] as const) assert.ok(answer(q, undefined, "uz").hits.slice(0, 4).some((h) => h.word === word), `${q}: ${answer(q, undefined, "uz").hits.slice(0, 6).map((h) => h.word)}`);
  assert.ok(answer("ch", undefined, "uz").hits.some((h) => h.word === "Wed"), "the abbreviation is still found, further down");
  const same = answer("a", undefined, "uz").hits.filter((h) => h.word === "a" && !h.uz.length); assert.ok(same.length <= 1, "one row for the empty ones");
});
