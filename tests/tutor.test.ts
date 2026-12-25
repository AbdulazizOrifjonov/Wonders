import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { pairs, rules, slips } from "../content/grammar.ts";
import { speaking, writing } from "../content/phrases.ts";
import { help } from "../content/support.ts";
import { topics } from "../content/topics.ts";
import { bases, entries } from "../lib/dictionary.ts";
import { correct, reply, starters, wordsAbout, type Locale, type Reply } from "../lib/tutor.ts";

const LANGS: Locale[] = ["uz", "ru", "en"], steady = () => 0.42;
const kinds = (r: Reply) => r.blocks.map((b) => b.kind).join(" "), said = (r: Reply) => r.blocks.map((b) => (b.kind === "text" ? b.text : "")).join("\n");
const ask = (q: string, l: Locale = "uz") => reply(q, l, steady);

test("the teacher understands what is asked in three languages", () => {
  const cases: [string, Locale, RegExp, RegExp][] = [
    ["Salom", "uz", /^text$/, /ustoz/], ["привет", "ru", /^text$/, /учитель/], ["hi there", "en", /^text$/, /teacher/],
    ["improve nima degani?", "uz", /cards/, /yaxshilamoq/], ["Что значит improve?", "ru", /cards/, /улучш/], ["what does improve mean", "en", /cards/, /improve/],
    ["kitob inglizcha", "uz", /cards link/, /book/], ["kitob inglizcha nima?", "uz", /cards link/, /^\*\*kitob\*\* → book/], ["olma ingliz tilida qanday aytiladi?", "uz", /cards link/, /^\*\*olma\*\* → apple/], ["Как по-английски книга?", "ru", /cards link/, /→ book/], ["olma ruscha nima?", "uz", /cards link/, /^\*\*olma\*\* → яблоко/], ["book ruscha nima", "uz", /cards/, /→ книга/], ["как сказать книга", "ru", /cards link/, /book/], ["went", "uz", /cards/, /go/],
    ["hayvonlar haqida 5 ta so'z", "uz", /^text cards$/, /5 ta/], ["10 слов о еде", "ru", /^text cards$/, /Еда/], ["7 words about sport", "en", /^text cards$/, /Sport/], ["B1 so'zlar 6 ta", "uz", /^text cards$/, /B1/],
    ["Present Perfect nima?", "uz", /examples text fix/, /Present Perfect/], ["Объясни артикли", "ru", /examples text fix/, /Артикли/], ["conditionals", "en", /examples text fix/, /Conditionals/], ["What is Present Perfect?", "uz", /examples text fix/, /Present Perfect/], ["What is the Past Simple?", "en", /examples text fix/, /Past Simple/],
    ["say va tell farqi", "uz", /examples cards/, /say \/ tell/], ["разница между make и do", "ru", /examples cards/, /make \/ do/], ["difference between big and large", "en", /cards/, /large/],
    ["meni sinab ko'r", "uz", /quiz/, /tekshir/], ["Проверь меня", "ru", /quiz/, /Проверим/], ["test me on food", "en", /quiz/, /check/],
    ["mikrofon ishlamayapti", "uz", /^text$/, /ruxsat/], ["premium qancha turadi", "uz", /text link/, /Hozir yo'q/], ["rahmat", "uz", /^text$/, /Arzimaydi/],
  ];
  for (const [q, l, kind, text] of cases) { const r = ask(q, l); assert.match(kinds(r), kind, q); assert.match(said(r), text, q); }
});

test("everything the teacher offers to press gets a real answer", () => {
  for (const l of LANGS) {
    const lost = said(ask("ғғғ ққққ ҳҳҳ ўўўў ғғғ", l)), chips = new Set([...starters(l), ...rules.map((r) => r.title[LANGS.indexOf(l)])]);
    for (const q of [...chips]) ask(q, l).next.forEach((n) => chips.add(n));
    for (const q of chips) { const r = ask(q, l); assert.ok(r.blocks.length, q); assert.notEqual(said(r), lost, `${l}: ${q}`); }
    assert.ok(chips.size > 25);
  }
});

test("each grammar topic is found by its own name and is complete", () => {
  assert.equal(new Set(rules.map((r) => r.id)).size, rules.length);
  for (const r of rules) {
    LANGS.forEach((l, i) => assert.match(said(ask(r.title[i], l)).split("\n")[0], new RegExp(r.title[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${l}: ${r.title[i]}`));
    assert.notEqual(r.wrong, r.right); assert.ok(r.rule.every((x) => x.length > 20) && r.form.length && r.examples.length > 1, r.id);
    for (const [en, uz, ru] of r.examples) { assert.match(en, /^[A-Z].*[.?!]$/); assert.ok(uz && /[а-яё]/i.test(ru), en); }
    for (const l of ["ru", "en"] as const) assert.doesNotMatch(said(ask(r.title[LANGS.indexOf(l)], l)), /fe'l|sifat|shakl|birlik|narsa|yordamchi|\bega\b/, `${l}: Uzbek left in ${r.id}`);
  }
  for (const p of pairs) if (!p.find) for (const w of p.words) assert.ok(entries(w).length || bases(w).length, w);
});

test("common mistakes are put right", () => {
  const cases: [string, string][] = [["He go to school every day", "He goes to school every day"], ["I am agree with you", "I agree with you"], ["I have 20 years", "I am 20 years old"], ["She don't like tea", "She doesn't like tea"], ["I didn't went home", "I didn't go home"], ["I have seen him yesterday", "I saw him yesterday"], ["He can to swim", "He can swim"], ["Can you give me an informations", "information"], ["I am interested on music", "interested in"], ["This is more better", "This is better"], ["If it will rain, I will stay", "If it rain"], ["I have visited Samarkand two years ago", "I visited Samarkand two years ago"]];
  for (const [bad, good] of cases) { const { right, notes } = correct(bad); assert.ok(right.includes(good) && notes.length, `${bad} -> ${right}`); }
  for (const s of slips) assert.ok(s.note.every(Boolean));
});

test("good English is left alone", () => {
  const good = [...rules.flatMap((r) => [r.right, ...r.examples.map((e) => e[0])]), ...pairs.flatMap((p) => p.examples.map((e) => e[0])), ...topics.flatMap((x) => x.reading.text.flatMap((par) => par.match(/[^.?!]+[.?!]/g) ?? [])), ...[...speaking, ...writing].flatMap((x) => [x.mistake.right, ...x.phrases.map((f) => f.example)]), "Does he go to school?", "Let it go.", "I made him do it.", "Did she have lunch?", "I don't know if he will come.", "I have 20 years of experience.", "I like it like that.", "I need work.", "I have known her since last year.", "She has finished her homework.", "We have worked here since last month."];
  assert.ok(good.length > 180, String(good.length));
  const wrongly = good.map((g) => [g, correct(g)] as const).filter(([, c]) => c.notes.length).map(([g, c]) => `${g} -> ${c.right}`);
  assert.deepEqual(wrongly, []);
});

test("the help page and the teacher give the same answers", () => {
  assert.equal(new Set(help.map((h) => h.id)).size, help.length);
  for (const h of help) {
    LANGS.forEach((l, i) => assert.ok(said(ask(h.ask[i], l)).includes(h.answer[i]), `${l}: ${h.ask[i]}`));
    if (h.href) assert.ok(existsSync(`app/[lang]${h.href.split("#")[0]}/page.tsx`), h.href);
  }
});

test("odd messages are survived and lists keep to their size", () => {
  for (const q of ["", "   ", "?", "12345", "😀", "a".repeat(5000), "(((", "<script>alert(1)</script>", "so'z ".repeat(200)]) assert.ok(ask(q).blocks.length, q.slice(0, 20));
  assert.equal(wordsAbout("food", 500, "en", steady)!.words.length <= 20, true); assert.equal(wordsAbout("qwerty", 5, "uz"), null);
});
