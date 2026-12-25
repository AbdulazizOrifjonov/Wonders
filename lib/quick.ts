// The everyday words inside the browser: the results stand there while the letter is still being typed, and the server's full answer
// (lib/dictionary.ts, a million and a half entries) follows. The list is one long text, which the browser searches in a millisecond.
import type { Hit } from "./dictionary";
import { api } from "./net.ts";
import { norm, queryLangs, uzToLatin, type Lang } from "./text.ts";

const FIELDS: Lang[] = ["en", "uz", "ru"], BEFORE = 4; // the words follow the id, the part of speech, the level and the guess
let text = "", low = "", asked: Promise<void> | undefined;

/** Takes the list of `everydayWords`. */
export function fill(list: string) { const small = list.toLowerCase().replace(/ё/g, "е").replace(/[\u2019\u2018\u02bb\u02bc`\u00b4\u02b9]/g, "'"); if (small.length === list.length) { text = list; low = small; } }
/** Fetches the list once; the browser keeps it for the next visits. */
export const bring = (reader: Lang): Promise<void> => (asked ??= api(`/api/quick/${reader === "en" ? "en" : "uz"}`).then(async (r) => { if (!r.ok) throw new Error(); fill(await r.text()); }).catch(() => { asked = undefined; }));

function read(line: string, lang: Lang, at: number): Hit {
  const [id, pos, level, guess, word, uz, ru, gloss] = line.split("\t"), list = (s: string) => s.split("|").filter(Boolean), from = line.lastIndexOf("|", at) + 1;
  return { id: Number(id), word: list(word)[0], head: "en", pos, level, lang, matched: line.slice(from, line.indexOf("|", from)), guess: Number(guess), uz: list(uz), ru: list(ru), en: [], gloss: gloss || undefined };
}

/** The very word first, then its translations, then the words that begin like it; each kind by how usual the word is. */
export function quick(query: string, only: Lang | null = null, limit = 12): Hit[] {
  const best = new Map<number, { score: number; lang: Lang; at: number }>();
  if (!low || !norm(query)) return [];
  for (const lang of queryLangs(query)) {
    const q = norm(lang === "uz" ? uzToLatin(query) : query); if ((only && only !== lang) || !q || q.includes("|")) continue;
    for (const [needle, exact] of [[`|${q}|`, true], [`|${q}`, false]] as const) for (let at = low.indexOf(needle), n = 0; at >= 0 && n < 500; at = low.indexOf(needle, at + 1), n++) {
      const start = low.lastIndexOf("\n", at) + 1; let field = -BEFORE; for (let i = low.indexOf("\t", start); i >= 0 && i < at; i = low.indexOf("\t", i + 1)) field++;
      if (FIELDS[field] !== lang) continue;
      const score = exact ? (lang === "en" ? 0 : low[at - 1] === "\t" ? 1 : 2) : lang === "en" ? 3 : 4, old = best.get(start);
      if (!old || score < old.score) best.set(start, { score, lang, at });
    }
  }
  return [...best].sort(([a, x], [b, y]) => x.score - y.score || a - b).slice(0, limit).map(([start, { lang, at }]) => { const end = text.indexOf("\n", start); return read(text.slice(start, end < 0 ? undefined : end), lang, at - start); });
}
