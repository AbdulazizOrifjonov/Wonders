// Which tense an English sentence is in, and the words that show it: "I saw a rainbow" is Past Simple because of "saw".
import { exact } from "./dictionary.ts";
import { irregular, verb } from "./forms.ts";

export type Seen = { id: string; sign: string; /** the English verb, and how many words at which place it stands for */ verb?: { word: string; own: string } };
const WHO = "(?:i|you|he|she|it|we|they|there|this|that|who|people|(?:my|your|his|her|our|their|the|a|an|some|many|every|each|this|that|these|those) (?:[a-z'-]+ ){0,2}[a-z'-]+|[A-Z][a-z]+(?: and (?:i|[A-Z][a-z]+))?)", ADV = "(?: (?:not|never|always|often|usually|sometimes|already|just|still|also|really|ever|only|probably|now))*";
const NOT_ING = /^(thing|something|nothing|anything|everything|morning|evening|king|ring|spring|string|bring|sing|wedding|building|during|interesting|boring|exciting|amazing|surprising|tiring)$/;
const part = (w: string) => { const v = irregular(w) ? verb(w) : null; return v ? v.part.split("/").includes(w) || v.past.split("/").includes(w) : /ed$/.test(w); };
const known = (w: string) => irregular(w) || exact(w, 6).some((h) => h.lang === "en" && h.word === w && h.pos.startsWith("v"));

/** Null when nothing certain can be said. The sentence keeps its capital letters. */
export function seen(sentence: string): Seen | null {
  const s = ` ${sentence.replace(/[\u2019\u2018]/g, "'").replace(/\bwon't\b/gi, "will not").replace(/\bcan't\b/gi, "can not").replace(/n't\b/gi, " not").replace(/'ll\b/gi, " will").replace(/'ve\b/gi, " have").replace(/'re\b/gi, " are").replace(/\bI'm\b/gi, "I am").replace(/[.?!,;]+/g, " ").replace(/\s+/g, " ").trim()} `, low = s.toLowerCase();
  if (/ if | wish /.test(low)) return / would have /.test(low) ? { id: "third-conditional", sign: "if … had, would have" } : / would /.test(low) ? { id: "second-conditional", sign: "if … would" } : / if /.test(low) && / will /.test(low) ? { id: "first-conditional", sign: "if … will" } : null;
  if (/ used to [a-z]/.test(low) && !/ (am|is|are|was|were|be|get|got) used to /.test(low)) return { id: "used-to", sign: "used to" };
  const find = (re: string) => new RegExp(` (${re}) `, "i").exec(s)?.[1].trim(), SUB = "(?: (?:i|you|he|she|it|we|they))?", ok = (sign: string | undefined, good: (last: string) => boolean) => (sign && good(sign.toLowerCase().split(" ").at(-1)!) ? sign : undefined), ing = (w: string) => /ing$/.test(w) && !NOT_ING.test(w);
  const tries: [string, string | undefined][] = [
    ["future-perfect-continuous", ok(find(`will${SUB}${ADV} have been [a-z]+ing`), ing)], ["future-continuous", ok(find(`will${SUB}${ADV} be [a-z]+ing`), ing)], ["future-perfect", ok(find(`will${SUB}${ADV} have [a-z]+`), part)], ["future-simple", find(`will${SUB}${ADV} [a-z]+`)],
    ["present-perfect-continuous", ok(find(`(?:have|has)${SUB}${ADV} been [a-z]+ing`), ing)], ["past-perfect-continuous", ok(find(`had${SUB}${ADV} been [a-z]+ing`), ing)], ["present-perfect", ok(find(`(?:have|has)${SUB}${ADV} [a-z]+`), part)], ["past-perfect", ok(find(`had${SUB}${ADV} [a-z]+`), part)],
    ["going-to", find(`(?:am|is|are)${SUB}${ADV} going to (?!the |a |my |school |work |bed )[a-z]+`)], ["present-continuous", ok(find(`(?:am|is|are)${SUB}${ADV} [a-z]+ing`), ing)], ["past-continuous", ok(find(`(?:was|were)${SUB}${ADV} [a-z]+ing`), ing)],
    ["modals", find(`(?:can|could|must|should|may|might)${SUB}${ADV} [a-z]+`)], ["passive", ok(find(`(?:is|are|was|were)${ADV} [a-z]+`), (w) => { const v = irregular(w) ? verb(w) : null; return !!v && v.part.split("/").includes(w) && v.base !== w && !/^(gone|been|lost|left|done|come)$/.test(w); })],
    ["past-simple", find(`did${SUB}${ADV} [a-z]+`) ?? find("(?:was|were)")], ["present-simple", find(`(?:do|does)${SUB}${ADV} [a-z]+`)], ["to-be", find("(?:am|is|are)")],
  ];
  for (const [id, sign] of tries) if (sign) return { id, sign: sign.replace(/^(.*)$/, (x) => x.toLowerCase()) };
  const verbAfter = new RegExp(`^ (${WHO})${ADV} ([a-z]+) `, "i").exec(s.replace(/^ (?:yesterday|today|last \w+|every \w+|on \w+|and|but|then) /i, " ")), w = verbAfter?.[2].toLowerCase(), who = verbAfter?.[1].toLowerCase(); if (!w || !who) return null;
  const v = irregular(w) ? verb(w) : null; if (v && v.base !== w && v.past.split("/").includes(w)) return { id: "past-simple", sign: w };
  if (/ed$/.test(w) && w.length > 4 && (known(w.replace(/ied$/, "y")) || known(w.replace(/ed$/, "")) || known(w.replace(/d$/, "")) || known(w.replace(/(.)\1ed$/, "$1")))) return { id: "past-simple", sign: w };
  const base = [w, w.replace(/ies$/, "y"), w.replace(/es$/, ""), w.replace(/s$/, "")].find(known); return base ? { id: "present-simple", sign: w } : null;
}

