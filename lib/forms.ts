// Forms of English words by rule: verbs, plurals, comparison. The exceptions stand in content/forms.ts.
import { COMPARED, IRREGULAR, PLURALS, UNCOUNTED } from "../content/forms.ts";

const verbs = new Map(IRREGULAR.map((v) => [v[0], v])), bases = new Map(IRREGULAR.flatMap(([base, past, part]) => [past, part].flatMap((f) => f.split("/")).map((f) => [f, base] as const)));
/** Stress on the last syllable, so the last letter doubles: "admit, admitted". The British "travelled" is here, too. */
const DOUBLED = new Set("admit commit permit submit omit prefer refer transfer occur control regret forget begin forbid equip travel cancel label model".split(" "));
const doubles = (v: string) => DOUBLED.has(v) || /^[^aeiou]*[aeiou][bdfgklmnprtvz]$/.test(v);
const ended = (v: string) => (/e$/.test(v) ? `${v}d` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ied` : doubles(v) ? `${v}${v.at(-1)}ed` : `${v}ed`);
export const plusS = (v: string) => (/(s|x|z|ch|sh|[^aeiou]o)$/.test(v) ? `${v}es` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : `${v}s`);

export type Verb = { base: string; past: string; part: string; ing: string; third: string; regular: boolean };
/** All forms of a verb, asked by any of them ("went" gives "go"). It does not check that the word is a verb. */
export function verb(word: string): Verb {
  const w = word.toLowerCase(), base = verbs.has(w) ? w : (bases.get(w) ?? w), known = verbs.get(base);
  return { base, past: known?.[1] ?? ended(base), part: known?.[2] ?? ended(base), regular: !known, third: base === "be" ? "is" : base === "have" ? "has" : plusS(base),
    ing: /ie$/.test(base) ? `${base.slice(0, -2)}ying` : /[^eoy]e$/.test(base) && base !== "be" ? `${base.slice(0, -1)}ing` : doubles(base) ? `${base}${base.at(-1)}ing` : `${base}ing` };
}
export const irregular = (word: string) => verbs.has(word) || bases.has(word);
/** The verb that a wrongly made past was meant for: "goed", "buyed", "runned". */
export const overdone = (word: string) => { const w = word.toLowerCase(); if (bases.has(w) || !/ed$/.test(w)) return undefined; const v = IRREGULAR.find(([base, past]) => base !== "be" && !past.split("/").includes(w) && ended(base) === w); return v && !["lied", "costed", "hanged", "laid", "layed", "winded", "founded", "leaded", "grounded", "bounded", "seed", "seeded", "shined", "ringed", "lighted", "speeded", "sped", "wedded", "weaved", "stringed", "winged", "striked", "cleaved", "bidded", "broadcasted", "forecasted", "knitted", "fitted", "quitted", "wetted", "sawed", "sewed", "sowed", "mowed", "showed", "proved", "shaved", "swelled"].includes(w) ? verb(v[0]) : undefined; };

/** "many" of a noun; null where English has none. */
export const plural = (noun: string): string | null => (UNCOUNTED.has(noun) ? null : PLURALS[noun] ?? plusS(noun).replace(/(photo|piano|video|radio|kilo|zero|disco)es$/, "$1s"));
export const single = (word: string) => Object.keys(PLURALS).find((k) => PLURALS[k] === word) ?? word;

const beats = (w: string) => (w.replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length;
/** "small, smaller, smallest"; long words take "more" and "most". */
export function compared(word: string): [string, string] {
  if (COMPARED[word]) return COMPARED[word];
  if (/[^aeiou]y$/.test(word) && beats(word) <= 2) return [`${word.slice(0, -1)}ier`, `${word.slice(0, -1)}iest`];
  if (beats(word) > 1) return [`more ${word}`, `most ${word}`];
  const stem = /e$/.test(word) ? word.slice(0, -1) : /^[^aeiou]*[aeiou][bdgmnpt]$/.test(word) ? word + word.at(-1) : word; return [`${stem}er`, `${stem}est`];
}
