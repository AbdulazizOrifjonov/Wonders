// Which words of a mixed line are English and which are Uzbek, so that each is read by its own voice. The two languages share
// an alphabet: common words are known by heart, the rest by how often their letters stand side by side in either language.
import { norm, type Lang } from "./text.ts";

const EN = new Set("one two the a an is are was were be been am i you he she it we they my your his her its our their do does did have has had to of at for and or but not this that what who how why when where which go goes went gone see saw say said tell told with from by as if will would can could should must may might than then there here yes no good bad well very much more most some any all every present past future simple perfect continuous passive active articles article verb noun plural singular since already yet just ever never ago yesterday tomorrow every day home into onto about after before since many little few until late later big make making made lie lay laid stop study studies enjoy finish avoid hard hardly give me mine so on in up out off going gerund infinitive morning evening it's i'm don't didn't aren't isn't can't mustn't shouldn't wouldn't couldn't english uzbek russian monday tuesday wednesday thursday friday saturday sunday january february march april june july august autumn hi hello him man men women uzbekistan usa ed ing sushi natural".split(" "));
const UZ = new Set("va bu u men sen siz biz ular bilan uchun emas kerak yoki ham deb nima qanday bir ikki uch har gap agar lekin chunki bor esa edi ega shakl fakt odam narsa hozir keyin oldin endi faqat ko'p oz son ot sifat zamon mana misol degani masalan nega nimaga qachon avval avvalo esa ya'ni demak aytadi shu ruscha inglizcha o'zbekcha daraja test savol javob salom rahmat yaxshi yangi ta soat unli undosh oldidan tur eski ish xato turdi yo'q ming yuz besh to'rt olti yetti sakkiz to'qqiz o'n ona ota til tilida joy qoida jonli bitta hali yosh harf harfi harflar nur doim apostrof talaffuz holat nechta muammo erkak ayol lotin oxirida sayt sayti mening sening taklif iltimos mos bino muddat kinoteatr hech omad tong aprel avgust sentabr oktabr noyabr dekabr yanvar fevral iyun iyul million gipotenuza protsessor intellekt neytronlar atrofida tok aks ravish kuchi usuli dan ga ni ning gacha yagona disk qila oladi".split(" "));
/** Words that both languages have: the neighbours decide. */
const BOTH = new Set("men son gap ham shu mana tub ana ot oz ega test bor til tur may dan disk qila".split(" "));
// 28 x 28: how much likelier a pair of letters is in English (above "f") or in Uzbek (below it), counted over the words of the site.
const PAIRS =
  "XXmYojgtjjdbL3inWrIrjhVg-MOTooXohoooeoLoVTyRoPGPswoooeIRRTefqfUlhX-NnocbegAkfn8i5WdUTeeoeQneOeaze-eNaeeqzegeeo2ewU9enU-UUR2U11iU-UUve9wUUUeU4aOoagpalaUtaudznaa9-kkyoa5a8jvPYf4bYLpMIVXfkklckXhhqvYN" +
  "wPZPPFivPPgPPrPPePPjAkwPPPPPnANccO-cu-Wcccgntcc-7ticccccooabqK0lDRYbSNYEmbOlsmXbbR0bH27Ttj-snReQScUm-3Abgrx9e0ABbbUbbN1bRbRbbbbbtbbbbbebbbbbogPggQigttbgGWntAgggzKAgqgtgjZVZnf1yAZaZntPUt0ZiihnqrZxZ" +
  "bqZ5PCtuEdcdITjRn-dd6Pgdddxdb7bQmivkeZRukfAlrZZFw66hZjhPpAbWij0nYfxYlYpp3rAida-e-xTKkQeQQQ8QQvVQQjAQhzQjgSgQQQlQMuHuSbkuuuEuudgdKuXkhUzuuuuugmXyfV-tOfbV2YZfhmAulehipVsL0UXUoUwUKMYUhaZrb3oUxocUwUrU" +
  "nsXUwAuUA-ZUUTNfZeUz8fYUxUoUXYwdZn6YaY1Yfhdds1JlihYEYBLRRVQVGV-VLVuVVLVVWVALVCFLVViVqDsDDDrDDooDDSDgqDDggNDDDDDD3cdcmcwcccxccHScE2cSShScccsczoBvoReRdeWeeXRWTvUUrVCeoeNeTugyVQ-uWuauufTSnuuduufuuuku";
const LETTERS = "_'abcdefghijklmnopqrstuvwxyz", CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Above zero: rather English, below zero: rather Uzbek. */
export function tongue(word: string): number {
  const w = norm(word); if (BOTH.has(w)) return -1.5; if (UZ.has(w) || /^(fe'l|predlog|brauzer|telefon|sun'iy)/.test(w)) return -5; if (EN.has(w)) return 4; if (w.length < 2) return 0;
  const s = `_${w}_`; let sum = 0;
  for (let i = 1; i < s.length; i++) { const a = LETTERS.indexOf(s[i - 1]), b = LETTERS.indexOf(s[i]); if (a >= 0 && b >= 0) sum += CODE.indexOf(PAIRS[a * 28 + b]) - 31; }
  return Math.max(-5, Math.min(5, sum / 12));
}

const bare = (word: string) => word.replace(/^[^\p{L}]+|[^\p{L}']+$/gu, "");
/** What a dictionary knows about the words of a text: `en` are English only, `both` may be either, all others are not English. */
export type Heard = { en: string[]; both: string[] };
export const sureness = (word: string, { en, both }: Heard): number => { const w = norm(bare(word)); return en.includes(w) ? 4 : both.includes(w) ? -1 : -2.5; }; // less than a change of the voice costs, so "I like sport." stays with one

/** The language of every word, chosen for the whole line at once: changing the voice costs something, less so at a comma or a bracket. `fixed` holds the words whose language is known, or how surely it is (see tongue). */
export function tongues(words: string[], locale: "uz" | "en", fixed: (Lang | number | undefined)[] = [], lean = 0): ("uz" | "en")[] {
  const paths: { uz: ("uz" | "en")[]; en: ("uz" | "en")[] } = { uz: [], en: [] }; let uz = locale === "uz" ? 0 : 1, en = locale === "uz" ? 1 : 0; en -= lean;
  words.forEach((word, i) => {
    const known = fixed[i], x = known === "uz" ? -99 : known === "en" ? 99 : typeof known === "number" ? known : tongue(bare(word)), near = i > 0 && !/[,;:.!?)»"]$/.test(words[i - 1]) && !/^[(«"]/.test(word) ? 1 : 0.4;
    const toEn = uz + 2 * near, toUz = en + 1.2 * near, a = toUz < uz, b = toEn < en, wasUz = paths.uz, wasEn = paths.en;
    if (i > 0) { paths.uz = [...(a ? wasEn : wasUz), "uz"]; paths.en = [...(b ? wasUz : wasEn), "en"]; [uz, en] = [Math.min(uz, toUz), Math.min(en, toEn)]; } else { paths.uz = ["uz"]; paths.en = ["en"]; }
    if (x > 0) uz += x; else en -= x;
  });
  return uz <= en ? paths.uz : paths.en;
}