/** English of an Uzbek or Russian verb, "sotib olmoq": "buy". */
const english = (w: string) => [w, w.replace(/лю$/, "ить"), w.replace(/лю(сь)$/, "иться")].flatMap((x) => exact(x, 6)).find((h) => h.head === "en" && h.pos.startsWith("v"))?.word;
const PERSON = { man: "I", m: "I", san: "you", ng: "you", siz: "you", ngiz: "you", miz: "we", k: "we", lar: "they", "": "he" } as const;
/** The endings of an Uzbek verb after its stem, the tense they need, and who does it. */
const ENDS: [RegExp, string][] = [
  [/^(?<stem>.+?)(?<not>ma)?yap(?:ti)?(?<who>man|san|miz|siz|lar)?$/, "present-continuous"], [/^(?<stem>.+?)(?<not>)moqchi(?<who>man|san|miz|siz|lar)?$/, "going-to"],
  [/^(?<stem>.+?)(?<not>ma)?gan(?<who>man|san|miz|siz|lar)$/, "present-perfect"], [/^(?<stem>.+?)(?<not>ma)?(?:[ay]|)(?<=[ay])(?:di)?(?<who>man|san|miz|siz|lar)?$/, "present-simple"], [/^(?<stem>.+?)(?<not>ma)?di(?<who>m|ng|k|ngiz|lar)?$/, "past-simple"]];
