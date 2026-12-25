import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { advice, smallTalk } from "../content/advice.ts";
import { COMPARED, IRREGULAR, opposites, PLURALS } from "../content/forms.ts";
import { compared, overdone, plural, plusS, verb } from "../lib/forms.ts";
import { repair, teach } from "../lib/teach.ts";
import { correct, reply, type Locale } from "../lib/tutor.ts";

const LANGS: Locale[] = ["uz", "ru", "en"], steady = () => 0.3;
const said = (q: string, l: Locale = "uz") => (teach(q, l, steady)?.blocks ?? []).map((b) => (b.kind === "text" ? b.text : b.kind === "examples" ? b.items.map((x) => x[0]).join(" ") : "")).join("\n");

test("verb forms: irregular ones from the list, the rest by rule", () => {
  for (const [w, all] of Object.entries({ go: "went gone going goes", went: "went gone going goes", stop: "stopped stopped stopping stops", study: "studied studied studying studies", make: "made made making makes", lie: "lay lain lying lies", travel: "travelled travelled travelling travels", visit: "visited visited visiting visits", play: "played played playing plays", agree: "agreed agreed agreeing agrees", fix: "fixed fixed fixing fixes", have: "had had having has" })) { const v = verb(w); assert.equal(`${v.past} ${v.part} ${v.ing} ${v.third}`, all, w); }
  assert.ok(IRREGULAR.length > 130); for (const v of IRREGULAR) assert.equal(v.length, 3, v.join(" ")); assert.equal(new Set(IRREGULAR.map((v) => v[0])).size, IRREGULAR.length);
});
test("one and many, comparison, opposites", () => {
  for (const [w, many] of Object.entries({ child: "children", box: "boxes", city: "cities", boy: "boys", photo: "photos", knife: "knives", sheep: "sheep", class: "classes" })) assert.equal(plural(w), many);
  assert.equal(plural("advice"), null); assert.equal(plusS("go"), "goes");
  for (const [w, two] of Object.entries({ big: "bigger biggest", happy: "happier happiest", beautiful: "more beautiful most beautiful", nice: "nicer nicest", good: "better best", cheap: "cheaper cheapest" })) assert.equal(compared(w).join(" "), two);
  assert.ok(Object.keys(PLURALS).length > 40 && Object.keys(COMPARED).length > 10); assert.ok(opposites("big").includes("small") && opposites("small").includes("big"));
});
test("a wrongly made past is seen, a right word is left alone", () => {
  for (const [w, v] of Object.entries({ goed: "went", buyed: "bought", runned: "ran", eated: "ate", cutted: "cut" })) assert.equal(overdone(w)?.past, v, w);
  for (const w of ["played", "needed", "learned", "bed", "speed", "used", "wanted", "founded", "seed", "shined", "ringed", "showed", "proved"]) assert.equal(overdone(w), undefined, w);
});
test("sentences are repaired", () => {
  for (const [wrong, right] of Object.entries({
    "I goed to school yesterday": "I went to school yesterday", "He have two brother": "He has two brothers", "She have went home": "She has gone home", "Does he goes to school?": "Does he go to school?", "She can speaks English": "She can speak English",
    "There is many people in the park": "There are many people in the park", "They was happy": "They were happy", "I am go to work": "I go to work", "My father is a honest man": "My father is an honest man", "We didn't went to the cinema": "We didn't go to the cinema", "It is a apple": "It is an apple", "I saw two childs": "I saw two children",
    "I goes to work by bus every day.": "I go to work by bus every day.", "They goes to school.": "They go to school.", "We studies English and we watches films.": "We study English and we watch films.", "My brother and I plays football.": "My brother and I play football.", "You does it well.": "You do it well.", "The children plays football.": "The children play football.", "My friends lives in Samarkand.": "My friends live in Samarkand.", "People has many problems.": "People have many problems.", "The children is happy.": "The children are happy." })) assert.equal(correct(wrong).right, right);
  for (const fine of ["She has two children and three dogs.", "He works in an office and she studies English.", "I have a university degree and an hour of time.", "Did you see the film?", "They have gone home.", "We were at home.", "I have never been to London.", "She used to live in a European city.", "He can swim and she runs fast.", "Many different people came.", "It took two hours.",
    "He and I are friends.", "He and she go to school together.", "May is a warm month.", "May has 31 days.", "Will is my brother.", "She is like her mother.", "The woman next to you is my teacher.", "The man who helped you has gone.", "One of you was late.", "We are live now.", "Vitamin A is good for you.", "Choose A or B.", "She has an MBA.", "Many work in factories.", "My birthday is on 10 june.", "The server returned a 404 error to the request.", "What you did made me happy.", "An unidentified man came in.", "Those two are friends.", "Did you lay the table?",
    "One of my friends works in a bank.", "The mother of the children plays the piano.", "I guess it is late.", "I miss my friends.", "They discuss the news.", "The boy with the children is my brother.", "The number of people is growing.", "I like films and she likes books.", "The people's plays are good."]) assert.deepEqual(repair(fine), { right: fine, notes: [] });
});
test("questions about a word are answered in every language", () => {
  assert.match(said("run fe'lining uchta shakli"), /run · ran · run/); assert.match(said("три формы глагола write", "ru"), /write · wrote · written/); assert.match(said("What is the past tense of teach?", "en"), /taught/); assert.match(said("yozmoq fe'lining inglizcha 3 shakli"), /wrote/);
  assert.match(said("child ko'pligi"), /children/); assert.match(said("множественное число advice", "ru"), /неисчисляемое/); assert.match(said("good qiyosiy darajasi"), /better/);
  assert.match(said("happy so'ziga sinonim"), /glad/); assert.match(said("antonym of generous", "en"), /mean/); assert.match(said("антоним к слову быстрый", "ru"), /slow/);
  assert.match(said("improve so'zi bilan gap tuz"), /improve this house/); assert.match(said("schedule qanday o'qiladi"), /\/ˈʃɛd/); assert.match(said("go bilan went farqi nima?"), /bitta fe'lning shakllari/);
});
test("talk about learning, and small talk", () => {
  for (const [q, l, find] of [["IELTS nima?", "uz", /Listening \(30/], ["Как подготовиться к IELTS?", "ru", /План подготовки/], ["How can I learn English fast?", "en", /A plan for learning/], ["ingliz tilini tez o'rganish uchun nima qilishim kerak?", "uz", /rejasi/], ["necha so'z bilishim kerak", "uz", /2000/], ["A1 dan B2 gacha qancha vaqt kerak", "uz", /soat/], ["How are you?", "en", /fine/], ["dollar kursi qancha", "uz", /cbu\.uz/]] as const) assert.match(said(q, l), find, q);
  for (const a of advice) { assert.ok(a.title.every(Boolean) && a.text.every((x) => x.length > 80)); if (a.href) assert.ok(a.go && existsSync(`app/[lang]${a.href}/page.tsx`), a.href); }
  for (const s of smallTalk) for (const t of s.text) assert.ok(t.length === 3 && t.every(Boolean));
  assert.ok(reply("zerikdim", "uz", steady).blocks.some((b) => b.kind === "quiz"));
});
test("what belongs to others is left to them", () => {
  for (const q of ["Present Perfect nima?", "sport haqida so'zlar", "apple nima degani?", "O'zbekiston poytaxti qaysi shahar?", "Meni sinab ko'r", "Past Simple qachon ishlatiladi?", "say va tell farqi", "What does although mean?", "Кто написал Гамлета?", "hayvonlar haqida 8 ta so'z", "Ko'plik qoidasi"]) for (const l of LANGS) assert.equal(teach(q, l, steady), null, q);
});
test("the articles are found by their names", () => { for (const [q, l] of [["a va the farqi", "uz"], ["разница a и the", "ru"], ["when do I use a or the", "en"]] as const) assert.match(JSON.stringify(reply(q, l, steady).blocks), /a, an, the/, q); });
test("a request for a translation is not looked up in Wikipedia", () => { assert.ok(!reply("Men bugun maktabga bordim gapini inglizchaga tarjima qil", "uz", steady).lost); });
