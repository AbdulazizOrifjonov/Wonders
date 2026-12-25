import assert from "node:assert/strict";
import test from "node:test";
import { follows, pairs, rules } from "../content/grammar.ts";
import { kinds as sorts, lessons, versus, whys } from "../content/lessons.ts";
import { moreExamples } from "../content/more-examples.ts";
import { school } from "../content/school.ts";
import { basics, chats, lists } from "../content/talk.ts";
import { moodOf } from "../lib/mood.ts";
import { begin, seen } from "../lib/sentence.ts";
import { spoken } from "../lib/speech.ts";
import { correct, reply, unanswered, type Locale, type Reply } from "../lib/tutor.ts";

const LANGS: Locale[] = ["uz", "ru", "en"], steady = () => 0.3;
const said = (r: Reply) => r.blocks.map((b) => (b.kind === "text" ? b.text : b.kind === "examples" ? b.items.flat().join(" ") : b.kind === "fix" ? b.right : "")).join("\n"), kinds = (r: Reply) => r.blocks.map((b) => b.kind).join(" ");
const ask = (q: string, l: Locale = "uz", ...before: string[]) => reply(q, l, steady, [], before);

test("a rule is explained: what it means, when, how, why, examples, the usual mistake", () => {
  const ways: [string, Locale, RegExp][] = [
    ["present simple zamonni tushuntirib ber", "uz", /Present Simple/], ["prezent simpl nima", "uz", /Present Simple/], ["presnt continous nima", "uz", /Present Continuous/], ["hozirgi zamon qanday yasaladi", "uz", /Present Simple/], ["past simple qachon ishlatiladi", "uz", /Past Simple/], ["o'tgan zamon haqida ayt", "uz", /Past Simple/], ["passiv nima", "uz", /Majhul/], ["a va an qachon ishlatiladi", "uz", /Artikllar/],
    ["объясни present simple", "ru", /Present Simple/], ["презент перфект что это", "ru", /Present Perfect/], ["прошедшее время объясни", "ru", /Past Simple/], ["когда ставить the", "ru", /Артикли/], ["explain present simple", "en", /Present Simple/], ["when do I use the past continuous", "en", /Past Continuous/], ["what is the passive", "en", /passive/],
  ];
  for (const [q, l, name] of ways) {
    const r = ask(q, l), heads = r.blocks.filter((b) => b.kind === "text").map((b) => b.text.split("\n")[0]).join(" | ");
    assert.match(kinds(r), /examples text fix text link$/, q); assert.match(heads, name, q); assert.match(heads, /Nega shunday\?|Почему так\?|Why is it so\?/, q); assert.match(heads, /Qanday yasaladi\?|Как строится\?|How is it made\?/, q); assert.ok(!r.lost && said(r).length > 500, q);
  }
});

test("the difference between two tenses and the reasons behind a rule", () => {
  for (const [q, l, find] of [["present simple va present continuous farqi", "uz", /Asosiy farqi/], ["will va going to farqi", "uz", /Asosiy farqi/], ["разница между past simple и present perfect", "ru", /Главное отличие/], ["difference between past simple and present perfect", "en", /main difference/],
    ["nega he goes deymiz, he go emas", "uz", /Qadimgi ingliz/], ["nega third person da s qo'shiladi", "uz", /-s/], ["nega an hour deymiz", "uz", /tovush/], ["if dan keyin nega will kelmaydi", "uz", /agar/], ["почему he goes, а не he go", "ru", /древнеанглийском/], ["why do we say he goes", "en", /Old English/], ["do va does farqi nima", "uz", /do \/ does/], ["mustn't va don't have to farqi", "uz", /mumkin emas/]] as [string, Locale, RegExp][]) assert.match(said(ask(q, l)), find, q);
});

