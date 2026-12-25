import { exact } from "./dictionary.ts";
import { gloss, LITTLE, PHRASES } from "./gloss.ts";
import { MAX_TEXT } from "./target.ts";
import { norm, queryLangs, uzToLatin } from "./text.ts";

/** `seen` is how the word stands in the picture; a word that is not `sure` may be a misread letter or two. */
export type Found = { word: string; uz: string; ru: string; seen: string; level: string | null; sure: boolean };
export type Scan = { words: Found[]; unknown: string[]; share: number };
export const MAX_SCAN = 12_000;

/** A word broken at the end of a line is put together again; table lines and bullets go. */
const mend = (text: string) => text.replace(/\r/g, "").replace(/(\p{L})[-¬]\n[ \t]*(\p{Ll})/gu, "$1$2").replace(/[|¦_*•·▪►●■©®"“”«»]/g, " ").replace(/[’‘ʻʼ`´]/g, "'");

/** Lines such as "apple – olma" or "olma = apple" are ready cards. The translation in the book is kept if it is a real word. */
function pair(line: string): Found | null {
  const sides = line.replace(/^\s*\(?\d+\s*[.)]?\s*/, "").split(/\s+[-–—=]+\s+|\s*[–—=:]\s*|\t+| {3,}/).map((s) => s.replace(/\(.*?\)|\[.*?\]|\/.*?\//g, "").replace(/^[\s.,;!?]+|[\s.,;!?]+$/g, "")).filter(Boolean);
  if (sides.length !== 2 || sides.some((s) => s.length > 40)) return null;
  for (const [a, b] of [[0, 1], [1, 0]]) {
    const right = sides[b].split(/\s*[,;/]\s*/)[0], en = queryLangs(sides[a])[0] === "en" ? exact(sides[a]).find((h) => h.lang === "en" && h.uz.length + h.ru.length > 0) : undefined, parts = right.split(/\s+/), own = exact(right)[0]?.lang ?? parts.map((x) => exact(x)[0]?.lang).find(Boolean); // of a longer translation one known word is enough
    if (!en || !own || own === "en" || LITTLE[norm(en.word)]) continue;
    return { word: en.word, uz: own === "uz" ? uzToLatin(right) : (en.uz[0] ?? ""), ru: own === "ru" ? right.toLowerCase() : (en.ru[0] ?? ""), seen: sides[a], level: en.level, sure: true };
  }
  return null;
}

/** Finds the words worth learning in a text that was read from a picture, in the order in which they stand there. */
export function scan(input: string): Scan {
  const words = new Map<string, Found>(), unknown = new Map<string, string>(), add = (f: Found) => { const key = norm(f.word); if (!words.has(key)) words.set(key, f); };
  let known = 0, all = 0;
  for (const line of mend(input.slice(0, MAX_SCAN)).split("\n")) {
    if (!/\p{L}{2}/u.test(line)) continue;
    const ready = pair(line);
    if (ready) { add(ready); known += 2; all += 2; continue; }
    const short = line.length > MAX_TEXT ? line.match(new RegExp(`.{1,${MAX_TEXT - 1}}(?:\\s|$)`, "gu")) ?? [] : [line]; // a long line is cut between words, or its end would be lost
    for (const { text, word, uz = "", ru = "" } of short.flatMap(gloss)) {
      if (!/\p{L}{2}/u.test(text)) continue;
      all++;
      if (!word) { if (/\p{L}{3}/u.test(text)) unknown.set(norm(text), text); continue; }
      known++;
      if (LITTLE[norm(word)] || LITTLE[norm(text)] || words.has(norm(word))) continue;
      const hit = exact(text).find((h) => h.word === word), level = hit?.level ?? null;
      if (!level && !PHRASES[norm(word)] && (/^\p{Lu}/u.test(word) || text.length < 3)) continue; // names of people and places, and specks read as letters
      add({ word, uz: hit?.lang === "uz" ? hit.matched : uz, ru: hit?.lang === "ru" ? hit.matched : ru, seen: text, level, sure: level !== null || (text.length > 4 && !/^\p{Lu}/u.test(text)) });
    }
  }
  return { words: [...words.values()], unknown: [...unknown.values()], share: all ? known / all : 0 };
}
