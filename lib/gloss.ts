import { bases, exact, type Hit } from "./dictionary.ts";
import { MAX_TEXT } from "./target.ts";
import { norm, queryLangs } from "./text.ts";

export type Piece = { text: string; word?: string; uz?: string; ru?: string };
// The translation listed first in a dictionary is not always the everyday one for these small words.
export const LITTLE: Record<string, [string, string]> = {
  the: ["", ""], a: ["", ""], an: ["", ""], is: ["(-dir)", "есть"], am: ["(-man)", "есть"], are: ["(-dir)", "есть"], was: ["edi", "был"], were: ["edi", "были"], be: ["bo'lmoq", "быть"],
  to: ["-ga", "к, в"], of: ["-ning", "(чего)"], in: ["-da, ichida", "в"], on: ["ustida, -da", "на"], at: ["-da", "у, в"], from: ["-dan", "из, от"], with: ["bilan", "с"], for: ["uchun", "для"], by: ["yonida, tomonidan", "у, кем"],
  and: ["va", "и"], or: ["yoki", "или"], but: ["lekin", "но"], not: ["emas", "не"], it: ["u", "оно, это"], its: ["uning", "его, её"], i: ["men", "я"], you: ["siz, sen", "ты, вы"], he: ["u", "он"], she: ["u", "она"], we: ["biz", "мы"], they: ["ular", "они"],
  my: ["mening", "мой"], your: ["sizning", "твой, ваш"], his: ["uning", "его"], her: ["uning, uni", "её"], our: ["bizning", "наш"], their: ["ularning", "их"], me: ["meni, menga", "меня, мне"], him: ["uni, unga", "его, ему"], us: ["bizni, bizga", "нас, нам"], them: ["ularni, ularga", "их, им"],
  this: ["bu", "этот"], that: ["o'sha, -ki", "тот, что"], these: ["bular", "эти"], those: ["o'shalar", "те"], do: ["qilmoq", "делать"], does: ["qiladi", "делает"], did: ["qildi", "сделал"], has: ["bor, ega", "имеет"], have: ["bor, ega", "иметь"], had: ["bor edi", "имел"],
  "don't": ["-ma-", "не"], "doesn't": ["-maydi", "не"], "didn't": ["-madi", "не"], "isn't": ["emas", "не"], "aren't": ["emas", "не"], "wasn't": ["emas edi", "не был"], "weren't": ["emas edi", "не были"], "can't": ["-a olmaydi", "не может"], "won't": ["-maydi", "не будет"],
  "i'm": ["men", "я"], "it's": ["bu", "это"], "he's": ["u", "он"], "she's": ["u", "она"], "we're": ["biz", "мы"], "you're": ["siz", "вы"], "they're": ["ular", "они"], "i've": ["men", "я"], "i'll": ["men", "я"], "i'd": ["men", "я"], "that's": ["bu", "это"], "there's": ["bor", "есть"], can: ["-a olmoq", "мочь"], could: ["-a olardi", "мог"], should: ["kerak", "следует"], must: ["shart", "должен"], may: ["mumkin", "может"], might: ["mumkin", "может"], been: ["bo'lgan", "был"],
  what: ["nima", "что"], who: ["kim", "кто"], where: ["qayerda, qayerga", "где, куда"], when: ["qachon", "когда"], why: ["nega", "почему"], how: ["qanday, qanaqa qilib", "как"], which: ["qaysi", "который, какой"],
  will: ["(kelasi zamon)", "(будущее время)"], would: ["(-gan bo'lardi)", "бы"], there: ["u yerda", "там"], as: ["kabi, sifatida", "как"], if: ["agar", "если"], so: ["shuning uchun", "поэтому, так"],
};

/** Forms of everyday verbs that are also words of their own: in a text "saw" is nearly always "see", not the tool. */
export const PAST: Record<string, string> = { saw: "see", found: "find", lay: "lie", shot: "shoot", thought: "think", lost: "lose", chose: "choose", paid: "pay", bent: "bend", bore: "bear", stuck: "stick", rose: "rise", left: "leave" };