test("a short follow-up is about what was asked before", () => {
  const first = "present simple zamonni tushuntirib ber";
  assert.match(said(ask("nega", "uz", first)), /nega shunday/); assert.match(said(ask("tushunmadim", "uz", first)), /Soddaroq/); assert.match(kinds(ask("mashq", "uz", first)), /^text quiz$/); assert.match(said(ask("inkor shakli", "uz", first)), /don't work/); assert.match(kinds(ask("batafsil tushuntir", "uz", first)), /fix/);
  const one = said(ask("yana misol", "uz", first)), two = said(ask("yana misol", "uz", first, "yana misol")); assert.match(one, /^Yana misollar/); assert.notEqual(one, two);
  assert.match(said(ask("nega", "uz", "He go to school every day")), /Present Simple/); assert.match(said(ask("nega", "uz", "I am agree")), /Agree/);
  assert.match(said(ask("почему", "ru", "объясни артикли")), /Артикли/); assert.match(said(ask("more examples", "en", "what is the passive")), /The passive/); assert.match(said(ask("I don't understand", "en", "what is the passive")), /simpler/);
  assert.match(said(ask("nega", "uz", "osmon nega ko'k")), /Qaysi mavzuni/); // no rule behind it: the teacher asks, and does not translate "nega"
  assert.match(said(ask("nega")), /why/); // with nothing before, it is a word
});

test("a talk, a story, a list, a school subject", () => {
  for (const [q, l, find] of [["bugun kayfiyatim yomon", "uz", /Tushunaman/], ["menga hikoya aytib ber", "uz", /hikoya/], ["расскажи историю", "ru", /история/], ["I am sad", "en", /listening/], ["juda aqllisan", "uz", /rahmat/i], ["menga yordam ber", "uz", /Albatta/], ["hafta kunlari inglizcha", "uz", /Hafta kunlari/], ["days of the week", "en", /Days of the week/],
    ["ingliz tilida o'zimni qanday tanishtiraman", "uz", /tanishtirish/], ["12 ta zamon haqida ayt", "uz", /12 ta zamon/], ["fe'l nima", "uz", /Fe'l nima/], ["gap qanday tuziladi", "uz", /Tartib/], ["xatni qanday yozaman inglizcha", "uz", /xat/], ["nega osmon ko'k", "uz", /nur/], ["pifagor teoremasi", "uz", /a² \+ b²/], ["kompyuter qanday ishlaydi", "uz", /Protsessor/], ["почему идёт дождь", "ru", /облако/], ["how does a computer work", "en", /digits/], ["suv nega qaynaydi", "uz", /100/]] as [string, Locale, RegExp][]) { const r = ask(q, l); assert.match(said(r), find, q); assert.ok(!r.lost, q); }
  for (const [q, word] of [["hikoya inglizcha nima", /story/], ["kamalak", /rainbow/], ["men seni sevaman inglizcha nima", /I love you/], ["improve so'zi bilan gap tuz", /improve/]] as [string, RegExp][]) assert.match(said(ask(q)), word, q); // the word itself was asked for
  assert.equal(moodOf({ parts: ask("rahmat").blocks }), "love");
});

test("a sentence of the learner: its tense in English, the beginning of a translation from Uzbek and Russian", () => {
  for (const [s, id] of [["I saw a rainbow yesterday", "past-simple"], ["She works in a bank", "present-simple"], ["I am reading a book", "present-continuous"], ["I have never been to London", "present-perfect"], ["I have been working hard", "present-perfect-continuous"], ["She will be there by Friday.", "future-simple"], ["The house was built in 1950", "passive"], ["If I had money, I would buy a car.", "second-conditional"], ["When I was young I used to play football", "used-to"], ["We are going to travel", "going-to"], ["They were sleeping", "past-continuous"], ["He had left before I came", "past-perfect"]]) assert.equal(seen(s)?.id, id, s);
  for (const r of rules) for (const [en] of [...r.examples.slice(0, 1)]) if (["present-simple", "present-continuous", "past-simple", "past-continuous", "present-perfect", "past-perfect", "future-simple", "going-to"].includes(r.id)) assert.equal(seen(en)?.id, r.id, en);
  for (const [s, sign] of [["men kecha maktabga bordim", "I went to school"], ["men hozir kitob o'qiyapman", "I am reading"], ["u ertaga keladi", "He will come"], ["u kecha o'ynadi", "He played"], ["men uni ko'rmadim", "I did not see"], ["men go'sht yemayman", "I do not eat"], ["ular uxlayapti", "They are sleeping"], ["men mashina sotib olmoqchiman", "I am going to buy"], ["men Londonga borganman", "I have been to"], ["bugun havo issiq", "… is hot"], ["я вчера купил книгу", "I bought"], ["мы будем играть", "We will play"], ["она умная", "She is smart"], ["я люблю чай", "I love"], ["завтра я куплю машину", "I will buy"]]) assert.equal(begin(s)?.sign, sign, s);
  for (const [s, sign] of [["men bugun charchadim", "I am tired"], ["kecha juda charchadim", "I was tired"], ["qornim och", "I am hungry"], ["chanqadik", "We are thirsty"], ["u charchadi", "He is tired"], ["ular zerikdilar", "They are bored"], ["uyqum kelyapti", "I am sleepy"], ["siz haqsiz", "You are right"], ["men kech qoldim", "I am late"]] as [string, string][]) assert.equal(begin(s)?.sign, sign, s);
  assert.equal(begin("yaxshi kitob"), null); assert.equal(begin("olma"), null);
  assert.match(kinds(ask("He go to school every day")), /^text fix/); assert.match(said(ask("Do you like music?")), /Yes, I do/);
});

test("mixed-up words, prepositions and kinds of tenses are explained, not translated word by word", () => {
  for (const [q, want, l] of [["present simplni nega ishlatamiz sababi bilan ayt", /Present Simple: nega/], ["much va many farqi", /sanaladigan/], ["чем отличается much от many", /посчитать/, "ru"], ["if i was yoki if i were qaysi biri to'g'ri", /If I were you/], ["good at yoki good in", /good at/], ["с каким предлогом interested", /interested in/, "ru"], ["is it good at or good in", /good at/, "en"], ["gerund va infinitive farqi", /Enjoy, finish/], ["have been bilan had been farqi", /Past Perfect/], ["there is there are qoidasi", /There is/],
    ["perfect zamonlarni tushuntir", /Perfect zamonlar/], ["continuous nima", /-ing/], ["расскажи про времена simple", /Simple/, "ru"], ["yer nega aylanadi", /24 soat/], ["salom, bitta savolim bor", /bemalol/], ["nima qilsam bo'ladi", /reja/], ["men bugun charchadim", /dam oling/], ["qornim och", /I am hungry\.\*\*\nNega/], ["charchadim inglizchasi", /I am tired/], ["dunyoda nechta til bor", /7000/], ["futbol qachon paydo bo'lgan", /1863/], ["sen necha tilda gaplashasan", /Uch tilda/], ["сколько стран в мире", /193/, "ru"]] as [string, RegExp, Locale?][]) { const r = ask(q, l ?? "uz"); assert.match(said(r), want, q); assert.ok(!r.lost, q); }
  for (const [wrong, right] of [["if I was rich I will buy a car", "If I was rich I would buy a car"], ["If it will rain, I will stay at home", "If it rains, I will stay at home"], ["He watch TV every day", "He watches TV every day"], ["If she will study, she will pass", "If she studies, she will pass"]]) assert.equal(correct(wrong).right, right);
  for (const fine of ["If I had money, I would buy a car.", "I had lunch and I will go home.", "If it rains, I will stay at home.", "She is good at maths.", "I have a cat or a dog."]) assert.deepEqual(correct(fine).notes, [], fine);
  assert.match(said(ask("she don't like apples shu gap to'g'rimi")), /She doesn't like apples(\n|$)/); assert.ok(pairs.every((p) => p.note.length === 3));
});

test("a lesson is read aloud in about a minute, to its end", () => {
  for (const l of LANGS) for (const r of rules) {
    const got = ask(r.title[LANGS.indexOf(l)], l), all = spoken({ parts: got.blocks }, l), n = all.reduce((sum, s) => sum + s.text.length, 0);
    assert.ok(n > 180 && n < 1500, `${l} ${r.id}: ${n}`); assert.match(all.at(-1)!.text, /mashq deb ayting|«упражнение»|say practice/, `${l} ${r.id}`);
  }
  assert.ok(spoken({ parts: ask("menga hikoya aytib ber").blocks }, "uz").filter((s) => s.lang === "en").length > 3);
});

test("a question without an answer gets topics near it, not a refusal", () => {
  for (const [q, l] of [["Fotosintez formulasini kim topgan?", "uz"], ["Кто построил этот маяк?", "ru"], ["Who built that lighthouse?", "en"]] as [string, Locale][]) { const r = unanswered(q, l, ask(q, l), false); assert.ok(r.next.length > 2, q); assert.doesNotMatch(said(r), /bilmayman|topa olmadim|не знаю|don't know|could not find/i); }
  assert.ok(unanswered("Fotosintezda qaysi olim ishlagan?", "uz", ask("Fotosintezda qaysi olim ishlagan?"), false).next.some((x) => /fotosintez/i.test(x)));
});

test("the lessons are complete in three languages, and their English is right", () => {
  const full = (t: readonly string[], where: string) => { assert.equal(t.length, 3, where); assert.ok(t.every((x) => x.trim().length > 2), where); assert.match(t[1], /[а-яё]/i, where); assert.doesNotMatch(t.join(""), /[\u2014\u2013]/, where); };
  for (const r of rules) { const x = lessons[r.id]; assert.ok(x, r.id); full(x.why, r.id); if (x.idea) full(x.idea, r.id); if (x.spell) full(x.spell, r.id); assert.ok(moreExamples[r.id]?.length > 2, r.id); }
  for (const v of versus) { full(v.note, v.ids.join()); assert.ok(v.ids.every((id) => rules.some((r) => r.id === id)), v.ids.join()); }
  for (const w of whys) { full(w.title, w.title[2]); full(w.text, w.title[2]); }
  for (const c of chats) { c.text.forEach((t) => full(t, String(c.find).slice(0, 40))); }
  for (const x of [...basics, ...school]) { full(x.title, x.title[2]); full(x.text, x.title[2]); } for (const x of lists) assert.ok(x.words.length > 3 && x.words.every((w) => w.length === 3 && w.every(Boolean)), x.title.en);
  for (const k of sorts) { full(k.title, k.title[2]); full(k.text, k.title[2]); assert.ok(k.next.every((id) => rules.some((x) => x.id === id)), k.title[2]); }
  for (const [w, after, meaning, [en]] of follows) { full(meaning, w); assert.match(en, new RegExp(`${w}\\w* (\\w+ )?${after}\\b`, "i")); }
  const lines = [...follows.map((x) => x[3]), ...sorts.flatMap((k) => k.examples), ...Object.values(moreExamples).flat(), ...versus.flatMap((v) => v.examples), ...chats.flatMap((c) => (c.lines ?? []).flat()), ...basics.flatMap((b) => b.lines ?? [])];
  for (const [en, uz, ru] of lines) { assert.ok(uz && /[а-яё]/i.test(ru), en); const c = correct(en); assert.deepEqual(c.notes, [], `${en} -> ${c.right}`); }
});
