// The level test: thirty tasks from A1 to C2, five of each level, and what they say about the learner. It is an estimate from grammar, words and reading; nobody is heard speaking.
import { TASKS, type Task } from "../content/level-test.ts";
import type { Stage } from "./plan.ts";
import { LEVELS, shuffle } from "./practice.ts";

/** Tasks of one level, and how many of them show that somebody has it. */
export const EACH = 5, PASS = 3, COUNT = LEVELS.length * EACH;
const all = new Map(Object.values(TASKS).flat().map((x) => [x.id, x]));
/** One place of the test: the task, and in which order its options or words are shown. */
export type Place = { id: string; order: number[] };
/** A test that is going on, as this phone keeps it: an answer is a text, null when it was passed over. */
export type Run = { list: Place[]; answers: (string | null)[]; at: number; over: boolean };
export const taskOf = (p: Place): Task => all.get(p.id)!;
const shown = (x: Task) => (x.kind === "order" ? x.words : "options" in x ? x.options : []);

/** Half of the tasks of every kind, the levels one after another. Those of the last test stay out, so a second try is another test. */
export function draw(last: string[] = [], random: () => number = Math.random): Run {
  const list = LEVELS.flatMap((l) => { const kinds = [...new Set(TASKS[l].map((x) => x.kind))]; return shuffle(kinds.flatMap((k) => { const own = shuffle(TASKS[l].filter((x) => x.kind === k), random); return [...own.filter((x) => !last.includes(x.id)), ...own.filter((x) => last.includes(x.id))].slice(0, own.length / 2); }), random); });
  const mix = (n: number) => { const plain = Array.from({ length: n }, (_, i) => i); for (let i = 0; i < 9; i++) { const next = shuffle(plain, random); if (next.some((x, at) => x !== at)) return next; } return plain.reverse(); };
  return { list: list.map((x) => ({ id: x.id, order: x.kind === "order" ? mix(x.words.length) : shuffle(shown(x).map((_, i) => i), random) })), answers: Array<null>(COUNT).fill(null), at: 0, over: false };
}
const plain = (s: string) => s.toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, "'").replace(/\s+/g, " ").trim().replace(/[.,!?]+$/, "").trim();
export function isRight(x: Task, answer: string | null): boolean {
  if (answer === null) return false;
  if (x.kind === "gap") return x.answers.includes(plain(answer)); if (x.kind === "order") return answer === x.words.join(" "); if (x.kind === "wrong") return answer === x.parts[x.bad];
  return answer === x.options[0];
}
/** The right answer as three pieces: what stands before it, the answer, and what comes after. */
export function solved(x: Task): [string, string, string] {
  if (x.kind === "order") return ["", x.words.join(" ") + x.end, ""];
  if (x.kind === "wrong") return [x.parts.slice(0, x.bad).map((p) => `${p} `).join(""), x.fix, x.parts.slice(x.bad + 1).map((p) => ` ${p}`).join("")];
  if (x.kind === "read") return [`${x.ask} `, x.options[0], ""]; if (x.kind === "near") return [`${x.text.replaceAll("**", "")} `, `= ${x.options[0]}`, ""];
  const [before, after] = x.text.split("___"); return [before, x.kind === "gap" ? x.answers[0] : x.options[0], after.replace(/^ \([a-z]+\)/, "")];
}
export type Score = { level: Stage; right: number; /** right answers of each level, A1 first */ by: number[] };
/** The highest level of which three tasks out of five are right, as long as all tasks up to there are right as often. So one slip in an easy level costs nothing, and a lucky guess in a hard one brings nothing. */
export function score(ok: boolean[]): Score {
  const by = LEVELS.map((_, i) => ok.slice(i * EACH, (i + 1) * EACH).filter(Boolean).length); let level: Stage = "zero", sum = 0;
  by.forEach((n, i) => { sum += n; if (n >= PASS && sum >= (i + 1) * PASS) level = LEVELS[i]; }); return { level, right: sum, by };
}
export const scoreOf = (r: Run) => score(r.list.map((p, i) => isRight(taskOf(p), r.answers[i])));

const KEY = "wonders.test";
/** The test this phone keeps; null when there is none, or when it holds a task that is no longer there. */
export function kept(): Run | null {
  try { const x = JSON.parse(localStorage.getItem(KEY) ?? "null") as Run | null; return x && x.list.length === COUNT && x.answers.length === COUNT && x.at >= 0 && x.at < COUNT && x.list.every((p) => all.has(p.id) && p.order.length === shown(taskOf(p)).length) ? x : null; } catch { return null; }
}
export const keepRun = (r: Run) => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* private mode: until the page closes */ } };
