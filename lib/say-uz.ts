// Uzbek as it is said, not as it is written. The Uzbek voices read "1-tur" as "bir tur", drop "%" and stumble over "300 000 km/s" and
// "a² + b²" (heard and written down by the site's own ear), so numbers and signs are put into words before the voice gets them.
const ONES = ["", "bir", "ikki", "uch", "to'rt", "besh", "olti", "yetti", "sakkiz", "to'qqiz"], TENS = ["", "o'n", "yigirma", "o'ttiz", "qirq", "ellik", "oltmish", "yetmish", "sakson", "to'qson"], BIG = ["", "ming", "million", "milliard", "trillion"];
/** 1950: "ming to'qqiz yuz ellik". */
export function uzNumber(n: number): string {
  if (n === 0) return "nol"; const out: string[] = [];
  for (let i = BIG.length - 1; i >= 0; i--) {
    const three = Math.floor(n / 1000 ** i) % 1000; if (!three) continue; const h = Math.floor(three / 100), t = Math.floor(three / 10) % 10, o = three % 10;
    if (!(i === 1 && three === 1)) out.push(...(h ? [h > 1 ? ONES[h] : "", "yuz"] : []), TENS[t], ONES[o]); // a thousand is "ming", not "bir ming"
    out.push(BIG[i]);
  }
  return out.filter(Boolean).join(" ");
}
/** 1: "birinchi", 20: "yigirmanchi". */
export const uzOrder = (n: number) => { const w = uzNumber(n); return `${w}${/[aeiou]$/.test(w) ? "nchi" : "inchi"}`; };

