// Which pieces of an answer a voice reads without stopping. No browser is needed here, so tests can read it.
import type { Say } from "./speech.ts";
import type { Lang } from "./text.ts";

/** Pieces of one language and one feeling are read in one breath, which sounds far more natural than one by one. A Russian answer keeps its
 * English words in the same breath: its voices speak both languages, so one person says the whole sentence. */
export type Breath = { text: string; lang: Lang; mood: Say["mood"]; parts: { say: Say; i: number; from: number }[]; alone?: true };
export function breaths(items: Say[], most = 230): Breath[] {
  const out: Breath[] = [];
  const both = items.some((s) => s.lang === "ru");
  items.forEach((say, i) => { const last = out.at(-1), text = say.said ?? say.text, lang = both && say.lang === "en" ? "ru" : say.lang, long = lang !== say.lang && text.split(" ").length > 4; /* a whole English sentence is a breath of its own */ if (last && last.lang === lang && last.mood === say.mood && !long && !last.alone && last.text.length + text.length < most) { last.parts.push({ say, i, from: last.text.length + 1 }); last.text += ` ${text}`; } else out.push({ text, lang, mood: say.mood, parts: [{ say, i, from: 0 }], ...(long ? { alone: true } : {}) }); });
  return out;
}
