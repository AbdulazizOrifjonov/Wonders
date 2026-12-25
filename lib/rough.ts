// A translation without internet. First the sentences the site already has in all three languages, then rules for simple sentences between English
// and Uzbek (lib/into-uz.ts, lib/into-en.ts), then the dictionary word by word. It is only roughly right, and the page says so.
import * as forms from "../content/forms.ts";
import * as grammar from "../content/grammar.ts";
import * as lessons from "../content/lessons.ts";
import { moreExamples } from "../content/more-examples.ts";
import * as moreRules from "../content/more-rules.ts";
import * as talk from "../content/talk.ts";
import * as tenses from "../content/tenses.ts";
import { gloss } from "./gloss.ts";
import { intoEnglish } from "./into-en.ts";
import { intoUzbek } from "./into-uz.ts";
import { spoken } from "./target.ts";
import { LANGS, type Lang } from "./text.ts";

/** What people say every day; the first Uzbek and Russian wording is the one that is shown. */
const SAID = `How are you?|Yaxshimisiz?;Qalaysiz?;Qandaysiz?;Ahvolingiz qalay?|Как дела?;Как вы?
How are you doing?|Ishlaringiz qalay?|Как ваши дела?
I'm fine, thank you.|Yaxshiman, rahmat.|Хорошо, спасибо.
Thank you very much.|Katta rahmat.;Sizga katta rahmat.|Большое спасибо.
Thank you.|Rahmat.|Спасибо.
You're welcome.|Arzimaydi.|Пожалуйста.;Не за что.
You are welcome.|Arzimaydi.|Пожалуйста.
Nice to meet you.|Tanishganimdan xursandman.;Tanishganimdan mamnunman.|Приятно познакомиться.
Good morning.|Xayrli tong.|Доброе утро.
Good afternoon.|Xayrli kun.|Добрый день.
Good evening.|Xayrli kech.|Добрый вечер.
Good night.|Xayrli tun.|Спокойной ночи.
Hello.|Salom.;Assalomu alaykum.|Здравствуйте.;Привет.
Goodbye.|Xayr.|До свидания.
See you later.|Keyinroq ko'rishguncha.;Ko'rishguncha.|До встречи.;Увидимся.
See you tomorrow.|Ertaga ko'rishguncha.|До завтра.
Excuse me.|Kechirasiz.;Uzr.|Извините.
I'm sorry.|Kechirasiz.;Meni kechiring.|Простите.;Мне жаль.
I am sorry.|Kechirasiz.|Простите.
Happy birthday!|Tug'ilgan kuningiz bilan!|С днём рождения!
Happy New Year!|Yangi yilingiz bilan!|С Новым годом!
Congratulations!|Tabriklayman!|Поздравляю!
Good luck!|Omad!;Omad tilayman!|Удачи!
What's your name?|Ismingiz nima?;Sizning ismingiz nima?|Как вас зовут?;Как тебя зовут?
What is your name?|Ismingiz nima?|Как вас зовут?
Where are you from?|Qayerdansiz?;Siz qayerdansiz?|Откуда вы?
How old are you?|Yoshingiz nechada?;Necha yoshdasiz?|Сколько вам лет?
What time is it?|Soat necha bo'ldi?;Soat necha?|Который час?
How much is it?|Bu qancha turadi?;Necha pul?;Qancha turadi?|Сколько это стоит?
How much does it cost?|Bu qancha turadi?|Сколько это стоит?
I don't know.|Bilmayman.|Я не знаю.;Не знаю.
I don't understand.|Tushunmadim.;Tushunmayapman.|Я не понимаю.;Не понимаю.
I understand.|Tushundim.;Tushunaman.|Я понимаю.;Понимаю.
Can you help me?|Menga yordam bera olasizmi?;Yordam bera olasizmi?|Можете мне помочь?;Вы можете мне помочь?
Help me, please.|Iltimos, menga yordam bering.|Помогите мне, пожалуйста.
Of course.|Albatta.|Конечно.
No problem.|Muammo emas.;Hechqisi yo'q.|Без проблем.;Ничего страшного.
Never mind.|Hechqisi yo'q.|Ничего.
I love you.|Men sizni sevaman.;Men seni sevaman.|Я тебя люблю.;Я люблю тебя.
I miss you.|Sizni sog'indim.;Seni sog'indim.|Я скучаю по тебе.
Do you speak English?|Inglizcha gapirasizmi?;Siz inglizcha gapirasizmi?|Вы говорите по-английски?
I speak a little English.|Men ozgina inglizcha gapiraman.|Я немного говорю по-английски.
Please speak more slowly.|Iltimos, sekinroq gapiring.|Говорите, пожалуйста, медленнее.
Where is the toilet?|Hojatxona qayerda?|Где туалет?
What are you doing?|Nima qilyapsiz?|Что вы делаете?;Что ты делаешь?
What happened?|Nima bo'ldi?|Что случилось?
Welcome!|Xush kelibsiz!|Добро пожаловать!
Have a nice day!|Kuningiz xayrli o'tsin!|Хорошего дня!
Enjoy your meal!|Yoqimli ishtaha!;Osh bo'lsin!|Приятного аппетита!
Get well soon!|Tezroq sog'ayib keting!|Выздоравливайте!
Take care!|O'zingizni ehtiyot qiling!|Берегите себя!
I agree.|Roziman.;Men roziman.|Я согласен.
I am hungry.|Qornim och.;Qornim ochdi.|Я голоден.
I am thirsty.|Chanqadim.|Я хочу пить.
I am tired.|Charchadim.;Men charchadim.|Я устал.
Let's go.|Ketdik.;Yuring.|Пойдём.;Пошли.
Wait a minute.|Bir daqiqa kuting.|Подождите минуту.
Be careful!|Ehtiyot bo'ling!|Осторожно!`;
const key = (s: string) => s.toLowerCase().replace(/[‘’ʻʼ`]/g, "'").replace(/ё/g, "е").replace(/[^\p{L}\p{N}' ?]+/gu, " ").replace(/\s+/g, " ").trim();
let known: Record<Lang, Map<string, string[]>> | undefined;
/** Every sentence of the site that stands there in three languages: [English, Uzbek, Russian]. */
function memory() {
  if (known) return known; const all: Record<Lang, Map<string, string[]>> = { en: new Map(), uz: new Map(), ru: new Map() }, cyr = /[Ѐ-ӿ]/, met = new Set<unknown>();
  const keep = (lang: Lang, s: string, line: string[]) => { const k = key(s); if (k && !all[lang].has(k)) all[lang].set(k, line); };
  for (const row of SAID.split("\n")) { const [en, uz, ru] = row.split("|").map((x) => x.split(";")), line = [en[0], uz[0], ru[0]]; keep("en", en[0], line); for (const x of uz) keep("uz", x, line); for (const x of ru) keep("ru", x, line); }
  const walk = (x: unknown): void => {
    if (!x || typeof x !== "object" || x instanceof RegExp || met.has(x)) return; met.add(x);
    if (Array.isArray(x) && x.length === 3 && x.every((s) => typeof s === "string") && /[.!?]$/.test(x[0]) && !x[0].includes("\n") && !cyr.test(x[0] + x[1]) && cyr.test(x[2])) { keep("en", x[0], x); keep("uz", x[1], x); keep("ru", x[2], x); return; }
    for (const v of Array.isArray(x) ? x : Object.values(x)) walk(v);
  };
  walk([forms, grammar, lessons, moreExamples, moreRules, talk, tenses].map((m) => ({ ...m }))); return (known = all);
}
/** Word by word, for what no rule fits: better than nothing, and the page shows the words themselves below. */
const literal = (s: string, to: Lang) => gloss(s).map((p) => { const x = p.word ? (to === "en" ? p.word : to === "ru" ? p.ru || p.uz : p.uz || p.ru) : undefined; return x === undefined ? p.text : /^\(.*\)$|^-/.test(x) ? "" : x.split(/[,;(]/)[0].trim(); }).join("").replace(/\s+/g, " ").replace(/ ([.,!?])/g, "$1").trim();
const place = { en: 0, uz: 1, ru: 2 };

/** One sentence, and whether it was understood as a whole. */
export function sentence(s: string, from: Lang, to: Lang): { text: string; whole: boolean } {
  const line = memory()[from].get(key(s)); if (line) return { text: line[place[to]], whole: true };
  let own: string | null = null; try { own = from === "en" && to === "uz" ? intoUzbek(s) : from === "uz" && to === "en" ? intoEnglish(s) : null; } catch { /* a sentence the rules did not foresee */ }
  return own ? { text: own, whole: true } : { text: literal(s, to), whole: false };
}
/** Null when not one sentence was understood: then the words one by one tell more than a heap of them. */
export function rough(text: string, to: Lang): string | null {
  const from = spoken(text); if (from === to || !LANGS.includes(to)) return null; let whole = 0, all = 0;
  const out = text.split(/(\n+)/).map((line) => (/^\n*$/.test(line) ? line : (line.match(/[^.!?…]+[.!?…]*["»”]?\s*/g) ?? [line]).map((s) => { if (!s.trim()) return s; const x = sentence(s.trim(), from, to); all++; if (x.whole) whole++; return x.text + (/\s$/.test(s) ? " " : ""); }).join(""))).join("");
  return whole * 2 >= all && all ? out.trim() : null;
}