const LETTER: Record<string, string> = { a: "a", b: "be", c: "se", d: "de", e: "ye", f: "ef", g: "ge", h: "ha", i: "i", k: "ka", l: "el", m: "em", n: "en", p: "pe", q: "ku", r: "er", s: "es", t: "te", u: "u", v: "ve", x: "iks", y: "igrek", z: "zet", "π": "pi" };
const SIGN: Record<string, string> = { "+": "plyus", "−": "minus", "-": "minus", "×": "karra", "·": "karra", "*": "karra", "÷": "bo'lingan", "/": "bo'lingan", "=": "teng", "±": "plyus minus", "√": "ildiz ostida", ">": "katta", "<": "kichik" };
/** A piece of a formula: numbers, single letters and signs with at least one "=" or a power in it. */
const FORMULA = /(?<![\p{L}\d])(?:[\d(√−]|[a-zπ](?=[²³ )]))[\d ²³√()+−×÷·*/=±.,a-zπ-]*?(?:[²³]|=)[\d ²³√()+−×÷·*/=±.,-]*(?:(?<![\p{L}])(?:\d*[a-zπ]{1,3}[²³]?)(?![\p{L}'])[\d ²³√()+−×÷·*/=±.,-]*)*/giu;
const formula = (s: string) => s.replace(/([²³])/g, (x) => (x === "²" ? " kvadrat " : " kub ")).replace(/(?<=\d)[.,](?=\d)/g, "~").replace(/\p{L}+/gu, (w) => (/^(kvadrat|kub)$/.test(w) ? w : ` ${[...w.toLowerCase()].map((c) => LETTER[c] ?? c).join(" ")} `)).replace(/[+−×÷·*/=±√-]/g, (c) => ` ${SIGN[c]} `).replace(/[()]/g, " ").replace(/~/g, ",");
const UNIT: [RegExp, string][] = [[/(?<=\d)\s*%/g, " foiz"], [/(?<=\d)\s*°\s*C\b/g, " daraja"], [/(?<=\d)\s*°/g, " daraja"], [/(?<=\d)\s*km\/s(?!\p{L})/gu, " kilometr sekundiga"], [/(?<=\d)\s*km\/(soat|h)(?!\p{L})/gu, " kilometr soatiga"], [/(?<=\d)\s*m\/s(?!\p{L})/gu, " metr sekundiga"], [/(?<=\d)\s*km²/g, " kvadrat kilometr"], [/(?<=\d|million|milliard|ming)\s*km(?!\p{L})/gu, " kilometr"], [/(?<=\d)\s*kg(?!\p{L})/gu, " kilogramm"], [/(?<=\d)\s*sm(?!\p{L})/gu, " santimetr"], [/(?<=\d)\s*mm(?!\p{L})/gu, " millimetr"], [/\bva h\.\s?k\./g, "va hokazo"], [/№\s?(?=\d)/g, "raqam "],
  [/(?<=\d)\s*mln(?!\p{L})\.?/gu, " million"], [/(?<=\d)\s*mlrd(?!\p{L})\.?/gu, " milliard"], [/\$\s?(\d[\d.,]*\d|\d)/g, "$1 dollar"], [/(?<=\d)\s?\$/g, " dollar"], [/€\s?(\d[\d.,]*\d|\d)/g, "$1 yevro"], [/(?<=\d)\s?€/g, " yevro"], [/£\s?(\d[\d.,]*\d|\d)/g, "$1 funt"], [/(?<=\d)\s?₽/g, " rubl"]];
/** "XX asr": the Roman numbers, said only before a word that is counted so. */
const ROMAN = /(?<![\p{L}\d])([IVX]{1,6})(?:-|\s)(?=(?:asr|bob|qism|sinf|jahon|Jahon|kurs)(?!i?gi))/gu, roman = (x: string) => [...x].reduce((n, c, i, all) => { const v = { I: 1, V: 5, X: 10 }[c]!, next = { I: 1, V: 5, X: 10 }[all[i + 1]] ?? 0; return n + (v < next ? -v : v); }, 0);
/** The names of tenses in the middle of an Uzbek sentence are said by the same person, the way Uzbek teachers say them. */
const TENSE: Record<string, string> = { present: "prezent", past: "past", future: "fyucher", simple: "simpl", continuous: "kontinyus", perfect: "perfekt" };
/** Names the Uzbek voices read wrong as they are written: "AI" came out as "ay", "IELTS" as "yelts". Heard and written down by the site's own ear. */
const NAME: Record<string, string> = { AI: "ey ay", IELTS: "ayelts", TOEFL: "toyfl", CEFR: "si i ef ar", PDF: "pi di ef", UK: "yu key", OK: "okey", "Word Battle": "vord batl" };
export const isTense = (word: string) => /^(Present|Past|Future|Simple|Continuous|Perfect)$/.test(word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").replace(/'?(ni|ning|ga|da|dan|lar)$/, ""));

export function sayUzbek(text: string): string {
  let s = text.replace(/[\u02bb\u02bc\u2019\u2018`]/g, "'").replace(/(?<=\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g, "");
  for (const [from, to] of UNIT) s = s.replace(from, to);
  s = s.replace(ROMAN, (_, x) => `${uzOrder(roman(x))} `).replace(/(?<![\d/.,])(\d{1,3})\/(\d{1,3})(?![\d/])/g, (_, a, b) => `${uzNumber(+b)}dan ${uzNumber(+a)}`); // 2/3: "uchdan ikki"
  s = s.replace(FORMULA, (x) => `${formula(x)} `);
  s = s.replace(/(?<!\d)(\d{1,2}):(\d{2})(?!\d)/g, (_, h, m) => `${uzNumber(+h)}${+m ? ` ${uzNumber(+m)}` : ""}`);
  s = s.replace(/(\d+)\s?[-\u2013]\s?(?=\d)/g, (_, a) => `${uzNumber(+a)} `); // 2-3 kun: "ikki uch kun"
  s = s.replace(/(?<![\p{L}\d])(\d+)-(?=\p{L})/gu, (_, a) => `${uzOrder(+a)} `);
  s = s.replace(/(\d+)[.,](\d+)/g, (_, a, b) => `${uzNumber(+a)} butun ${b.length === 1 ? "o'ndan" : b.length === 2 ? "yuzdan" : "mingdan"} ${uzNumber(+b)}`);
  s = s.replace(/(?<=\p{L})(?=\d)/gu, " ").replace(/\d+/g, (d) => (d.length > 13 ? d : uzNumber(+d)));
  s = s.replace(/\b(Present|Past|Future|Simple|Continuous|Perfect)(?=\b|'|ni|ning|ga|da)/g, (w) => TENSE[w.toLowerCase()]);
  s = s.replace(/(?<![\p{L}\d])(AI|IELTS|TOEFL|CEFR|PDF|UK|OK|Word Battle)(?:'(?=\p{L})|(?!\p{L}))/gu, (_, x) => NAME[x]);
  return s.replace(/\s+([.,!?;:])/g, "$1").replace(/ {2,}/g, " ").trim();
}
