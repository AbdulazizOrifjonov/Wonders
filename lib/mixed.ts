// People mix languages when they speak: "menga xorosho degan so'z va yuniversiti kerak". The recogniser writes everything
// with the letters of one language; here an English word gets its English spelling back and a Russian one its Cyrillic.
// Only words that the chosen language does not know are touched, and only when the sound fits one English word closely.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bases, knows, listOf } from "./dictionary.ts";
import { stems } from "./stems.ts";
import { norm, uzToLatin, type Lang } from "./text.ts";
import { bare, type Known, type Word } from "./tongues.ts";
import { digits, sentence } from "./write.ts";

// Russian that is often heard inside Uzbek speech, with other ways of hearing it.
const RUSSIAN = `хорошо спасибо:spasiba привет:privyet пожалуйста:pajalusta,pojaluysta,pajaluysta конечно:koneshno,kaneshna здравствуйте:zdravstvuyte,zdrastvuyte,zdraste здравствуй:zdravstvuy нормально:narmalna,normalna отлично ладно:ladna понятно:panyatna,ponyatna короче:karoche,korochi,karochi вообще:vobshe,voobshe,vapshe,vaapshe можно:mojna нельзя:nelzya сегодня:sevodnya,sivodnya завтра:zaftra вчера:fchera
извините:izvinite,izvinyite извини простите давай давайте потом:patom сейчас:seychas,sichas щас:shas ничего:nichevo,nichego что:shto,chto как:kak дела:dela,dila какой:kakoy какая:kakaya когда:kagda,kogda почему:pochemu,pachimu где:gde тоже:toje очень:ochen,ochin хороший:xoroshiy,harashiy плохо:ploxo,ploho правильно:pravilno,pravilna неправильно:nepravilno значит:znachit,znachet например:naprimer может:mojet наверное:navernoye,navernaye,navernoe просто:prosto,prosta точно:tochno,tochna
молодец:molodets,maladets,molodes,malades понимаю:ponimayu,panimayu знаю:znayu люблю:lyublyu,lublu говорить:govorit,gavarit слово:slovo,slova спокойной:spokoynoy ночи:nochi доброе:dobroye,dobroe утро:utro добрый:dobriy день:den вечер:vecher всегда:vsegda,fsegda никогда:nikogda,nikagda быстро:bistro,bistra медленно:medlenno,medlenna работа:rabota,rabotayu учитель:uchitel студент красиво:krasivo,krasiva красивый:krasiviy погода:pogoda,pagoda свидания:svidaniya,svidanya пока:poka,paka`;
const ALONE = new Set("как что где день пока слово студент потом дела утро ночи вечер работа погода тоже может просто давай".split(" ")); // short or doubtful: only next to other Russian words
const ear = (latin: string) => latin.replace(/h(?![a-z]*$)|^h/g, (h, i: number, all: string) => (/[sc]/.test(all[i - 1] ?? "") ? h : "x")).replace(/o/g, "a").replace(/ye/g, "e").replace(/(.)\1/g, "$1");
let russian: Map<string, string> | undefined;
const heardRussian = (word: string) => {
  russian ??= new Map(RUSSIAN.trim().split(/\s+/).flatMap((x) => { const [ru, more] = x.split(":"); return [uzToLatin(ru), ...(more?.split(",") ?? [])].map((w) => [ear(w), ru] as const); }));
  return russian.get(ear(word));
};