/** Everyday phrases that the big dictionaries leave without an Uzbek translation. */
export const PHRASES: Record<string, [string, string]> = {
  "at home": ["uyda", "дома"], "at school": ["maktabda", "в школе"], "at work": ["ishda", "на работе"], "at night": ["kechasi", "ночью"], "at first": ["boshida, avvaliga", "сначала"], "at last": ["nihoyat", "наконец"], "at least": ["kamida, hech bo'lmasa", "по крайней мере"], "at once": ["darhol", "сразу"],
  "of course": ["albatta", "конечно"], "for example": ["masalan", "например"], "in front of": ["oldida", "перед"], "next to": ["yonida", "рядом с"], "on time": ["o'z vaqtida", "вовремя"], "in time": ["vaqtida, kechikmay", "вовремя"], "on foot": ["piyoda", "пешком"], "by bus": ["avtobusda", "на автобусе"], "by car": ["mashinada", "на машине"], "by heart": ["yoddan", "наизусть"],
  "think about": ["(biror narsa) haqida o'ylamoq", "думать о"], "talk about": ["(biror narsa) haqida gaplashmoq", "говорить о"], "listen to": ["tinglamoq, quloq solmoq", "слушать"], "look at": ["qaramoq", "смотреть на"], "look for": ["qidirmoq", "искать"], "wait for": ["kutmoq", "ждать"], "go home": ["uyga bormoq", "идти домой"], "go to bed": ["uxlagani yotmoq", "ложиться спать"], "get up": ["o'rnidan turmoq", "вставать"], "wake up": ["uyg'onmoq", "просыпаться"],
  "each other": ["bir-birini, bir-biriga", "друг друга"], "a lot of": ["ko'p", "много"], "a lot": ["ko'p", "много"], "a few": ["bir nechta", "несколько"], "a little": ["ozgina", "немного"], "as well": ["ham", "также"], "so far": ["hozirgacha", "до сих пор"], "such as": ["kabi, masalan", "такой как"], "because of": ["tufayli, sababli", "из-за"], "right now": ["hoziroq", "прямо сейчас"], "every day": ["har kuni", "каждый день"], "last night": ["kecha kechqurun", "вчера вечером"],
  "boarding pass": ["samolyotga chiqish taloni", "посадочный талон"], "have to": ["majbur bo'lmoq, kerak", "быть должным"], "used to": ["ilgari ... edi", "раньше (делал)"], "be able to": ["qila olmoq", "мочь, быть в состоянии"],
};
/** Russian forms of "to be", which would otherwise lead to rare words. */
const WAS = new Set(["был", "была", "было", "были", "буду", "будет", "будут", "быть"]);

/** The word a short form is made from: "don't" has no page of its own, "do" has. */
const whole = (word: string) => word.replace(/^can't$/, "can").replace(/^won't$/, "will").replace(/n't$|'[a-z]+$/, "");

/** Splits a text into words and what stands between them, with the dictionary translation under each word or phrase. */
export function gloss(input: string): Piece[] {
  const parts = input.slice(0, MAX_TEXT).split(/([\p{L}\p{M}]+(?:['’‘ʻʼ-][\p{L}\p{M}]*)*)/u); // words are at the odd places
  const seen = new Map<string, Hit | undefined>();
  const find = (text: string) => { const key = norm(text); if (!seen.has(key)) seen.set(key, [false, true].map((every) => exact(text, 8, every).find((h) => h.uz.length + h.ru.length > 0)).find(Boolean)); return seen.get(key); }; // an Uzbek or a Russian word without an English one still has its own article
  const card = (text: string, h: Hit): Piece => ({ text, word: h.head === "en" ? h.word : h.en[0] ?? h.word, uz: h.head === "uz" ? h.word : h.uz[0], ru: h.head === "ru" ? h.word : h.ru[0] });
  const out: Piece[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) { if (parts[i]) out.push({ text: parts[i] }); continue; }
    if (queryLangs(parts[i])[0] === "en") {
      const fixed = [4, 2].map((more) => parts.slice(i, i + more + 1).join("")).find((x) => PHRASES[norm(x)]);
      if (fixed) { const [uz, ru] = PHRASES[norm(fixed)]; out.push({ text: fixed, word: norm(fixed), uz, ru }); i += (fixed.split(/ +/).length - 1) * 2; continue; }
      const phrase = [4, 2].map((more) => parts.slice(i, i + more + 1)).find((p, n) => p.length === [5, 3][n] && p.every((x, k) => k % 2 === 0 || /^ +$/.test(x)) && isPhrase(p.join("")) && find(p.join("")));
      if (phrase) { const text = phrase.join(""), hit = find(text)!; out.push(card(text, hit)); i += phrase.length - 1; continue; }
      const little = LITTLE[norm(parts[i])];
      if (little) { out.push({ text: parts[i], word: whole(norm(parts[i])), uz: little[0], ru: little[1] }); continue; }
    }
    if (WAS.has(norm(parts[i]))) { out.push({ text: parts[i], word: "be", uz: "bo'lmoq (edi)", ru: "быть" }); continue; }
    const past = PAST[norm(parts[i])], noun = /(^|\s)(a|an|the|my|his|her|your|our|their|red|of|on|to|turn)\s*$/i.test(`${parts[i - 2] ?? ""} `.trimStart()), verb = past && !noun ? exact(past).find((h) => h.word === past && h.pos.startsWith("v") && h.uz.length + h.ru.length > 0) : undefined;
    const hit = verb ?? find(parts[i]);
    out.push(hit ? card(parts[i], hit) : { text: parts[i] });
  }
  return out;
}
/** Only fixed phrases such as "look after": both the words and the dictionary entry must contain a space. */
const isPhrase = (text: string) => exact(text, 1).some((h) => h.word.includes(" ") && (h.pos !== "name" || / \p{Lu}/u.test(text))) || bases(text).some((b) => b.includes(" "));
