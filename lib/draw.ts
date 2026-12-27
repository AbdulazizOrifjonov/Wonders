// The questions of a Word Battle. The server draws them for two people, and for a game with an AI player the device itself can do it (lib/offline.ts).
import { LEVELS, type Ask } from "./arena.ts";
import type { Kind, Meaning, Quiz, Sort } from "./crowd.ts";
import { shuffle } from "./practice.ts";
import { norm } from "./text.ts";

export type Word = { word: string; uz: string[]; ru: string[] };
const dice = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const kind = (w: Word) => (/moq$/.test(w.uz[0]) ? "verb" : /(ый|ий|ой)$/.test(w.ru[0]) ? "adjective" : "noun");
/** A fair word: its answer does not give itself away, and fits on a button. */
const fair = (w: Word) => w.uz[0] && w.ru[0] && [w.uz[0], w.ru[0]].every((x) => x.length <= 28 && !/^[-.]|[()]/.test(x) && norm(x) !== norm(w.word)) && !/[A-Z]{2}/.test(w.word);

/** Words of a level (or of all of them) with three wrong answers each: of the same kind, and never another translation of the word. */
export function draw(of: (level: string) => Word[], level: string, count: number, random: () => number = dice): { asks: Ask[]; right: number[] } {
  const once = new Set<string>(), pool = (level === "mix" ? LEVELS.slice(0, 4) : [level]).flatMap(of).filter((w) => fair(w) && !once.has(w.word) && !!once.add(w.word)), kinds = Map.groupBy(pool, kind), asks: Ask[] = [], right: number[] = [];
  for (const w of shuffle(pool, random)) {
    if (asks.length === count) break;
    const others: Word[] = [], clash = (a: Word, b: Word) => a.word === b.word || (["uz", "ru"] as const).some((l) => a[l].some((x) => b[l].some((y) => norm(x) === norm(y))));
    for (const o of shuffle(kinds.get(kind(w))!, random)) { if (others.length === 3) break; if (![w, ...others].some((x) => clash(x, o))) others.push(o); }
    if (others.length < 3) continue;
    const options = shuffle([w, ...others], random); asks.push({ word: w.word, options: options.map((o) => ({ uz: o.uz[0], ru: o.ru[0] })) }); right.push(options.indexOf(w));
  }
  return { asks, right };
}

/** The questions of a group game (lib/crowd.ts). In a mixed one every second is of either sort, and of the claims half are true; `real` are the true translations. */
export function drawCrowd(of: (level: string) => Word[], kind: Kind, level: string, count: number, random: () => number = dice): { quiz: Quiz[]; right: number[]; real: Meaning[] } {
  const { asks, right } = draw(of, level, count, random), half = <T>(n: number, a: T, b: T) => shuffle(Array.from({ length: n }, (_, i) => (i % 2 ? a : b)), random);
  const sorts: Sort[] = kind === "mix" ? half(asks.length, "truth", "find") : asks.map(() => kind), claims = half(sorts.filter((s) => s === "truth").length, 0, 1), real = asks.map((a, i) => a.options[right[i]]);
  const all = Map.groupBy(LEVELS.flatMap(of), (w) => w.word), fits = (word: string, m: Meaning) => !!all.get(word)?.some((w) => w.uz.some((x) => norm(x) === norm(m.uz)) || w.ru.some((x) => norm(x) === norm(m.ru))); // "talk" stands on two levels with two meanings, and neither of them is a wrong one
  return { real, ...asks.reduce<{ quiz: Quiz[]; right: number[] }>((out, a, i) => {
    if (sorts[i] === "find") { out.quiz.push({ ...a, sort: "find" }); out.right.push(right[i]); return out; }
    const lies = a.options.filter((o, k) => k !== right[i] && !fits(a.word, o)), lie = lies.length ? claims.pop()! : 0; out.quiz.push({ word: a.word, sort: "truth", options: [lie ? lies[Math.floor(random() * lies.length)] : real[i]] }); out.right.push(lie); return out;
  }, { quiz: [], right: [] }) };
}
