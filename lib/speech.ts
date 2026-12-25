// From a written answer to a spoken one: which words are read, in which language, with what feeling, how a voice of another
// language can read Uzbek, and which shape the mouth takes at every sound. No browser is needed here, so tests can read it.
import type { T3 } from "../content/grammar.ts";
import { COLOUR, moodOf, type Mood } from "./mood.ts";
import { isTense, sayUzbek } from "./say-uz.ts";
import { norm, type Lang } from "./text.ts";
import { sureness, tongues, type Heard } from "./tongue.ts";
import type { Block, Locale } from "./tutor.ts";

export type Say = { text: string; lang: Lang; mood?: Mood; /** the same for a voice, when it differs from what the screen shows: "birinchi tur" for "1-tur" */ said?: string };
const at = { uz: 0, ru: 1, en: 2 } as const;
const pick = (t: T3, l: Locale) => t[at[l]];

/** Splits a line into runs of one language. `strong` marks a piece that stood in bold: a short one of unknown kind is an English word. `heard`: the server has looked the words up, so nothing is guessed. */
function runs(line: string, locale: Locale, strong: boolean, heard?: Heard): Say[] {
  const words = line.split(/\s+/).filter(Boolean), said = words.filter((w) => /[\p{L}]/u.test(w)), known = (w: string, i: number): Lang | number | undefined => {
    if (/[\u0400-\u04ff]/.test(w)) return /[ўқғҳ]/i.test(w) || locale === "uz" ? "uz" : "ru";
    if (SIGNS.test(w) || (/^[(\d]*[a-z]{1,3}[)\d]*[.,;:]?$/i.test(w) && [words[i - 1], words[i + 1]].some((x) => x && MATH.test(x)))) return locale; // a letter of a formula
    if (locale === "uz" && (isTense(w) || (/^[«"(]*[A-Z]{2,6}\d?'?(?:ni|ning|ga|da|dan|lar\p{L}*|cha|mi|dir|si|li|siz)(?!\p{L})/u.test(w)))) return "uz"; // "IELTS'dan"
    return locale === "ru" ? "en" : heard && /\p{L}/u.test(w) ? sureness(w, heard) : undefined; // a Russian answer has Latin letters only in English words
  };
  // Only Uzbek and English have to be told apart; a short bold piece is more likely to be an English word.
  const fixed = words.map(known), kinds = locale === "ru" ? (fixed as (Lang | undefined)[]) : tongues(words, locale, fixed, strong && !heard && locale === "uz" && said.length < 4 ? 1.5 : 0), out: Say[] = [];
  // "BMT", "USA": letters alone between Uzbek words are said by the same person.
  if (locale === "uz") words.forEach((w, i) => { if (/^[«"(]*[A-Z]{2,6}\d?(?![\p{L}'])/u.test(w) && kinds[i] === "en" && !strong && [i - 1, i + 1].every((n) => !words[n] || !/\p{L}/u.test(words[n]) || kinds[n] === "uz")) kinds[i] = "uz"; });
  let now: Lang = (locale === "ru" ? kinds.find(Boolean) : kinds[words.indexOf(said[0])]) ?? locale;
  words.forEach((w, i) => { const spoken = /\p{L}/u.test(w); if (spoken) now = kinds[i] ?? now; const last = out.at(-1); if (last && (last.lang === now || !/[\p{L}\d]/u.test(w))) last.text += ` ${w}`; else out.push({ text: w, lang: now }); });
  return out.filter((s) => /[\p{L}\d]/u.test(s.text));
}
const SIGNS = /[²³√π]/, MATH = /^[+=×÷−±/]$/;
/** A sign between two numbers or letters of a formula is said, one between words is a pause. */
const SUM = /(?<=[\d²³)]|(?<!\p{L})\p{L}) [+=/] (?=[\d(√−π]|[a-z]{1,2}[²³)]?(?![\p{L}']))/giu;
/** What is written shortly is said in full; little pictures and the marks of code are not said. A speed keeps its line: "km/soat". */
const SHORT: [RegExp, string][] = [[/[\p{Extended_Pictographic}\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}\ufe0f\u200d`]/gu, ""], [/(?<=(?:^|[\s\d])(?:km|m|км|м))\/(?=(?:soat|h|s|ч|с)(?!\p{L}))/gu, "\ue003"],
  [/(?<!\p{L})(va) h\.\s?k\.?(?=\s+\p{Lu}|\s*$)/gmu, "$1 hokazo."], [/(?<!\p{L})(va) h\.\s?k\./gu, "$1 hokazo"], [/(?<!\p{L})и т\.\s?д\.(?=\s+\p{Lu}|\s*$)/gmu, "и так далее."], [/(?<!\p{L})и т\.\s?д\./gu, "и так далее"], [/(?<!\p{L})и т\.\s?п\.(?=\s+\p{Lu}|\s*$)/gmu, "и тому подобное."], [/(?<!\p{L})и т\.\s?п\./gu, "и тому подобное"], [/(?<!\p{L})т\.\s?е\./gu, "то есть"], [/(?<!\p{L})т\.\s?к\./gu, "так как"],
  [/(?<!\p{L})i\.\s?e\.,?/gu, "that is,"], [/(?<!\p{L})e\.\s?g\.,?/gu, "for example,"], [/(?<!\p{L})(?:and )?etc\.(?=\s+\p{Lu}|\s*$)/gmu, "and so on."], [/(?<!\p{L})(?:and )?etc\.?(?!\p{L})/gu, "and so on"]];
/** Leaves out what cannot be said: marks, arrows and the signs of a transcription. */
const clean = (text: string) => plain(SHORT.reduce((s, [from, to]) => s.replace(from, to), text).replace(SUM, (x) => ` ${{ "+": "\ue001", "=": "\ue002", "/": "\ue003" }[x.trim()]} `)).replace(/[\ue001-\ue003]/g, (c) => ({ "\ue001": "+", "\ue002": "=", "\ue003": "/" })[c]!);
const plain = (text: string) => text.replace(/\/[^/\n]*[^\x00-\x7f/\n][^/\n]*\//g, " ").replace(/(\*\*[^*\n]+\*\*) \/[^/\n]+\//g, "$1").replace(/[•→·|]|\s\+\s|\s=\s/g, ", ").replace(/([\p{L}'])\s*\/\s*(?=[\p{L}'])/gu, "$1, ").replace(/(^|\n)[\s,]+/g, "$1").replace(/\s+,/g, ",").replace(/,(\s*,)+/g, ",").replace(/[ \t]+/g, " ");
/** A comma goes to the piece before it, and every line ends with a full stop: the voice pauses there and the screen begins a new line. */
function tidy(items: Say[]): Say[] {
  const out: Say[] = [];
  for (const s of items) { const lead = /^[\s,;:.!?]+/.exec(s.text)?.[0] ?? "", last = out.at(-1); if (lead.trim() && last && !/[.,;:!?]$/.test(last.text)) last.text += lead.trim()[0]; const text = s.text.slice(lead.length); if (text) out.push({ ...s, text }); }
  const end = out.at(-1); if (end && !/[.!?]$/.test(end.text)) end.text = `${end.text.replace(/[,;:]$/, "")}.`;
  return out;
}
const read = (text: string, locale: Locale, heard?: Heard): Say[] => clean(text.replace(/\*\*([^*\n]+)\*\*([.,;:!?]+)/g, "**$1$2**")).split("\n").filter((l) => l.trim()).flatMap((line) => tidy(line.split(/\*\*/).flatMap((piece, i) => piece.split(/(?<=[.!?:;])\s+/).flatMap((x) => runs(x, locale, i % 2 === 1, heard)))));

/** Long pieces are cut at a sentence or a comma: some browsers fall silent in the middle of a long one. */
export function short(items: Say[], most = 170): Say[] {
  return cutUp(items, most).map(({ said: _, ...s }) => { const said = s.lang === "uz" ? sayUzbek(s.text) : s.text; return said === s.text ? s : { ...s, said }; });
}
function cutUp(items: Say[], most: number): Say[] {
  return items.flatMap((s) => { const out: Say[] = []; let rest = s.text; while (rest.length > most) { const part = rest.slice(0, most), cut = Math.max(part.lastIndexOf(". "), part.lastIndexOf("? "), part.lastIndexOf("! ")) + 1 || part.lastIndexOf(", ") + 1 || part.lastIndexOf(" ") || most; out.push({ ...s, text: rest.slice(0, cut).trim() }); rest = rest.slice(cut).trim(); } return rest ? [...out, { ...s, text: rest }] : out; });
}

/** What stands on the screen while the pieces are read: pieces of one sentence stay together. For each piece, the line and how many words of it come before. */
export function captions(items: Say[], most = 90): { line: string; before: number; words: number }[] {
  const count = (s: string) => s.split(/\s+/).length, out: { line: string; before: number; words: number }[] = []; let from = 0;
  items.forEach((s, i) => {
    const words = count(s.text), last = out[i - 1], joined = last && !/[.!?]$/.test(items[i - 1].text) && last.line.length + s.text.length < most;
    if (!joined) { from = i; out.push({ line: s.text, before: 0, words }); return; }
    const line = `${last.line} ${s.text}`; out.push({ line, before: last.before + last.words, words }); for (let n = from; n < i; n++) out[n].line = line;
  });
  return out;
}

const OWN = { cards: ["Mana so'zlar.", "Вот слова.", "Here are the words."], more: ["Qolganlari ekranda.", "Остальные на экране.", "The rest are on the screen."], instead: ["Bunday deng:", "Скажите так:", "Say it like this:"], or: ["yoki", "или", "or"], what: ["Qaysi javob to'g'ri?", "Какой ответ верный?", "Which answer is right?"], right: ["To'g'ri javob:", "Верный ответ:", "The right answer is"], score: ["Natija: {m} tadan {n} ta to'g'ri.", "Результат: {n} из {m}.", "You got {n} out of {m}."] } satisfies Record<string, T3>;
/** What is said aloud from an answer: whole texts, a few examples and words; the rest stays on the screen. A lesson carries its own shorter wording and may be read to its end. */
export function spoken(turn: { parts: Block[]; bad?: string }, locale: Locale, most = turn.parts.some((p) => (p.kind === "text" && p.say) || (p.kind === "examples" && p.whole)) ? 1500 : 700): Say[] {
  const mood = moodOf(turn), out: Say[] = [], own = (en: string, uz: string, ru: string): Say[] => [{ text: en, lang: "en", mood: "explain" }, ...(locale === "ru" && ru ? [{ text: ru, lang: "ru" } as Say] : uz && locale !== "en" ? [{ text: uz, lang: "uz" } as Say] : [])];
  let used = 0;
  for (const p of turn.parts) {
    if (used > most) break;
    const add: Say[] = p.kind === "text" ? read(p.say ?? p.text, locale, p.heard) : p.kind === "examples" ? p.items.slice(0, p.whole ? 20 : 3).flatMap(([en, mine]) => own(en, locale === "uz" ? mine : "", locale === "ru" ? mine : ""))
      : p.kind === "fix" ? [{ text: pick(OWN.instead, locale), lang: locale, mood: "wink" }, { text: p.right, lang: "en", mood: "wink" }]
      : p.kind === "cards" && p.words.length > 1 ? [{ text: pick(OWN.cards, locale), lang: locale, mood: "happy" }, ...p.words.slice(0, 4).flatMap((w) => own(`${w.word},`, w.uz && `${w.uz}.`, w.ru && `${w.ru}.`)), ...(p.words.length > 4 ? [{ text: pick(OWN.more, locale), lang: locale } as Say] : [])] : [];
    for (const s of add) { if (used > most) break; used += s.text.length; out.push({ mood, ...s }); }
  }
  return short(out);
}
/** One question of a quiz with its answers. */
export function question(q: { ask: string; options: string[] }, locale: Locale): Say[] {
  const end = (items: Say[], mark: string) => { const last = items.at(-1); if (last && !/[.?!:]$/.test(last.text)) last.text += mark; return items; };
  const ask = /^[a-z][a-z' -]*$/i.test(q.ask) ? [{ text: q.ask, lang: "en" } as Say] : read(q.ask, locale), n = q.options.length;
  const options = q.options.flatMap((o, i): Say[] => [...(i && i === n - 1 ? [{ text: pick(OWN.or, locale), lang: locale } as Say] : []), ...end(/^[A-Z].*[.?!]$/.test(o) ? [{ text: o, lang: "en" }] : runs(o, locale, false).map((s): Say => ({ ...s, lang: s.lang === "en" && locale !== "en" ? locale : s.lang })), i === n - 1 ? "?" : i < n - 2 ? "," : "")]);
  return short([...end(ask, ":"), ...options].map((s): Say => ({ ...s, mood: "wink" })));
}
export const verdict = (right: string, locale: Locale): Say[] => [{ text: pick(OWN.right, locale), lang: locale, mood: "explain" }, { text: right, lang: /^[A-Z].*[.?!]$/.test(right) ? "en" : /[\u0400-\u04ff]/.test(right) ? "ru" : locale === "en" ? "uz" : locale, mood: "explain" }];
export const result = (n: number, m: number, locale: Locale): Say[] => [{ text: pick(OWN.score, locale).replace("{n}", String(n)).replace("{m}", String(m)), lang: locale, mood: n * 2 > m ? "proud" : "explain" }];

/** Feelings are said too, not only shown. */
const CRY: Partial<Record<Mood | "right" | "wrong" | "hello" | "bye" | "wait", T3[]>> = {
  right: [["Barakalla!", "Молодец!", "Well done!"], ["Zo'r!", "Супер!", "Great!"], ["Voy, juda yaxshi!", "Ух ты, отлично!", "Wow, excellent!"], ["To'ppa-to'g'ri!", "Совершенно верно!", "Exactly right!"], ["Ha, xuddi shunday!", "Да, именно так!", "Yes, that's it!"], ["Topdingiz!", "Угадали!", "You got it!"]],
  wrong: [["Eh, ozgina qoldi.", "Эх, почти.", "Oh, so close."], ["Hechqisi yo'q.", "Ничего страшного.", "Never mind."], ["Xafa bo'lmang.", "Не расстраивайтесь.", "Don't worry."], ["Yo'q, sal boshqacha.", "Нет, немного иначе.", "Not quite."]],
  hello: [["Salom! Kelganingiz yaxshi bo'ldi. Nimadan gaplashamiz?", "Привет! Хорошо, что вы пришли. О чём поговорим?", "Hi! It's good to see you. What shall we talk about?"], ["Assalomu alaykum! Eshityapman, bemalol gapiring.", "Здравствуйте! Слушаю вас, говорите смело.", "Hi there! I'm listening, go ahead."], ["Salom! Qalaysiz? Bugun nima bilan shug'ullanamiz?", "Привет! Как вы? Чем займёмся сегодня?", "Hello! How are you? What shall we do today?"]],
  bye: [["Xayr! Yana keling, kutib qolaman.", "Пока! Приходите ещё, буду ждать.", "Bye! Come back soon, I'll be waiting."], ["Mayli, xayr! Yaxshi gaplashdik.", "Хорошо, пока! Славно поговорили.", "All right, bye! That was a nice talk."]],
  wait: [["Hmm, o'ylab ko'ray.", "Хм, дайте подумать.", "Hmm, let me think."], ["Xo'sh, bir daqiqa.", "Так, минутку.", "Right, one moment."], ["Hozir aytaman.", "Сейчас скажу.", "Let me see."], ["Mana hozir, hozir.", "Сейчас, сейчас.", "Just a second."]], sorry: [["Voy, kechirasiz.", "Ой, извините.", "Oh, sorry."]], happy: [["Ajoyib!", "Отлично!", "Lovely!"], ["Juda yaxshi savol!", "Хороший вопрос!", "Good question!"]], proud: [["Barakalla!", "Молодец!", "Well done!"]], love: [["Voy, rahmat!", "Ой, спасибо!", "Oh, thank you!"]], wink: [["Qani, tayyormisiz?", "Ну что, готовы?", "Ready?"]],
};
const FEEL: Partial<Record<string, Mood>> = { right: "proud", wrong: "sorry", hello: "happy", bye: "wink", wait: "think" };
export function cry(kind: keyof typeof CRY, locale: Locale, random = Math.random): Say[] { const all = CRY[kind]; return all ? [{ text: pick(all[Math.floor(random() * all.length)], locale), lang: locale, mood: FEEL[kind] ?? (kind as Mood) }] : []; }
export const isBye = (heard: string) => /^(xayr|hayr|tugat\S*|yetarli|to'xta\S*|bo'ldi|пока|до свидания|хватит|стоп|закончим|bye|goodbye|good bye|stop|that's all)([\s.!,]|$)/.test(norm(heard)) && heard.trim().split(/\s+/).length < 5;

const NUMBER = [/^(1|a|birinchi\S*|bir|первый|первое|один|first|one|won)$/, /^(2|b|ikkinchi\S*|ikki|второй|второе|два|second|two|to|too)$/, /^(3|c|uchinchi\S*|uch|третий|третье|три|third|three)$/, /^(4|d|to'rtinchi\S*|to'rt|четвертый|четвертое|четыре|fourth|four|for)$/];
const apart = (a: string, b: string) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
/** Which answer of a quiz the person said: the words themselves, almost the same words, or its number. -1 when none. */
export function chosen(heard: string, options: string[]): number {
  const plain = (s: string) => norm(s).replace(/[^\p{L}\d' ]/gu, "").replace(/'/g, "").trim(), said = plain(heard), all = options.map(plain); if (!said) return -1;
  const same = all.indexOf(said); if (same >= 0) return same;
  const inside = all.flatMap((o, i) => (o && ` ${said} `.includes(` ${o} `) ? [i] : [])).sort((a, b) => all[b].length - all[a].length); if (inside.length) return inside[0];
  const close = all.map((o, i) => [apart(said, o) / Math.max(said.length, o.length), i]).sort((a, b) => a[0] - b[0]); if (close[0][0] <= 0.3 && (close[1]?.[0] ?? 1) - close[0][0] > 0.1) return close[0][1];
  const words = norm(heard).replace(/[^\p{L}\d' ]/gu, "").split(" "), number = NUMBER.findIndex((n) => words.some((w) => n.test(w))); return words.length < 5 && number < options.length ? number : -1;
}

const pairs = (list: string) => list.split(" ").map((x) => x.split("="));
const RU = pairs("o'=у g'=г yo=ё yu=ю ya=я ye=е sh=ш ch=ч ng=нг ts=ц a=а b=б d=д f=ф g=г h=х i=и j=дж k=к l=л m=м n=н o=о p=п q=к r=р s=с t=т u=у v=в x=х y=й z=з c=к w=в '="), TR = pairs("o'=ö g'=g sh=ş ch=ç x=h q=k j=c w=v '=");
const swap = (text: string, table: string[][]) => { const s = text.replace(/[\u2019\u2018\u02bb\u02bc`\u00b4]/g, "'").toLowerCase(); let out = ""; for (let i = 0; i < s.length;) { const hit = table.find(([from]) => s.startsWith(from, i)); if (hit) { out += hit[1]; i += hit[0].length; } else { out += s[i] === "e" && table === RU ? (/[\p{L}']/u.test(s[i - 1] ?? "") ? "е" : "э") : s[i]; i++; } } return out; };
/** Uzbek spelled so that a Russian or a Turkish voice says it understandably. */
export const forRussian = (uz: string) => (/[\u0400-\u04ff]/.test(uz) ? uz.replace(/ў/g, "у").replace(/қ/g, "к").replace(/ғ/g, "г").replace(/ҳ/g, "х").replace(/Ў/g, "У").replace(/Қ/g, "К").replace(/Ғ/g, "Г").replace(/Ҳ/g, "Х") : swap(uz, RU));
export const forTurkish = (uz: string) => swap(uz, TR);

/** The mouth at every sound. `open`: how far; `round`: lips forward; `wide`: lips stretched; `bite`: the lower lip at the upper teeth; `shut`: both lips closed. */
export type Sound = { open: number; round: number; wide: number; bite: number; shut: number };
const sound = (open: number, round = 0, wide = 0, bite = 0, shut = 0): Sound => ({ open, round, wide, bite, shut }), QUIET = sound(0);
const SOUND: Record<string, Sound> = {}, PAIR: Record<string, Sound> = {};
for (const [letters, s] of [["aаяâ", sound(1, 0.05, 0.1)], ["oоё", sound(0.72, 0.8)], ["eеэ", sound(0.55, 0, 0.6)], ["iиыyй", sound(0.34, 0, 0.9)], ["uуюўöü", sound(0.4, 1)], ["mbpмбп", sound(0, 0.05, 0, 0, 1)], ["fvфв", sound(0.12, 0, 0.1, 1)], ["w", sound(0.2, 0.95)],
  ["lrnлрн", sound(0.3, 0, 0.2)], ["szcсзцç", sound(0.2, 0, 0.6)], ["jжшщчş", sound(0.24, 0.6)], ["tdkgqhxткгқғхҳ", sound(0.26, 0.05, 0.15)]] as [string, Sound][]) for (const c of letters) SOUND[c] = s;
for (const [pairs, s] of [["o'", sound(0.5, 0.95)], ["g' ng gh", SOUND.g], ["sh ch", SOUND.ш], ["ph", SOUND.f], ["oo ou", SOUND.u], ["ee ea ie", SOUND.i], ["wh", SOUND.w], ["th", sound(0.26, 0, 0.3)]] as [string, Sound][]) for (const p of pairs.split(" ")) PAIR[p] = s;
/** How far the mouth is open at a sound that is `loud` (0 to 1). The lips stay closed for most of an m, b or p: a touch of a moment would not be seen. */
export const opening = (s: Sound, loud: number) => Math.min(1, loud * (0.1 + 0.95 * s.open)) * (1 - Math.min(1, s.shut * 1.7));
/** Two letters that are one sound have the same shape on both of them. */
const soundAt = (s: string, i: number): Sound => PAIR[s.slice(i, i + 2)] ?? (i ? PAIR[s.slice(i - 1, i + 1)] : undefined) ?? SOUND[s[i]] ?? (/\d/.test(s[i] ?? "") ? sound(0.5, 0.3) : QUIET);
/** Follows a text at `speed` letters a second; `sync` corrects it when the browser says which word is being read. */
export function lips(text: string, speed: number) {
  const s = text.toLowerCase().replace(/[\u2019\u2018\u02bb\u02bc`]/g, "'"), when: number[] = []; let total = 0;
  for (const c of s) { when.push(total); total += /[.!?]/.test(c) ? 5 : /[,;:]/.test(c) ? 3 : /\s/.test(c) ? 0.7 : /[\p{L}\d]/u.test(c) ? 1 : 0.2; }
  let shift = 0;
  return {
    seconds: total / speed,
    sync(index: number, now: number) { shift = (when[Math.min(index, s.length - 1)] ?? 0) - now * speed; },
    at(now: number): Sound & { index: number } {
      const p = now * speed + shift; if (p >= total || !s) return { ...QUIET, index: s.length };
      let i = 0, j = when.length - 1; while (i < j) { const mid = (i + j + 1) >> 1; if (when[mid] <= p) i = mid; else j = mid - 1; }
      const a = soundAt(s, i), b = soundAt(s, i + 1), k = Math.min(1, Math.max(0, (p - when[i]) / ((when[i + 1] ?? total) - when[i] || 1))), mix = (key: keyof Sound) => a[key] + (b[key] - a[key]) * k;
      return { open: mix("open"), round: mix("round"), wide: mix("wide"), bite: mix("bite"), shut: mix("shut"), index: i };
    },
  };
}
export { COLOUR };
