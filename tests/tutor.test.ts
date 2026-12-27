import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { pairs, rules, slips } from "../content/grammar.ts";
import { speaking, writing } from "../content/phrases.ts";
import { help } from "../content/support.ts";
import { topics } from "../content/topics.ts";
import { bases, entries } from "../lib/dictionary.ts";
import { sofar } from "../lib/turns.ts";
import { correct, reply, starters, wordsAbout, type Locale, type Reply } from "../lib/tutor.ts";

const LANGS: Locale[] = ["uz", "ru", "en"], steady = () => 0.42;
const kinds = (r: Reply) => r.blocks.map((b) => b.kind).join(" "), said = (r: Reply) => r.blocks.map((b) => (b.kind === "text" ? b.text : "")).join("\n");
const ask = (q: string, l: Locale = "uz") => reply(q, l, steady);

test("the teacher understands what is asked in three languages", () => {
  const cases: [string, Locale, RegExp, RegExp][] = [
    ["Salom", "uz", /^text$/, /Salom/], ["привет", "ru", /^text$/, /Привет/], ["hi there", "en", /^text$/, /^(Hi|Hello)/],
    ["apple degani nima", "uz", /^text/, /olma/], ["Men maktabga boraman inglizchasi qanday", "uz", /^text link/, /I go to school/], ["translate I am happy today", "uz", /^text link/, /Men bugun baxtliman/],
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
test("a question about the world is left to Gemini, a task the site does best is not", () => {
  const sure = (q: string, l: Locale = "uz", before: string[] = []) => !!reply(q, l, () => 0.3, [], before).sure, first = (q: string, l: Locale = "uz") => { const b = reply(q, l, () => 0.3).blocks[0]; return b.kind === "text" ? b.text : b.kind; };
  for (const q of ["Nega fasllar almashadi?", "3 ta olma 12000 so'm bo'lsa 7 tasi qancha?", "Men dasturchi bo'lmoqchiman, nimadan boshlay?", "Mikrofonni kim ixtiro qilgan?", "Ranglar qanday hosil bo'ladi?", "Raqamlar qachon paydo bo'lgan?", "Ob-havo qanday paydo bo'ladi?", "Zerikarli darsni qanday qiziqarli qilsa bo'ladi?", "Til o'rganish uchun qaysi kitob yaxshi?", "Telegram ilovasini qanday o'rnataman?", "Dasturlash tillarini qanday o'rganaman?"]) assert.ok(!sure(q), q);
  for (const q of ["Почему меняются времена года?", "Хочу стать программистом, с чего начать?", "Как появились цифры?", "Как установить приложение Telegram?"]) assert.ok(!sure(q, "ru"), q);
  for (const q of ["Nimadan boshlayman?", "Taomlar haqida 10 ta so'z", "Meni sinab ko'r", "book so'zining sinonimi", "Dollar kursi qancha?", "1 dollar necha so'm?", "Ranglar inglizcha qanday aytiladi?", "Zerikdim"]) assert.ok(sure(q), q);
  for (const q of ["Wonders'ni iPhone'ga qanday o'rnataman?", "Ilovani qayerdan yuklab olaman?"]) assert.match(first(q), /Android va Windows uchun fayl bor/, q);
  assert.doesNotMatch(first("3 ta olma 12000 so'm bo'lsa 7 tasi qancha?"), /Valyuta/); assert.doesNotMatch(first("Men dasturchi bo'lmoqchiman, nimadan boshlay?"), /yo'l xaritasi/i); assert.match(first("Ingliz tilini nimadan boshlay?"), /yo'l xaritasi/i);
  assert.ok(!sure("nega?", "uz", ["Bobur kim edi?"])); assert.ok(sure("nega?", "uz", ["Present Simple nima?"]));
});
test("small talk and short words about what was said before are marked for the AI; a quiz is not", () => {
  const talk = (q: string, before: string[] = [], l: Locale = "uz") => !!reply(q, l, () => 0.3, [], before).talk;
  for (const q of ["Salom", "rahmat", "bugun kayfiyatim yo'q"]) assert.ok(talk(q), q); for (const q of ["ha", "nega?", "tushunmadim", "batafsil", "yana misol"]) assert.ok(talk(q, ["Present Simple nima?"]), q); assert.ok(talk("ha", ["Bugun nima qilsam ekan?"]));
  assert.ok(!talk("mashq", ["Present Simple nima?"])); assert.ok(!talk("Meni sinab ko'r")); assert.ok(!talk("Taomlar haqida 10 ta so'z")); assert.ok(!talk("Sen kimsan?"), "who it is stays the site's own answer");
});
test("what was said before goes with the next question in plain words", () => {
  const got = sofar([{ me: "Bobur kim edi?" }, { parts: [{ kind: "text", text: "**Shoir** va shoh." }, { kind: "cards", title: "x", words: [{ word: "poet", uz: "shoir", ru: "поэт" }] }], next: [] }, { me: "stop" }]);
  assert.deepEqual(got, [{ me: "Bobur kim edi?", you: "**Shoir** va shoh.\npoet" }, { me: "stop", you: "" }]); assert.equal(sofar(Array.from({ length: 30 }, () => ({ me: "x".repeat(900) }))).length, 6);
});
test("asked who it is, the teacher speaks for Wonders and names no other service", () => {
  const got = (q: string, l: Locale) => { const r = reply(q, l, () => 0.3), b = r.blocks[0]; return { sure: !!r.sure, text: b.kind === "text" ? b.text : b.kind }; };
  const asked: Record<Locale, string[]> = {
    uz: ["Sen kimsan?", "Isming nima?", "Sening isming nima", "isming kim", "Sen qanday yaralgansan?", "sen qanday yaralgan san ismi nima", "Seni kim yaratgan?", "Sizni kim yasagan", "Sen Geminimisan?", "Siz ChatGPTmisiz?", "sen gemini misan", "Seni Google yaratganmi?", "Sen qaysi modelsan?", "Sen qaysi sun'iy intellektsan", "Sen qaysi model asosida ishlaysan?", "Sen qanday ishlaysan?"],
    ru: ["Кто ты?", "Как тебя зовут?", "Кто тебя создал?", "Как тебя создали?", "Ты Gemini?", "Ты ChatGPT?", "Тебя создал Google?", "Какая ты модель?", "На какой модели ты работаешь?"],
    en: ["Who are you?", "What is your name?", "Who made you?", "How were you made?", "Who created you", "Are you Gemini?", "Are you ChatGPT?", "Were you made by Google?", "What model are you?", "Which AI model do you use?"],
  };
  for (const l of ["uz", "ru", "en"] as const) for (const q of asked[l]) { const a = got(q, l); assert.ok(a.sure, `${q}: goes to the service`); assert.match(a.text, /Wonders/, q); assert.doesNotMatch(a.text, /gemini|google|gpt|openai|claude/i, q); assert.match(a.text, /sun'iy intellekt|искусственн|\bAI\b/i, `${q}: does not hide that it is a program`); }
  for (const [q, l] of [["Telefonni kim yaratgan?", "uz"], ["Google'ni kim yaratgan?", "uz"], ["Odam qanday yaralgan?", "uz"], ["Dvigatel qanday ishlaydi?", "uz"], ["Кто создал Google?", "ru"], ["Who made the first car?", "en"], ["How were the pyramids made?", "en"]] as [string, Locale][]) assert.ok(!got(q, l).sure, `${q}: about the world`);
});
test("an exam that is told about is no request for a quiz", () => {
  const kinds = (q: string, l: Locale = "uz") => reply(q, l, () => 0.3).blocks.map((b) => b.kind);
  for (const [q, l] of [["ha, imtihondan yiqildim", "uz"], ["ertaga imtihonim bor, qo'rqyapman", "uz"], ["mashq qilishga vaqtim yo'q", "uz"], ["я провалил тест", "ru"], ["I failed my test", "en"]] as [string, Locale][]) assert.ok(!kinds(q, l).includes("quiz"), q);
  for (const [q, l] of [["Meni sinab ko'r", "uz"], ["test ber", "uz"], ["imtihon qiling meni", "uz"], ["imtihonga tayyorlanish uchun test bering", "uz"], ["проверь меня", "ru"], ["quiz me", "en"]] as [string, Locale][]) assert.ok(kinds(q, l).includes("quiz"), q);
});
