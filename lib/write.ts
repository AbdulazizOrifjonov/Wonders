// Dictated text the way a person would type it: "yuz foiz" becomes 100%, "yigirma besh" becomes 25, "five dollars" becomes $5.
// Browsers give the words as they were heard, each in its own manner. Small lonely numbers stay words: "bir kitob", "one of us".
import type { Lang } from "./text.ts";

type Value = { n: number; kind: "unit" | "teen" | "ten" | "hundred" | "big"; /** Uzbek and Russian endings that stay after the number */ tail?: string; /** "двадцать пятого", "twenty fifth": only a longer number or a date is written in digits */ order?: boolean };
const list = (kind: Value["kind"], words: string) => words.split(" ").map((x) => { const [w, n] = x.split("="); return [w, { n: Number(n), kind }] as const; });
const NUMBER: Record<Lang, Map<string, Value>> = {
  uz: new Map([...list("unit", "nol=0 bir=1 ikki=2 uch=3 to'rt=4 besh=5 olti=6 yetti=7 sakkiz=8 to'qqiz=9"), ...list("ten", "o'n=10 yigirma=20 o'ttiz=30 qirq=40 ellik=50 oltmish=60 yetmish=70 sakson=80 to'qson=90"), ...list("hundred", "yuz=100"), ...list("big", "ming=1000 million=1e6 milliard=1e9 trillion=1e12")]),
  ru: new Map([...list("unit", "ноль=0 один=1 одна=1 одно=1 два=2 две=2 три=3 четыре=4 пять=5 шесть=6 семь=7 восемь=8 девять=9"), ...list("teen", "десять=10 одиннадцать=11 двенадцать=12 тринадцать=13 четырнадцать=14 пятнадцать=15 шестнадцать=16 семнадцать=17 восемнадцать=18 девятнадцать=19"), ...list("ten", "двадцать=20 тридцать=30 сорок=40 пятьдесят=50 шестьдесят=60 семьдесят=70 восемьдесят=80 девяносто=90"), ...list("hundred", "сто=100 двести=200 триста=300 четыреста=400 пятьсот=500 шестьсот=600 семьсот=700 восемьсот=800 девятьсот=900"), ...list("big", "тысяча=1000 тысячи=1000 тысяч=1000 миллион=1e6 миллиона=1e6 миллионов=1e6 миллиард=1e9 миллиарда=1e9 миллиардов=1e9")]),
  en: new Map([...list("unit", "zero=0 one=1 two=2 three=3 four=4 five=5 six=6 seven=7 eight=8 nine=9"), ...list("teen", "ten=10 eleven=11 twelve=12 thirteen=13 fourteen=14 fifteen=15 sixteen=16 seventeen=17 eighteen=18 nineteen=19"), ...list("ten", "twenty=20 thirty=30 forty=40 fifty=50 sixty=60 seventy=70 eighty=80 ninety=90"), ...list("hundred", "hundred=100"), ...list("big", "thousand=1000 million=1e6 billion=1e9 trillion=1e12")]),
};
// The beginnings of the Russian words for first, second and so on, with the endings they may have.
const ORDERS = new Map<string, Value>([...list("unit", "перв=1 втор=2 трет=3 четверт=4 пят=5 шест=6 седьм=7 восьм=8 девят=9"), ...list("teen", "десят=10 одиннадцат=11 двенадцат=12 тринадцат=13 четырнадцат=14 пятнадцат=15 шестнадцат=16 семнадцат=17 восемнадцат=18 девятнадцат=19"), ...list("ten", "двадцат=20 тридцат=30 сороков=40 пятидесят=50 шестидесят=60 семидесят=70 восьмидесят=80 девяност=90")]);
const ORDER = /^(.+?)(?:ь?[иы]|ь?[ое])?(й|го|му|м|ми|х|я|е|ю|и)$/, MONTH = /^(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)$/;
const NTH = new Map(list("unit", "first=1 third=3 fourth=4 fifth=5 sixth=6 seventh=7 eighth=8 ninth=9")); // "second" is mostly a piece of time
const PERCENT = /^(foiz|protsent|prosent|процент|процента|процентов|percent|per\s?cent)(ga|ni|i|dan|da|ning|lik|igacha|gacha|дан)?$/;
/** Words after which even a small number is written in digits. */
const COUNTED = /^(yosh|yil|kilometr|km|metr|santimetr|sm|gramm|gram|kilogramm|kilogram|kilo|kg|litr|gradus|so'm|sum|dollar|evro|rubl|daqiqa|soniya|bet|sahifa|лет|год|года|километр|метр|сантиметр|грамм|килограмм|кило|литр|градус|доллар|евро|рубл|сум|минут|секунд|страниц|часа(?![а-я])|часов|years?|kilomet\w+|meters?|metres?|centimet\w+|grams?|kilograms?|kilos?|kg|lit(re|er)s?|degrees?|euros?|pounds|minutes?|seconds?|pages?|hours?)/;
const MONEY = /^(dollar|dollars|bucks)$/, plain = (w: string) => w.toLowerCase().replace(/[\u2019\u2018\u02bb\u02bc`\u00b4]/g, "'").replace(/ё/g, "е").replace(/^[^\p{L}\d]+|[^\p{L}\d%']+$/gu, "").replace(/'+$/, "");

function numberOf(word: string, lang: Lang): Value | undefined {
  const w = plain(word), exact = NUMBER[lang].get(w); if (exact) return exact;
  if (lang === "uz") { const m = /^(.+?)(tadan|taga|tasi|tacha|ta|inchi|nchi)$/.exec(w), base = m && NUMBER.uz.get(m[1]); if (base) return { ...base, tail: m[2].endsWith("nchi") ? "-" : ` ${m[2]}` }; }
  if (lang === "ru") { const m = ORDER.exec(w), stem = m && [m[1], m[1].replace(/ь?[аяоеуюыи]$|ь$/, "")].map((x) => ORDERS.get(x)).find(Boolean); if (stem) return { ...stem, tail: `-${m[2]}`, order: true }; }
  const nth = lang === "en" ? NTH.get(w) : undefined; if (nth) return { ...nth, tail: nth.n === 1 ? "st" : nth.n === 3 ? "rd" : "th", order: true };
  return undefined;
}
const spaced = (n: number, lang: Lang) => { const s = String(n); return s.length < 5 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : "\u00a0"); };

/** Reads one number from `at`; returns it with the place after it, or null. */
function readNumber(words: string[], at: number, lang: Lang): { n: number; next: number; tail: string; size: number } | null {
  let total = 0, group = 0, last: Value["kind"] | null = null, i = at, tail = "", big = Infinity, start = at;
  if (lang === "en" && plain(words[i] ?? "") === "a" && /^(hundred|thousand|million)$/.test(plain(words[i + 1] ?? ""))) { group = 1; last = "unit"; i++; start = i; }
  for (; i < words.length; i++) {
    if (lang === "en" && plain(words[i]) === "and" && (last === "hundred" || last === "big")) { const after = numberOf(words[i + 1] ?? "", lang); if (after && (after.kind === "unit" || after.kind === "teen" || after.kind === "ten")) continue; break; }
    const v = numberOf(words[i], lang); if (!v) break;
    if (v.kind === "unit") { if (last === "unit" || last === "teen" || (v.n === 0 && last)) break; group += v.n; }
    else if (v.kind === "teen" || v.kind === "ten") {
      if (lang === "en" && (last === "teen" || last === "ten" || (last === "unit" && group > 20)) && total === 0 && group >= 10 && group < 100 && i === start + (group % 10 && group > 20 ? 2 : 1)) { group = group * 100 + v.n; last = v.kind; continue; } // nineteen ninety, twenty twenty-six
      if (last === "unit" || last === "teen" || last === "ten") break; group += v.n;
    } else if (v.kind === "hundred") { if (v.n !== 100 || lang === "ru") { if (last && last !== "big") break; group += v.n; } else { if (last === "hundred" || (last && last !== "big" && last !== "unit") || group > 9) break; group = (group || 1) * 100; } }
    else { if (v.n >= big) break; total += (group || 1) * v.n; group = 0; big = v.n; }
    last = v.kind; if (v.tail) { tail = v.tail; i++; break; }
    if (/[.,!?;:]$/.test(words[i])) { i++; break; }
  }
  return last && i > start ? { n: total + group, next: i, tail, size: i - at } : null;
}

/** Puts digits, percent signs and money where a person would type them. Safe to use twice on the same text. With `every` small lonely numbers are changed too. */
export function digits(text: string, lang: Lang, every = false): string {
  const words = text.replace(/\b(per) (cent)\b/gi, "percent").replace(/(\p{L})-(?=(?:one|two|three|four|five|six|seven|eight|nine)\b)/giu, "$1 ").replace(/(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(?=(?:first|third|fourth|fifth|sixth|seventh|eighth|ninth)\b)/gi, "$1 ").split(/\s+/).filter(Boolean), out: string[] = [];
  for (let i = 0; i < words.length;) {
    const direct = /^(\d[\d.,\u00a0]*)$/.exec(words[i]), got = direct ? null : readNumber(words, i, lang), next = direct ? i + 1 : got?.next ?? i + 1;
    if (!direct && !got) { out.push(words[i++]); continue; }
    const after = plain(words[next] ?? ""), end = /[.,!?;:]+$/.exec(words[next - 1])?.[0] ?? "", follow = /[.,!?;:]+$/.exec(words[next] ?? "")?.[0] ?? "", figure = direct ? direct[1].replace(/[.,]$/, "") : spaced(got!.n, lang), part = !end || !!direct ? PERCENT.exec(after) : null;
    if (part && !got?.tail) { out.push(`${figure}%${part[2] ?? ""}${follow}`); i = next + 1; continue; }
    if (lang === "en" && !end && MONEY.test(after)) { out.push(`$${figure}${follow}`); i = next + 1; continue; }
    if (direct) { out.push(words[i++]); continue; }
    const only = got!.size === 1 ? numberOf(words[i], lang)! : null, counted = !end && COUNTED.test(after), date = lang === "ru" && !end && MONTH.test(after); if (date && got!.tail) got!.tail = "";
    const keep = only && (only.order ? !date : !every && !counted && (only.kind === "unit" || only.kind === "big" || (only.kind === "hundred" && !got!.tail) || (lang === "uz" && only.n < 10)));
    if (keep) out.push(words[i]); else out.push(`${figure}${got!.tail}${end}`); // a lonely "bir", "ming rahmat" or "yuz" (a face, too) stays a word
    i = next;
  }
  return out.join(" ").replace(/(\d)- (?=\p{L})/gu, "$1-");
}

const ASKS = { uz: /(^|\s)(nima\S*|kim\S*|qanday\S*|qanaqa\S*|nega|nimaga|nechta|necha\S*|qancha\S*|qachon\S*|qayer\S*|qaer\S*|qani|qaysi\S*)(\s|$)|\S(mi|midi|mikin)$/i, ru: /^(а |и |ну )?(что|кто|как|какой|какая|какое|какие|где|когда|почему|зачем|сколько|куда|откуда|чем|можно ли|правда ли)(\s|$)|\sли(\s|$)/i, en: /^(so |and |but )?(what|who|whose|how|which|where|when|why|do|does|did|is|are|am|was|were|can|could|will|would|should|may|have|has)\s/i };
/** A capital letter at the start and a mark at the end, when the recogniser gave none. */
export function sentence(text: string, lang: Lang): string {
  const s = text.trim(); if (!s) return s;
  const last = s.split(/(?<=[.!?])\s+/).at(-1)!, first = s.replace(/^\p{Ll}/u, (c) => c.toUpperCase()).replace(/([.!?]\s+)(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());
  return /[.!?…:]$/.test(s) ? first : s.split(/\s+/).length < 3 && !ASKS[lang].test(last) ? first : `${first}${ASKS[lang].test(last) ? "?" : "."}`;
}
