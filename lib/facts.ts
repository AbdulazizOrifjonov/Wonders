// Questions that are not about words, answered without any key: sums, the date and time, and Wikipedia for the rest.
import type { Lang } from "./text.ts";
import { digits } from "./write.ts";

export type Fact = { text: string; link?: { href: string; label: string } };
const LOCALE: Record<Lang, string> = { uz: "uz-Latn-UZ", ru: "ru-RU", en: "en-GB" };
const SIGNS: [RegExp, string][] = [[/\s*ning kvadrati|\s*squared\b|\s*в квадрате/gi, "^2"], [/(\d+(?:[.,]\d+)?)\s*(?:%|foiz|процент\S*|percent)\s*(?:dan|ning|от|of|\s)*\s*(?=\d)/gi, "($1/100)*"], [/(\d+(?:[.,]\d+)?)\s*(?:ning|dan|от|of)?\s*(\d+(?:[.,]\d+)?)\s*(?:%\S*|foiz\S*)/gi, "$1*$2/100"], [/(\d)\s*(?:ni|ga|ning)(?=\s)/gi, "$1"], [/(\d+)\s+(\d+)\s+(?:ko'paytirs\S*|ko'paytir\S*|ko'payt\S*)/gi, "$1*$2"], [/(\d+)\s+(\d+)\s+(?:bo'lsa\S*|bo'ling|bo'lganda)/gi, "$1/$2"], [/(\d+)\s+(\d+)\s+(?:qo'shs\S*|qo'sh\S*)/gi, "$1+$2"], [/\b(ko'paytiruv|karra|multiplied by|times|x)\b|×|·|умножить на|умножь на/gi, "*"], [/\b(bo'linadi|divided by|over)\b|÷|:|разделить на|делить на/gi, "/"], [/\b(qo'shuv|plyus|plus|and)\b|плюс/gi, "+"], [/\b(ayiruv|minus|take away)\b|минус|−|–/gi, "-"]];
/** The value of a sum such as "(2+3)*4", or null. Written out by hand: a message of a visitor must never be run as code. */
export function sum(text: string): number | null {
  const s = text.replace(/\s+/g, "").replace(/,/g, "."); let i = 0; if (!/^[\d.+\-*/^()]+$/.test(s) || !/\d[+\-*/^)]/.test(s) || s.length > 80) return null;
  const atom = (): number => { if (s[i] === "-") { i++; return -power(); } if (s[i] === "(") { i++; const v = add(); if (s[i++] !== ")") throw 0; return v; } const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return Number(m[0]); };
  const power = (): number => { const a = atom(); if (s[i] === "^") { i++; return a ** power(); } return a; };
  const times = (): number => { let a = power(); while (s[i] === "*" || s[i] === "/") a = s[i++] === "*" ? a * power() : a / power(); return a; };
  const add = (): number => { let a = times(); while (s[i] === "+" || s[i] === "-") a = s[i++] === "+" ? a + times() : a - times(); return a; };
  try { const v = add(); return i === s.length && Number.isFinite(v) ? Number(v.toPrecision(12)) : null; } catch { return null; }
}
const ASKED = /(nechchi|necha|qancha|nechiga teng|teng|bo'ladi|bo'lsa|hisobla\S*|сколько|будет|равно|посчитай|чему|how much|what is|what's|is|equals?|calculate|count|[?=!.]+$)/gi;
/** Sums, today's date and the time. */
export function quick(message: string, l: Lang, now = new Date()): Fact | null {
  const typed = digits(message.replace(/[\u2019\u2018\u02bb\u02bc`]/g, "'").replace(/(\d)[ \u00a0](?=\d{3}\b)/g, "$1"), l, true).replace(/(\d)[\u00a0,](?=\d{3}\b)/g, "$1"), plain = SIGNS.reduce((x, [from, to]) => x.replace(from, to), typed.toLowerCase()).replace(ASKED, " ").trim(), value = /\d/.test(plain) ? sum(plain) : null;
  if (value !== null) return { text: `${plain.replace(/\s+/g, "").replace(/([+*/-])/g, " $1 ").replace(/\*/g, "×").replace(/\//g, "÷").replace(/\( /g, "(").replace(/ \)/g, ")").trim()} = **${value.toLocaleString(l === "en" ? "en-GB" : "ru-RU", { maximumFractionDigits: 6 })}**` };
  const zone = "Asia/Tashkent", m = message.toLowerCase();
  if (!/deb |so'ra|inglizcha|aytil|aytam|по-английски|спросить|сказать|\b(ask|say)\b/.test(m) && /soat (necha|nech)|necha bo'ldi soat|который час|сколько времени|what time|the time now/.test(m)) return { text: { uz: "Toshkentda hozir soat **{x}**.", ru: "В Ташкенте сейчас **{x}**.", en: "It is **{x}** in Tashkent now." }[l].replace("{x}", now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: zone })) };
  if (/bugun (qaysi|qanday|nechanchi|necha|sana|kun)|bugungi sana|какой сегодня|какое сегодня|сегодняшн\S+ дата|what day is|today's date|what is the date/.test(m)) return { text: { uz: "Bugun **{x}**.", ru: "Сегодня **{x}**.", en: "Today is **{x}**." }[l].replace("{x}", l === "uz" ? uzDate(now, zone) : now.toLocaleDateString(LOCALE[l], { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zone })) };
  return null;
}
const DAYS = "yakshanba dushanba seshanba chorshanba payshanba juma shanba".split(" "), MONTHS = "yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr".split(" ");
const uzDate = (now: Date, timeZone: string) => { const [y, m, d] = now.toLocaleDateString("en-CA", { timeZone }).split("-").map(Number); return `${y}-yil ${d}-${MONTHS[m - 1]}, ${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}`; };

const EMPTY = new Set("nima kim qayer qayerda qachon qanday qaysi nega nimaga necha nechta qancha haqida menga ayt aytib ber bering degani bu va bilan uchun edi ekan hozir eng kerak mumkin что кто где когда как какой какая какие почему зачем сколько про такое это расскажи мне и в на о об из the a an is are was were who what where when why how which did do does of in on to for about tell me and many much bo'lgan bo'ladi kimlar nimalar aytchi gapir gapirib gapiring so'zlab ma'lumot bilasan bilasanmi bilasizmi расскажите знаешь about tushuntir tushuntirib iltimos такой такая такое такие был была было были есть объясни пожалуйста please explain".split(" "));
const words = (s: string) => s.toLowerCase().normalize("NFD").replace(/\u0301/g, "").normalize("NFC").replace(/[\u2019\u2018\u02bb\u02bc`]/g, "'").split(/[^\p{L}\d']+/u).filter((w) => w.length > 1 && !EMPTY.has(w));
const root = (w: string) => w.slice(0, Math.max(4, Math.ceil(w.length * 0.7)));
type Page = { title: string; index: number; extract?: string; fullurl: string };
const VAGUE = /refers? to:|may refer to|может означать|quyidagi ma'nolar|ma'nolarni bildir/i, ASIDE = /^Vikipediyada |Bu maqola .* haqida|sahifaga o'ting|boshqa ma'nolari uchun|другие значения|other uses/i;
const plain = (s: string) => s.replace(/={2,}[^=\n]*={2,}/g, " ").replace(/\u0301/g, "").replace(/[\u02bb\u02bc\u2019]/g, "'").replace(/\s+/g, " ").trim();
/** "Why is the sky blue?" must not be answered with a film of that name. */
const WORK = /фильм|альбом|песн[яи]|сингл|телесериал|роман |повесть|\bfilm\b|\bmovie\b|\balbum\b|\bsong\b|\bsingle by\b|\btv series\b|\bnovel\b|badiiy film|albomi?\b|qo'shig'i|seriali?\b/i;
/** The page that speaks about most of the words of the question; an answer about something else is worse than none. */
export function best(question: string, pages: Page[], strict = false): Page | null {
  const asked = [...new Set(words(question).map(root))]; if (!asked.length) return null;
  const scored = pages.filter((p) => (p.extract ?? "").length > 40 && !VAGUE.test(p.extract!)).map((p) => { const title = words(p.title).map(root), body = words(p.extract!).map(root), hit = asked.filter((a) => title.some((t) => t.startsWith(a) || a.startsWith(t)) || body.some((b) => b.startsWith(a) || a.startsWith(b))).length, own = asked.filter((a) => title.some((t) => t.startsWith(a) || a.startsWith(t))).length / Math.max(1, title.length); return { p, score: hit / asked.length + own * 0.3 - p.index * 0.02 - (WORK.test(plain(p.extract!).slice(0, 140)) && !WORK.test(question) ? 0.6 : 0), hit: hit / asked.length }; }).sort((a, b) => b.score - a.score);
  if (strict) return scored.find((x) => x.hit === 1 && words(x.p.title).every((t) => asked.some((a) => t.startsWith(a))))?.p ?? null;
  return scored[0] && scored[0].hit >= (asked.length < 3 ? 1 : 0.6) ? scored[0].p : null;
}
let line: Promise<unknown> = Promise.resolve(); // Wikipedia asks for one request at a time
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const said = new Map<string, Fact | null>();
/** A short answer from Wikipedia in the reader's language, with its page as the source. */
export async function wiki(question: string, l: Lang, signal: AbortSignal, host = `https://${l}.wikipedia.org`, strict = false): Promise<Fact | null> {
  const search = words(question).slice(0, 10).join(" "), key = `${host} ${search}`; if (!search) return null; if (said.has(key)) return said.get(key)!;
  const get = (more: Record<string, string>): Promise<Page[]> => {
    const url = `${host}/w/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", prop: "extracts|info", inprop: "url", explaintext: "1", exchars: "1000", ...more })}`;
    const mine = line.then(async () => { for (let i = 0; ; i++) { const res = await fetch(url, { signal, headers: { "User-Agent": "WondersDictionary/1.0" } }); if ((res.status === 429 || res.status > 499) && i < 2) { await res.body?.cancel(); await pause(1200); continue; } if (!res.ok) throw new Error(`Wikipedia answered ${res.status}`); return ((await res.json()).query?.pages ?? []) as Page[]; } });
    line = mine.catch(() => {}); return mine;
  };
  // A short question is often just the name of a page ("Quyosh nima?"), which the search does not always put first.
  const good = (p: Page) => shown(p).length > 30 && !VAGUE.test(plain(p.extract!)), named = search.split(" ").length < 4 ? (await get({ titles: search.replace(/(^| )\p{L}/gu, (c) => c.toUpperCase()), redirects: "1" })).find(good) : undefined;
  const page = named ?? best(question, (await get({ generator: "search", gsrsearch: search, gsrlimit: "5", exlimit: "5", exintro: "1" })).filter(good), strict);
  const fact = page ? { text: shown(page), link: { href: page.fullurl, label: `${{ uz: "Vikipediya", ru: "Википедия", en: "Wikipedia" }[l]}: ${page.title.replace(/[\u02bb\u02bc]/g, "'")}` } } : null;
  said.set(key, fact); if (said.size > 300) said.delete(said.keys().next().value!); return fact;
}
const EASY: Record<Lang, string> = { uz: "O'zbekcha manbadan topmadim, lekin oson inglizcha ensiklopediyada bor. O'qib ko'ring, bu ayni paytda mashq ham bo'ladi:", ru: "В русском источнике не нашлось, но есть в энциклопедии на простом английском. Прочитайте, заодно и потренируетесь:", en: "" };
/** When the reader's own Wikipedia is silent: the one in simple English, found by the translated words of the question. All of them must be on the page. */
export async function easy(keys: string[], l: Lang, signal: AbortSignal): Promise<Fact | null> {
  const fact = words(keys.join(" ")).length ? await wiki(keys.join(" "), "en", signal, "https://simple.wikipedia.org", true) : null;
  return fact && { text: `${EASY[l]}\n${fact.text}`, link: fact.link && { ...fact.link, label: fact.link.label.replace("Wikipedia:", "Simple English Wikipedia:") } };
}
/** The first three sentences without the notes for editors and readers. */
const shown = (p: Page) => plain(p.extract ?? "").replace(/\((?=[^()]*(?:МФА|IPA|;))[^()]*\)/g, "").replace(/\(\s*[;,:]*\s*\)/g, "").replace(/\s+/g, " ").replace(/ ([,.;])/g, "$1").split(/(?<=[^\s.]{3}[.!?])\s+(?=[\p{Lu}«"'])/u).filter((x) => !ASIDE.test(x) && !/(\.\.\.|…)$/.test(x)).slice(0, 3).join(" ").trim();
