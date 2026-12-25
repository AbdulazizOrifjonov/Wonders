// How the teacher explains: what a rule means, when it is used, how it is built and why it is so, then examples, the usual mistake
// and an exercise. Also the difference between two rules, "why" questions, and short follow-ups such as "nega?" and "yana misol".
import { rules, type Rule, type T3 } from "../content/grammar.ts";
import { moreExamples } from "../content/more-examples.ts";
import type { Why } from "../content/lessons.ts";
import { tenses } from "../content/tenses.ts";
import type { Line } from "../content/talk.ts";
import { shuffle } from "./practice.ts";
import type { Block, Locale } from "./tutor.ts";
import { between, lessonOf } from "./understand.ts";

const at = { uz: 0, ru: 1, en: 2 } as const, say = (t: T3, l: Locale) => t[at[l]];
const S = {
  when: ["Qachon ishlatiladi?", "Когда используется?", "When do we use it?"], how: ["Qanday yasaladi?", "Как строится?", "How is it made?"], why: ["Nega shunday?", "Почему так?", "Why is it so?"],
  plus: ["Darak", "Утверждение", "Positive"], minus: ["Inkor", "Отрицание", "Negative"], ask: ["So'roq", "Вопрос", "Question"], signals: ["Belgi so'zlar", "Слова-подсказки", "Signal words"], mistake: ["Ko'p uchraydigan xato:", "Частая ошибка:", "A common mistake:"], full: ["To'liq qoida va mashqlar", "Правило целиком и упражнения", "The full rule and exercises"],
  on: ["Tushunarli bo'ldimi? «Mashq» deb yozsangiz, tekshirib ko'ramiz. «Yana misol» yoki «nega» deb ham so'rashingiz mumkin.", "Понятно? Напишите «упражнение», и проверим. Можно спросить и «ещё примеры» или «почему».", "Is that clear? Write 'practice' and we will check it. You can also ask for 'more examples' or 'why'."], onSaid: ["Tushunarli bo'ldimi? Istasangiz, mashq deb ayting, birga tekshirib ko'ramiz.", "Понятно? Если хотите, скажите «упражнение», и мы проверим.", "Is that clear? If you like, say practice, and we will check it together."],
  diff: ["farqi", "разница", "the difference"], versus: ["{a} va {b} farqi", "Разница: {a} и {b}", "{a} or {b}?"], look: ["Asosiy farqi", "Главное отличие", "The main difference"], more: ["Yana misollar: {x}", "Ещё примеры: {x}", "More examples: {x}"], simple: ["Soddaroq aytaman", "Скажу проще", "In simpler words"], remember: ["Bitta gapni yodlab oling, qolganini shunga o'xshatib tuzasiz:", "Запомните одно предложение, остальные стройте по нему:", "Learn one sentence and build the others like it:"],
  chipMore: ["{x}: yana misollar", "{x}: ещё примеры", "{x}: more examples"], chipTest: ["{x} bo'yicha mashq", "Упражнение: {x}", "Practice: {x}"], chipDiff: ["{a} va {b} farqi", "Разница между {a} и {b}", "Difference between {a} and {b}"], which: ["Qaysi gap to'g'ri?", "Какое предложение верное?", "Which sentence is correct?"], start: ["{x}: mashq. To'g'ri javobni tanlang.", "{x}: упражнение. Выберите верный ответ.", "{x}: practice. Choose the right answer."],
} satisfies Record<string, T3>;
const text = (value: string, aloud?: string): Block => ({ kind: "text", text: value, ...(aloud === undefined ? {} : { say: aloud }) });
const own = (x: readonly [string, string, string], l: Locale): [string, string] => [x[0], l === "uz" ? x[1] : l === "ru" ? x[2] : ""];
const examples = (list: readonly (readonly [string, string, string])[], l: Locale): Block => ({ kind: "examples", items: list.map((x) => own(x, l)) });
const link = (r: Rule, l: Locale): Block => ({ kind: "link", href: `/grammar/${r.id}`, label: say(S.full, l) });
const tenseOf = (r: Rule) => tenses.find((x) => x.id === r.id);
/** The first sentences, as long as they fit: a voice does not read a whole page. */
const first = (s: string, most: number) => { let out = ""; for (const x of s.split(/(?<=[.!?])\s+(?=[\p{Lu}«"])/u)) { if (out && out.length + x.length > most) break; out += `${out && " "}${x}`; } return out; };
/** The name without the note in brackets: "Present Simple", "Artikllar". */
export const nameOf = (r: Rule, l: Locale) => say(r.title, l).replace(/\s*\(.*?\)\s*$/, "").replace(/:.*$/, "");

/** Words used in the formulas, longest first, so that "fe'l-ing" is not cut by "fe'l". */
const TERMS: T3[] = [["qisqa so'roq", "вопрос-хвостик", "tag"], [": ichida", ": внутри", ": inside"], [": ustida", ": на поверхности", ": on a surface"], [": aniq joyda", ": в определённой точке", ": at a point"], ["enough + ot", "enough + существительное", "enough + noun"], ["(egasiz)", "(без подлежащего)", "(no subject)"], ["gap ", "предложение ", "sentence "], ["artiklsiz: umumiy ko'plik, sanalmaydigan ot", "без артикля: общее множественное, неисчисляемое", "no article: things in general, uncountable nouns"], ["birlikdagi sanaladigan ot", "исчисляемое в ед. числе", "one countable thing"], ["zamon bir qadam orqaga", "время сдвигается назад", "the tense moves back"], ["So'roq so'z + yordamchi fe'l", "Вопросительное слово + вспомогательный глагол", "Question word + helping verb"], ["fe'l (to siz)", "глагол без to", "verb without to"], ["fe'l-ing", "глагол-ing", "verb-ing"], ["fe'l", "глагол", "verb"], ["2-shakl", "2-я форма", "past form"], ["3-shakl", "3-я форма", "past participle"], ["aniq narsa", "известный предмет", "a known thing"], ["bajaruvchi", "исполнитель", "the doer"], ["sanalmaydigan", "неисчисляемое", "uncountable"], ["sanaladigan", "исчисляемое", "countable"], ["ikkalasi", "оба", "both"], ["predlog", "предлог", "preposition"], ["ko'plik", "мн. число", "several things"], ["birlik", "ед. число", "one thing"], ["kimga", "кому", "person"], ["odam:", "человек:", "person:"], ["narsa:", "предмет:", "thing:"], ["joy:", "место:", "place:"], ["qisqa:", "короткие:", "short:"], ["uzun:", "длинные:", "long:"], ["sifat", "прилагательное", "adjective"], [" ega ", " подлежащее ", " subject "]];
export const formula = (f: string, l: Locale) => (l === "uz" ? f : TERMS.reduce((x, t) => x.replaceAll(t[0], say(t, l)), f));
/** "I / you / we / they work" is said as "I work". */
const plainly = (f: string) => f.replace(/^([\w']+)(?: \/ [\w']+)+ /, "$1 ");
const shape = (r: Rule, l: Locale, only?: "plus" | "minus" | "ask"): { shown: string; said: string } => {
  const t = tenseOf(r); if (!t) return { shown: r.form.map((f) => `• ${formula(f, l)}`).join("\n"), said: "" };
  const kinds = (only ? [only] : ["plus", "minus", "ask"]) as ("plus" | "minus" | "ask")[];
  return { shown: kinds.map((k) => (only ? t.form[k].map((f) => `• ${f}`).join("\n") : `• ${say(S[k], l)}: ${t.form[k].join("; ")}`)).join("\n"), said: kinds.map((k) => `${say(S[k], l)}: ${[...new Set([t.form[k][0], t.form[k].at(-1)!])].map(plainly).join(k === "ask" ? " " : ", ")}${k === "ask" ? "" : "."}`).join("\n") };
};

const whyText = (r: Rule, l: Locale) => { const x = lessonOf(r); return x && text(`**${say(S.why, l)}**\n${say(x.why, l)}`, `${say(S.why, l)}\n${first(say(x.why, l), 260)}`); };
/** The whole lesson. The parts that a voice should shorten carry their own `say`. */
export function explain(r: Rule, l: Locale): Block[] {
  const x = lessonOf(r), t = tenseOf(r), form = shape(r, l), title = say(r.title, l), uses = t?.uses.map((u) => say(u, l)) ?? [];
  const idea = x?.idea ? say(x.idea, l) : "", spell = x?.spell ? `\n${say(x.spell, l)}` : "", rule = say(r.rule, l);
  return [
    text(`**${title}**\n${t ? idea || rule : [idea, rule].filter(Boolean).join("\n")}`, `${nameOf(r, l)}.\n${t ? idea || rule : first(idea || rule, 300)}`),
    ...(t ? [text(`**${say(S.when, l)}**\n${uses.map((u) => `• ${u}`).join("\n")}\n${say(S.signals, l)}: ${t.signals.join(", ")}.`, `${say(S.when, l)}\n${uses.slice(0, 3).join(". ")}.\n${say(S.signals, l)}: ${t.signals.slice(0, 3).join(", ")}.`)] : []),
    text(`**${say(S.how, l)}**\n${form.shown}${spell}`, form.said ? `${say(S.how, l)}\n${form.said}` : ""),
    ...[whyText(r, l)].filter((b) => !!b),
    examples(r.examples, l), text(say(S.mistake, l)), { kind: "fix", wrong: r.wrong, right: r.right }, text(say(S.on, l), say(S.onSaid, l)), link(r, l)];
}
/** Only the reason. */
export const reason = (r: Rule, l: Locale): Block[] => { const x = lessonOf(r); return [text(`**${nameOf(r, l)}: ${say(S.why, l).toLowerCase()}**\n${x ? say(x.why, l) : say(r.rule, l)}`), examples((moreExamples[r.id] ?? r.examples).slice(0, 2), l), link(r, l)]; };
/** One form only: how to say "no", how to ask. */
export const formOf = (r: Rule, kind: "minus" | "ask", l: Locale): Block[] => {
  if (!tenseOf(r)) return explain(r, l); const { shown, said } = shape(r, l, kind), mark = kind === "ask" ? /\?$/ : /n't|\bnot\b|\bnever\b/, some = pool(r).filter((x) => mark.test(x[0])).slice(0, 3), x = lessonOf(r);
  return [text(`**${nameOf(r, l)}: ${say(S[kind], l).toLowerCase()}**\n${shown}`, `${nameOf(r, l)}. ${said}`), ...(some.length ? [examples(some, l)] : []), ...(x ? [text(say(tenseOf(r)!.note, l))] : []), link(r, l)];
};
const pool = (r: Rule): Line[] => [...new Map([...(moreExamples[r.id] ?? []), ...(tenseOf(r)?.examples ?? []), ...r.examples].map((x) => [x[0], x as Line])).values()];
/** More sentences; `page` turns the pages when they are asked for again. */
export function more(r: Rule, l: Locale, page = 0): Block[] { const all = pool(r), from = (page * 3) % all.length, some = [...all.slice(from), ...all.slice(0, from)].slice(0, 3); return [text(say(S.more, l).replace("{x}", nameOf(r, l))), examples(some, l)]; }
/** "I did not understand": the idea alone and one sentence to hold on to. */
export function simpler(r: Rule, l: Locale): Block[] { const x = lessonOf(r); return [text(`**${say(S.simple, l)}: ${nameOf(r, l)}**\n${x?.idea ? say(x.idea, l) : first(say(r.rule, l), 160)}\n${say(S.remember, l)}`), examples(pool(r).slice(0, 1), l), text(say(S.on, l), say(S.onSaid, l))]; }

export function compare([a, b]: [Rule, Rule], l: Locale): Block[] {
  const v = between([a, b]), [x, y] = [nameOf(a, l), nameOf(b, l)], idea = (r: Rule) => { const i = lessonOf(r)?.idea; return i ? say(i, l) : first(say(r.rule, l), 220); };
  return [text(`**${say(S.versus, l).replace("{a}", x).replace("{b}", y)}**\n• **${x}**: ${idea(a)}\n• **${y}**: ${idea(b)}`, `${x}.\n${first(idea(a), 170)}\n${y}.\n${first(idea(b), 170)}`),
    ...(v ? [text(`**${say(S.look, l)}**\n${say(v.note, l)}`)] : []), examples(v ? v.examples : [a.examples[0], b.examples[0]], l), text(say(S.on, l), say(S.onSaid, l)), link(a, l), link(b, l)];
}
export const answerWhy = (w: Why, l: Locale): Block[] => { const r = rules.find((x) => x.id === w.rule); return [text(`**${say(w.title, l)}**\n${say(w.text, l)}`), ...(r ? [examples(r.examples.slice(0, 2), l), link(r, l)] : [])]; };

/** Four questions on one rule: the gaps of the tense, or the right sentence for a translation. */
export function drill(r: Rule, l: Locale, random: () => number): Block[] {
  const t = tenseOf(r), mix = (ask: string, all: string[]) => { const options = shuffle(all, random); return { ask, options, right: options.indexOf(all[0]) }; };
  const items = t ? t.drill.map(([ask, options]) => mix(ask, [...options])) : [mix(say(S.which, l), [r.right, r.wrong])];
  if (!t && l !== "en") { const all = pool(r); for (const x of all.slice(0, 3)) items.push(mix(own(x, l)[1], [x[0], ...shuffle(all.filter((y) => y !== x), random).slice(0, 2).map((y) => y[0])])); }
  return [text(say(S.start, l).replace("{x}", nameOf(r, l))), { kind: "quiz", items }];
}

const KIN: Record<string, string> = { "present-simple": "present-continuous", "present-continuous": "present-simple", "past-simple": "present-perfect", "present-perfect": "past-simple", "past-continuous": "past-simple", "past-perfect": "past-simple", "present-perfect-continuous": "present-perfect", "future-simple": "going-to", "going-to": "future-simple", "first-conditional": "second-conditional", "second-conditional": "third-conditional", "third-conditional": "second-conditional", "future-continuous": "future-simple", "future-perfect": "future-continuous", "past-perfect-continuous": "past-perfect", "future-perfect-continuous": "future-perfect" };
/** What to ask next about a rule. Each line stands on its own, so it also works in a new conversation. */
export const further = (r: Rule, l: Locale): string[] => { const kin = rules.find((x) => x.id === KIN[r.id]), x = nameOf(r, l); return [say(S.chipTest, l).replace("{x}", x), say(S.chipMore, l).replace("{x}", x), ...(kin ? [say(S.chipDiff, l).replace("{a}", x).replace("{b}", nameOf(kin, l))] : [])]; };

/** Every name that a chip may carry, so that a press always opens the right rule. */
const titles = rules.flatMap((r) => (["uz", "ru", "en"] as const).flatMap((l) => [nameOf(r, l), say(r.title, l)].map((x) => [x.toLowerCase().replace(/[\u02bb\u02bc\u2019\u2018`]/g, "'"), r] as const))).filter(([x]) => x.length > 4 && x !== "future" && x !== "questions").sort((a, b) => b[0].length - a[0].length);
export const titled = (m: string): Rule | undefined => titles.find(([x]) => m.startsWith(`${x}:`) || m.startsWith(`${x} `) || m.endsWith(` ${x}`) || m === x)?.[1];