// Sounds of an English word: X is the weak vowel, A stands between a and e, E is the vowel of "her", 1 is the one of "day".
const OF_IPA: [RegExp, string][] = [[/[ˈˌ.ː()\s/ʔ̩̯‿]/g, ""], [/tʃ|t͡ʃ/g, "C"], [/dʒ|d͡ʒ|ʒ/g, "J"], [/ʃ/g, "S"], [/θ/g, "t"], [/ð/g, "d"], [/ŋ/g, "ng"], [/[ɹɾ]/g, "r"], [/ɫ/g, "l"], [/ɡ/g, "g"], [/w/g, "v"], [/ɝ/g, "Er"], [/ɚ/g, "Xr"], [/eɪ/g, "1"], [/aɪ/g, "ay"], [/[əo]ʊ/g, "o"], [/aʊ/g, "au"], [/ɔɪ/g, "oy"], [/j/g, "y"], [/ɪ/g, "i"], [/ɛ/g, "e"], [/ə/g, "X"], [/ɜ/g, "E"], [/æ/g, "A"], [/[ɑʌ]/g, "a"], [/[ɒɔ]/g, "o"], [/ʊ/g, "u"]];
const OF_LETTERS: [RegExp, string][] = [[/ch/g, "C"], [/sh/g, "S"], [/j/g, "J"], [/o'/g, "o"], [/g'/g, "g"], [/q/g, "k"], [/x/g, "h"], [/w/g, "v"], [/'/g, ""], [/c/g, "k"]];
const change = (s: string, how: [RegExp, string][]) => how.reduce((x, [from, to]) => x.replace(from, to), s).replace(/(.)\1+/g, "$1");
const VOWEL = /[aeiouyXAE1]/, bones = (s: string) => s.replace(/[aeiouyXAE1]/g, "").replace(/(.)\1+/g, "$1");
/** How far a written vowel is from the sound it may stand for; what is not named is a different vowel. */
const FAR: Record<string, Record<string, number>> = { X: { a: 0.15, e: 0.15, o: 0.15, i: 0.2, u: 0.25 }, A: { a: 0, e: 0 }, a: { a: 0, o: 0.3, u: 0.5 }, o: { o: 0, a: 0.3, u: 0.5 }, e: { e: 0, a: 0.5, i: 0.4 }, i: { i: 0, y: 0.1, e: 0.4 }, u: { u: 0, o: 0.5 }, E: { e: 0, o: 0.2, i: 0.4, a: 0.4, u: 0.4 }, 1: { e: 0, i: 0.5, a: 0.6 }, y: { y: 0, i: 0.1 } };
const more = (c: string) => (c === "y" ? 0.1 : c === "u" ? 0.4 : VOWEL.test(c) ? 1 : 3), less = (c: string) => (c === "X" ? 0.2 : c === "y" ? 0.3 : VOWEL.test(c) ? 0.8 : 3);
function apart(heard: string, sound: string): number {
  let row = [0]; for (const c of sound) row.push(row.at(-1)! + less(c));
  for (const h of heard) { const next = [row[0] + more(h)]; for (let j = 1; j <= sound.length; j++) { const c = sound[j - 1]; next[j] = Math.min(row[j] + more(h), next[j - 1] + less(c), row[j - 1] + (h === c && !FAR[c] ? 0 : (FAR[c]?.[h] ?? (VOWEL.test(h) && VOWEL.test(c) ? 1 : 3)))); } row = next; }
  return row.at(-1)!;
}
let sounds: Map<string, { word: string; sound: string }[]> | undefined;
const listed = (): string[] => { try { return readFileSync(join(process.cwd(), "data", "sounds.tsv"), "utf8").split("\n").filter(Boolean); } catch { return []; } }; // made by `npm run sounds`
function english(heard: string): string | undefined {
  if (!sounds) { sounds = new Map(); for (const line of listed()) { const [word, ...ipa] = line.split("\t"); for (const sound of new Set(ipa.map((x) => change(x, OF_IPA)))) { const key = bones(sound); if (key.length > 2) sounds.set(key, [...(sounds.get(key) ?? []), { word, sound }]); } } }
  const s = change(heard, OF_LETTERS), key = bones(s); if (key.length < 3) return;
  let best: string | undefined, least = key.length > 3 ? 0.95 : 0.35;
  for (const x of sounds.get(key) ?? []) { const off = apart(s, x.sound); if (off < least) { best = x.word; least = off; } }
  return best;
}
/** Words an Uzbek dictionary may lack although Uzbek uses them every day in this very form. */
const LOANS = new Set("menejer kanal kanikul ofis servis sport fakultet litsey kollej sayt video audio parol login kredit bank taksi avtobus metro restoran kafe pitsa gamburger shokolad salat futbol basketbol voleybol tennis shaxmat kosmos planeta robot dizayn dizayner marketing biznes reklama jurnalist direktor doktor professor akademik diplom sertifikat registratsiya onlayn oflayn telegram instagram format element kurator repetitor kontent trener treyner lider reyting tarif paket mikrofon kamera ekran animatsiya fleshkarta fleshkartalar emotsiya rezyume artikl modal logotip monitor printer skaner noutbuk planshet smartfon brauzer premium klod claude wonders bekor rost".split(" "));

const native = (word: string, lang: "uz" | "ru") => { const w = norm(word); return knows(w, lang) || LOANS.has(w) || [...stems(w, lang), ...(lang === "ru" ? [`${w}а`, `${w}о`, `${w}ь`, w.replace(/ц[аеуы]$/, "ец")] : [])].some((s) => knows(s, lang) || LOANS.has(s)); };
// "презент" is a gift and "симпл" is nothing: the names of the tenses are known only side by side.
const TENSE: [RegExp, string][] = [[/презент (?=симпл|конт[иа]н|перф)/gi, "Present "], [/паст (?=симпл|конт[иа]н|перф)/gi, "Past "], [/фь?[юу]ч[еаэ]р (?=симпл|конт[иа]н|перф)/gi, "Future "], [/(Present|Past|Future) перфект?/g, "$1 Perfect"], [/(Present|Past|Future) симпле?/g, "$1 Simple"], [/((?:Present|Past|Future)(?: Perfect)?) конт[иа]н[а-я]*/g, "$1 Continuous"]];
/** Gives foreign words inside a sentence their own spelling. */
export function mixed(text: string, lang: Lang): string {
  if (lang === "en") return text;
  if (lang === "ru") for (const [from, to] of TENSE) text = text.replace(from, to);
  const parts = text.split(/([\p{L}\p{M}'’‘ʻʼ`-]+)/u), word = (i: number) => (i % 2 ? norm(parts[i]) : "");
  const isRussian = parts.map((_, i) => { const w = word(i); return lang === "uz" && w.length > 1 && /^[a-z']+$/.test(w) ? heardRussian(w) : undefined; });
  const sure = parts.map((_, i) => { const ru = isRussian[i]; return !!ru && !ALONE.has(ru) && !knows(word(i), "uz"); });
  let run = sure.slice(); for (const step of [1, -1]) for (let i = step > 0 ? 0 : parts.length - 1; i >= 0 && i < parts.length; i += step) if (isRussian[i] && run[i - 2 * step]) run[i] = true;
  for (let i = 1; i + 2 < parts.length; i += 2) if (isRussian[i] && isRussian[i + 2] && !knows(word(i), "uz") && !knows(word(i + 2), "uz")) run[i] = run[i + 2] = true; // "kak dela"
  const out = parts.map((p, i) => {
    const w = word(i); if (!w) return p; if (run[i]) return isRussian[i]!;
    if (w.length < 5 || (i > 1 && /^\p{Lu}/u.test(p)) || (lang === "ru" ? !/^[а-я-]+$/.test(w) : !/^[a-z'-]+$/.test(w)) || (lang === "uz" && (knows(w, "en") || bases(w).length > 0)) || native(w, lang)) return p;
    const latin = lang === "ru" ? uzToLatin(w) : w, whole = english(latin); if (whole) return whole;
    if (lang === "uz") for (const end of ["larni", "larga", "lardan", "lar", "ning", "dagi", "dan", "da", "ga", "ni", "mi"]) if (w.endsWith(end) && w.length - end.length > 4) { const stem = english(w.slice(0, -end.length)); if (stem) return `${stem}${end}`; }
    return p;
  });
  return out.join("").replace(/(present|past|паст|future) (simple|continuous|perfect)( continuous)?(?![\p{L}])/giu, (x) => x.toLowerCase().replace("паст", "past").replace(/\b[a-z]/g, (c) => c.toUpperCase()));
}
/** What was heard, as a careful person would type it. */
const NAMES = /(?<![\p{L}'-])(i|i'm|i've|i'll|i'd|english|russian|uzbek|uzbekistan|russia|england|britain|america|american|british|tashkent|london|moscow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|august|september|october|november|december|ielts|toefl|cefr)(?![\p{L}-])/gu;
const named = (s: string) => s.replace(NAMES, (x) => (/^(ielts|toefl|cefr)$/.test(x) ? x.toUpperCase() : x[0].toUpperCase() + x.slice(1)));
export const typed = (heard: string, lang: Lang, whole = true): string => { const all = digits(mixed(heard, lang), lang), s = lang === "en" ? named(all) : all; return whole ? sentence(s, lang) : s; };

const ENDINGS = /(?<=\p{L}{3})(larimizni|larimiz|larini|larning|larni|larga|larda|lardan|larim|lari|lar|imizni|imiz|ingiz|ning|dagi|imni|ini|dan|man|miz|siz|san|da|ga|ni|im|ing|mi|i)$/u;
const isEnglish = (w: string) => knows(w, "en") || bases(w).length > 0;
let everyday: Set<string> | undefined;
/** 1 for a word learners meet (A1 to C2) in any form, 0.6 for the rest of a very large dictionary: "roning" and "wether" stand there too. */
const howEnglish = (w: string) => { everyday ??= new Set(listed().map((l) => l.slice(0, l.indexOf("\t")).toLowerCase())); return everyday.has(w) || w.length < 3 || bases(w).some((b) => everyday!.has(b.toLowerCase())) ? 1 : isEnglish(w) ? 0.6 : 0; };
/** How far a word belongs to a language in any of its forms; an English word may carry an Uzbek ending ("meetingga"). */
export const known: Known = (word, lang) => {
  const w = norm(word); if (lang !== "en") return native(w, lang) ? 1 : lang === "ru" && mend(word) !== word ? 0.4 : 0; // "фриенд" is not Russian, but it is something
  return Math.max(howEnglish(w), howEnglish(w.replace(ENDINGS, "")), SAID.some(([r]) => r.test(w)) || heardRussian(w) ? 0.5 : 0);
};

// The first English everybody learns, as it sounds in an Uzbek or Russian mouth. Only words that no dictionary has are read this way.
const SAID: [RegExp, string][] = [[/^[kxh][aei]l+[oy]u?$/, "hello"], [/^b[ou]kk?$/, "book"], [/^apl[ie]?$/, "apple"], [/^t[aeo]nk$|^[st]enks?$/, "thank"], [/^pliz$/, "please"], [/^sor[iy]$/, "sorry"], [/^g[uo]d$/, "good"], [/^(k|c)omp[iy]?ut+er$/, "computer"], [/^t[iy]ch[ae]r$/, "teacher"], [/^fr[ie]+nd$/, "friend"], [/^skul$/, "school"], [/^okey$/, "okay"], [/^b(?:y?u|i|e)l?t[ie]?f[uo]l+$/, "beautiful"]];
const PHRASES: [RegExp, string][] = [[/(?<!\p{L})[hx][ao][uvw] (?:ari?|er) (?:yo?u?|ю)(?!\p{L})/giu, "how are you"], [/(?<!\p{L})[tsf][aeh]+n[kx] (?:yu|yo|you|ю)(?!\p{L})/giu, "thank you"], [/(?<!\p{L})[tk]om ?put+er(?!\p{L})/giu, "computer"], [/(?<!\p{L})g[uo]d mor+ning?(?!\p{L})/giu, "good morning"], [/(?<!\p{L})(?:m[iay]+ ?n[aeiy]+m[iey]*) (?:is|iz)(?!\p{L})/giu, "my name is"]];
const like = (from: string, to: string) => (/^\p{Lu}/u.test(from) ? to.replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : to);
let bent: Map<string, string | null> | undefined;
/** "Dost" and "kocha" were meant to be "do'st" and "ko'cha": the one Uzbek word that differs only by its marks. */
function marked(w: string): string | undefined {
  if (!bent) { bent = new Map(); for (const u of listOf("uz")) if (u.includes("'") && !u.includes(" ")) { const k = u.replaceAll("'", ""); bent.set(k, bent.has(k) && bent.get(k) !== u ? null : u); } }
  const whole = bent.get(w); if (whole) return whole;
  const end = ENDINGS.exec(w)?.[0], stem = end && bent.get(w.slice(0, -end.length)); return stem ? stem + end : undefined;
}
/** One word in the spelling of the language it belongs to. A rare English word is doubted only when the ear was not sure. */
function mend(raw: string, sure = -1): string {
  const w = norm(raw), ru = /[а-я]/.test(w); if (/\d/.test(w) || native(w, ru ? "ru" : "uz")) return raw;
  const latin = ru ? uzToLatin(w) : w; if (/[а-я]/.test(latin)) return raw; const plain = ru ? 0 : Math.max(howEnglish(w), howEnglish(w.replace(ENDINGS, ""))); if (plain === 1) return raw;
  const said = SAID.find(([r]) => r.test(latin))?.[1]; if (plain && !said && sure > -0.2) return raw;
  if (!ru) { const heard = heardRussian(w); if (heard && !plain) return like(raw, heard); }
  if (ru) { const h = latin.replace(/x/g, "h"), uz = [h, latin].find((x) => knows(x, "uz")) ?? [latin, h].find((x) => native(x, "uz")); if (uz) return like(raw, uz); }
  const better = (plain ? undefined : marked(latin)) ?? said ?? (latin.length > 4 ? english(latin) : undefined); return better ? like(raw, better) : raw;
}
const LETTERS = /[\p{L}\p{M}]+(?:['’‘ʻʼ`-][\p{L}\p{M}]+)*['’‘ʻʼ`]?/gu;
/** What the site's ear heard, word by word, as a careful person would type it. The ear puts capitals, marks and figures by itself.
    A long sentence comes in parts: `middle` is a part with something before it, `on` is a part with something after it. */
export function tidy(words: Word[], whole = true, { middle = false, on = false } = {}): string {
  let s = words.map((w) => w.text).join(" "); for (const [from, to] of PHRASES) s = s.replace(from, (x) => like(x, to));
  const sure = new Map(words.map((w) => [bare(w.text), w.sure])); s = s.replace(LETTERS, (x) => mend(x, sure.get(bare(x)))).replace(/(?<=[a-z']) (larni|larga|lardan|ning|lar|dan|ga|ni)(?![\p{L}'])/gu, "$1").replace(/(present|past|future) (perfect|simple|continuous)( continuous)?(?!\p{L})/giu, (x) => x.replace(/(?<!\p{L})\p{L}/gu, (c) => c.toUpperCase()))
    .replace(/(?<![\d ])(\d) (?=\d{3}(?!\d))/g, "$1\u00a0")
    .replace(/(?<!\d)([3-9])0([1-9]),? (\d{3}),? (\d{2}),? (\d{2})(?!\d)/g, "$1$2 $3 $4 $5").replace(/(?<!\d)(\d{2}), (\d{3}),? (\d{2}),? (\d{2})(?!\d)/g, "$1 $2 $3 $4"); // +998 91 123 45 67
  if (middle) { const first = norm(bare(words[0]?.text ?? "")); if (first !== "i" && (["uz", "ru", "en"] as const).some((l) => known(first, l) === 1)) s = s.replace(/^\p{Lu}(?!\p{Lu})/u, (c) => c.toLowerCase()); } // names stay
  if (on) return s.replace(/[.…]+$/, ""); return !whole ? s.replace(/[.!?…]+$/, "") : middle ? (/[.!?…:]$/.test(s) ? s : `${s}.`) : sentence(s, /[а-яё]/i.test(s) && !/[a-z]/i.test(s) ? "ru" : "uz");
}