const LATER = /^(ertaga|indin|kelasi|kelgusi|keyingi|завтра|послезавтра|скоро)/, AM: Record<string, string> = { I: "am", he: "is", she: "is" };
type Found = { id: string; who: string; not: boolean; english: string; own: string };
function uzbek(words: string[]): Found | null {
  const last = words.at(-1)!, before = words.at(-2);
  for (const [end, id] of ENDS) {
    const g = end.exec(last)?.groups; if (!g) continue;
    for (const stem of [g.stem, g.stem.replace(/[ay]$/, "")]) { // o'qi-y-man, bor-a-man: the vowel may belong to the stem or to the ending
      const two = before && english(`${before} ${stem}moq`), en = two || english(`${stem}moq`), he = PERSON[(g.who ?? "") as keyof typeof PERSON];
      if (en) return { id: id === "present-simple" && words.some((w) => LATER.test(w)) ? "future-simple" : id, who: he === "he" && words.includes("ular") ? "they" : he, not: !!g.not, english: en, own: two ? `${before} ${last}` : last };
    }
  }
  return null;
}
const I_AM: Record<string, string> = { я: "I", мы: "we", они: "they", он: "he", она: "she", ты: "you", вы: "you" };
function russian(words: string[]): Found | null {
  const who = I_AM[words.find((w) => I_AM[w]) ?? ""]; if (!who) return null; const not = words.includes("не"), will = words.findIndex((w) => /^буд(у|ем|ет|ут|ешь|ете)$/.test(w));
  const at = will >= 0 ? words.find((w, i) => i > will && /(ть|ться|ти)$/.test(w)) : words.find((w) => /[аеиыуяо]л(а|и|ся|ась|ись)?$/.test(w) && english(w)) ?? words.find((w) => !I_AM[w] && /(ю|у|ешь|ет|ем|ете|ют|ут|ишь|ит|им|ите|ят|ат)(сь|ся)?$/.test(w) && english(w)), en = at && english(at); if (!at || !en) return null;
  return { id: will >= 0 || words.some((w) => LATER.test(w)) ? "future-simple" : /л(а|и|ся|ась|ись)?$/.test(at) ? "past-simple" : words.includes("сейчас") ? "present-continuous" : "present-simple", who, not, english: en, own: at };
}
/** How one feels is a verb in Uzbek and "be" with an adjective in English: charchadim, I am tired. */
const STATES: [RegExp, string][] = [
  [/(^| )charcha(di|gan|b qol)\S*$/, "tired"], [/(^| )zerik(di|yap|ib ket|ib qol)\S*$/, "bored"], [/qorn\S* (juda )?(och|ochdi|ochqadi)\S*$/, "hungry"], [/(^| )chanqa(di|yap|b ket)\S*$/, "thirsty"], [/uyqu\S* (juda )?kel(yap|di|ayap)\S*$/, "sleepy"],
  [/(^| )(kech qol(di|yap|gan)|kechik(di|yap|ayap|gan))\S*$/, "late"], [/(^| )sovqot(di|yap|ayap)\S*$/, "cold"], [/(^| )qo'rq(di|yap|ayap)\S*$/, "afraid"], [/(^| )kasal(man|san|siz|miz|lar)$/, "ill"], [/(^| )band(man|san|siz|miz|lar)$/, "busy"], [/(^| )haq(man|san|siz|miz)$/, "right"], [/(^| )hayron(man|san|siz|miz|lar)?$/, "surprised"], [/jahl\S* chiq(di|yap|ayap|qan)\S*$/, "angry"], [/ishonch\S* komil$/, "sure"]];
const mine = (m: string) => /(^| )(men|menga|mening)( |$)|(yap|a)man( |$)|(di|gan|yap|qol|ket)i?m( |$)|(kasal|band|haq|hayron|gan)man$|(qornim|uyqum|jahlim|ishonchim) /.test(m) ? "I" : /(^| )(biz|bizning)( |$)|(dik|miz)$|(qornimiz|uyqumiz) /.test(m) ? "we" : /(^| )(sen|siz)( |$)|(ding|dingiz|san|siz)$|(qorning|qorningiz|uyqung|jahling)(iz)? /.test(m) ? "you" : /(^| )ular( |$)|lar$/.test(m) ? "they" : "he";
export function state(message: string): Seen | null {
  const m = message.toLowerCase().replace(/[\u02bb\u02bc\u2019\u2018`]/g, "'").replace(/[^\p{L}' ]+/gu, " ").replace(/\s+/g, " ").trim(), found = STATES.find(([find]) => find.test(m)); if (!found || /ma(di|yap|gan)/.test(m)) return null;
  const who = mine(m), past = /(^| )(kecha|o'tgan|avval|o'shanda|bolaligim)/.test(m); return { id: "to-be", sign: `${cap(who)} ${past ? (who === "I" || who === "he" ? "was" : "were") : AM[who] ?? "are"} ${found[1]}` };
}
/** An Uzbek or Russian sentence: which English tense it needs, and how its verb looks there: "I bought". A sentence without a verb ("bugun havo issiq") needs the verb "to be". */
export function begin(message: string): Seen | null {
  const words = message.toLowerCase().replace(/[\u02bb\u02bc\u2019\u2018`]/g, "'").split(/[^\p{L}']+/u).filter(Boolean), ru = /[\u0400-\u04ff]/.test(message), feels = ru ? null : state(message); if (feels) return feels; if (words.length < 2) return null;
  const x = ru ? russian(words) : uzbek(words); if (!x) { const quality = exact(words.at(-1)!.replace(/(man|san|miz|siz|lar)$/, ""), 6).find((h) => h.head === "en"); return quality?.pos === "adjective" && words.length > 1 && (!ru || words.some((w) => I_AM[w])) ? { id: "to-be", sign: ru ? `${cap(I_AM[words.find((w) => I_AM[w])!])} ${AM[I_AM[words.find((w) => I_AM[w])!]] ?? "are"} ${quality.word}` : `${/man$/.test(words.at(-1)!) ? "I am" : "… is"} ${quality.word}` } : null; }
  const [base, ...rest] = x.english.split(" "), v = verb(base), { id, who } = x, be = AM[who] ?? "are", he = who === "he" || who === "she", n = x.not ? " not" : "";
  const made = id === "past-simple" ? (x.not ? `did not ${v.base}` : v.past.split("/")[0]) : id === "present-continuous" ? `${be}${n} ${v.ing}` : id === "going-to" ? `${be}${n} going to ${v.base}` : id === "present-perfect" ? `${he ? "has" : "have"}${n} ${v.base === "go" ? "been to" : v.part.split("/")[0]}` : id === "future-simple" ? `will${n} ${v.base}` : x.not ? `${he ? "does" : "do"} not ${v.base}` : he ? v.third : v.base;
  return { id, sign: [cap(who), made, ...rest].join(" "), verb: { word: x.english, own: x.own } };
}
const cap = (w: string) => w[0].toUpperCase() + w.slice(1);
