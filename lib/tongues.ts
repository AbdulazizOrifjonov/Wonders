// Puts together what the ear heard: pieces into words, and the best of several ways of hearing the same phrase.
// Listening once for all three languages is right most of the time; English with an accent or a lone Russian word is
// often clearer to an ear set for that language only. Where they differ, the surer one wins and the dictionary has a say.
import type { Piece } from "../scripts/ear.ts";
import type { Lang } from "./text.ts";

export type Word = { text: string; at: number; end: number; /** 0 is certain */ sure: number };
/** How far a word (small letters, no marks around it) belongs to a language, in any of its forms: 1 yes, 0 no, between them when it only sounds like one of its words. */
export type Known = (word: string, lang: Lang) => number;

export const bare = (w: string) => w.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").replace(/ё/g, "е").replace(/^[^\p{L}\d]+|[^\p{L}\d%]+$/gu, "");
export function wordsOf(pieces: Piece[]): Word[] {
  const out: (Word & { n: number })[] = []; let fresh = true; // the mark may come alone, before the word
  for (const [s, at, sure] of pieces) {
    const w = out.at(-1), text = s.replace(/▁/g, ""), letters = /[\p{L}\d]/u.test(text) ? Math.max(1, text.length) : 0; fresh ||= s.startsWith("▁"); if (!text) continue;
    if (!w || fresh) { fresh = false; out.push({ text, at, end: at + 0.12, sure: letters ? sure : 0, n: letters }); continue; }
    if (letters) { w.sure = (w.sure * w.n + sure * letters) / (w.n + letters); w.n += letters; w.end = at + 0.12; } w.text += text;
  }
  return out.map(({ n: _, ...w }) => w);
}
const cyrillic = (w: string) => /[а-яёўқғҳ]/i.test(w);
/** 0 for a word of the language its letters point to, 1 for a word nobody knows; a name in the middle of a sentence may be unknown. */
function strange(w: Word, first: boolean, known: Known): number {
  const b = bare(w.text); if (!b || /\d/.test(b)) return 0;
  if (/[а-яё]/i.test(b) && /[a-z]/i.test(b)) return 1.5; // letters of two alphabets in one word
  const off = 1 - (cyrillic(b) ? known(b, "ru") : known(b, "uz") || known(b, "en")); return off === 1 && !first && /^\p{Lu}/u.test(w.text) ? 0.7 : off;
}
const UNKNOWN = 0.6, cost = (ws: Word[], first: boolean, known: Known) => (ws.length ? ws.reduce((a, w, i) => a - w.sure + UNKNOWN * strange(w, first && !i, known), 0) / ws.length : 0.9);
/** Numbers in figures are wanted wherever one of the hearings has them. */
const figures = (ws: Word[]) => (ws.some((w) => /\d/.test(w.text)) ? 0.5 : 0);
/** Whether a phrase deserves a second listening. */
export function doubtful(pieces: Piece[], known: Known): boolean {
  const ws = wordsOf(pieces); return !ws.length || ws.some((w, i) => w.sure < -0.45 || strange(w, !i, known) >= 1 || (i > 0 && w.at - ws[i - 1].end > 0.75));
}
/** The words of several hearings of one phrase, each place taken from the hearing that is surest there. The first hearing is preferred when in doubt. */
export function choose(hearings: Piece[][], known: Known): Word[] {
  let base = wordsOf(hearings[0]);
  for (const other of hearings.slice(1).map(wordsOf)) {
    if (!base.length) { base = other; continue; } if (!other.length) continue;
    // places where both heard the same word at the same time
    const n = base.length, m = other.length, same = (i: number, j: number) => bare(base[i].text) === bare(other[j].text) && Math.abs(base[i].at - other[j].at) < 0.5;
    const best = Array.from({ length: n + 1 }, () => new Int16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i][j] = same(i, j) ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    const out: Word[] = []; let i = 0, j = 0, a = 0, b = 0, theirs = false; // whose words came last: the marks after a common word follow them
    const settle = (i1: number, j1: number) => { const x = base.slice(a, i1), y = other.slice(b, j1); if (x.length || y.length) { theirs = cost(y, !b, known) - figures(y) < cost(x, !a, known) - figures(x) - 0.1; out.push(...(theirs ? y : x)); } };
    while (i < n && j < m) { if (same(i, j)) { settle(i, j); out.push({ ...base[i], text: (theirs ? other[j] : base[i]).text, sure: Math.max(base[i].sure, other[j].sure) }); a = ++i; b = ++j; } else if (best[i + 1][j] >= best[i][j + 1]) i++; else j++; }
    settle(n, m); base = out;
  }
  return base;
}
/** Stretches of a phrase, in seconds, where somebody speaks but no word was heard. */
export function gaps(words: Word[], sound: Int16Array): [from: number, to: number][] {
  const FRAME = 320, level = Array.from({ length: Math.floor(sound.length / FRAME) }, (_, i) => { let e = 0; for (let j = i * FRAME; j < (i + 1) * FRAME; j++) e += sound[j] * sound[j]; return Math.sqrt(e / FRAME); });
  const sorted = [...level].sort((a, b) => a - b), voice = Math.max(200, (sorted[Math.floor(sorted.length * 0.8)] ?? 0) * 0.3), long = sound.length / 16000, out: [number, number][] = [];
  for (let i = 0; i <= words.length; i++) {
    const from = i ? words[i - 1].end + 0.05 : 0, to = i < words.length ? words[i].at : long; if (to - from < 0.5 || /\d/.test((words[i - 1]?.text ?? "") + (words[i]?.text ?? ""))) continue; // figures are said longer than they are written
    const loud = level.slice(Math.round(from * 50), Math.round(to * 50)).filter((l) => l > voice).length / 50; if (loud > 0.35 && words.length) out.push([Math.max(0, from - 0.05), Math.min(long, to + 0.1)]);
  }
  return out;
}
