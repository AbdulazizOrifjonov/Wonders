// The site's own ear: starts scripts/ear.ts, hands it the sound phrase by phrase and gives back what was heard.
import { spawn, type ChildProcess } from "node:child_process";
import { join } from "node:path";
import type { Order, Piece, Report, Tongue, Warm } from "../scripts/ear.ts";
import { earPlace, earStands } from "./earplace.ts";
import { LANGS, uzToLatin } from "./text.ts";
import { bare, choose, doubtful, gaps, wordsOf, type Known, type Word } from "./tongues.ts";

type Job = { order: Order; /** only for the live text: a newer one takes its place */ draft: string | null; done: (p: Piece[]) => void; failed: (e: Error) => void };
type Ear = { child: ChildProcess | null; ready: boolean; busy: Job | null; line: Job[]; next: number; broken: number };
const ear: Ear = ((globalThis as { wondersEar?: Ear }).wondersEar ??= { child: null, ready: false, busy: null, line: [], next: 1, broken: 0 }); // one for the whole site, however many times this file is loaded
export class Late extends Error {}

/** Whether the hearing model is on this computer (`npm run ear` puts it there) and has not just failed. */
export const hasEar = () => Date.now() - ear.broken > 60_000 && earStands();
export const earReady = () => ear.ready;
/** Opens the model, which takes some seconds the first time; later it only makes sure that the model is at hand. */
export function wakeEar() {
  if (ear.ready && !ear.busy) ear.child?.send({ warm: true } satisfies Warm); if (ear.child || !hasEar()) return;
  const { NODE_OPTIONS: _, ...env } = process.env, child = spawn(process.execPath, [join(/* turbopackIgnore: true */ process.cwd(), "scripts", "ear.ts"), earPlace()], { env, windowsHide: true, serialization: "advanced", stdio: ["ignore", "ignore", "inherit", "ipc"] });
  ear.child = child;
  const over = (why: string) => { if (ear.child !== child) return; const lost = [ear.busy, ...ear.line]; ear.child = null; ear.ready = false; ear.busy = null; ear.line = []; ear.broken = Date.now(); console.error("ear:", why); for (const j of lost) j?.failed(new Error(why)); };
  child.on("error", (e) => over(e.message)); child.on("exit", (code) => over(`closed (${code})`));
  child.on("message", (r: Report) => {
    if ("ready" in r) ear.ready = true;
    else if (ear.busy?.order.id === r.id) { const j = ear.busy; ear.busy = null; if ("pieces" in r) j.done(r.pieces); else j.failed(new Error(r.failed)); }
    work();
  });
}
function work() { if (!ear.ready || ear.busy || !ear.line.length) return; const at = Math.max(0, ear.line.findIndex((j) => j.draft === null)); [ear.busy] = ear.line.splice(at, 1); ear.child!.send(ear.busy!.order); }
function listen(sound: Int16Array, tongue: Tongue, draft: string | null, signal?: AbortSignal): Promise<Piece[]> {
  if (!ear.child) wakeEar(); if (!ear.child) return Promise.reject(new Error("no ear"));
  return new Promise((done, failed) => {
    const job: Job = { order: { id: ear.next++, sound, tongue }, draft, done, failed }, leave = () => { const i = ear.line.indexOf(job); if (i >= 0) { ear.line.splice(i, 1); failed(new Late()); } };
    if (draft !== null) for (const old of ear.line.filter((j) => j.draft === draft)) { ear.line.splice(ear.line.indexOf(old), 1); old.failed(new Late()); }
    signal?.addEventListener("abort", leave, { once: true }); ear.line.push(job); work();
  });
}
const alike = (a: string, b: string) => { const [x, y] = [a, b].map((w) => uzToLatin(bare(w)).slice(0, 4)); return x.length > 2 && x === y; };
/** Writes down a phrase of 16 kHz sound in which languages may change from word to word. What is not clear is listened to again, more carefully; a draft (named by who speaks) is not. */
export async function write(sound: Int16Array, known: Known, draft: string | null = null, signal?: AbortSignal): Promise<Word[]> {
  const first = await listen(sound, { uz: 1, en: 1, ru: 1 }, draft, signal); if (draft !== null) return wordsOf(first);
  const words = choose(doubtful(first, known) ? [first, await listen(sound, { en: 1 }, null, signal)] : [first], known);
  for (const [from, to] of gaps(words, sound).reverse()) { // a voice, but no words: that piece is listened to alone
    const piece = sound.slice(Math.round(from * 16000), Math.round(to * 16000)), at = words.filter((w) => w.at < from).length, next = words[at];
    const heard = choose([await listen(piece, { uz: 1, en: 1, ru: 1 }, null, signal), await listen(piece, { en: 1 }, null, signal)], known), found = heard.map((w) => ({ ...w, at: w.at + from, end: w.end + from })).filter((w) => !next || w.at < next.at - 0.25); // the beginning of the next word is in the piece, too
    const twin = found.length === 1 ? [at - 1, at].find((i) => words[i] && alike(found[0].text, words[i].text)) : undefined; // a long word sounds on before or after the moment it was written
    if (twin !== undefined) { if (found[0].sure > words[twin].sure) words[twin] = { ...found[0], at: words[twin].at }; continue; }
    if (found.length && found.every((w) => w.sure > -0.9 && LANGS.some((l) => known(bare(w.text), l) === 1))) words.splice(at, 0, ...(at ? found.map((w) => ({ ...w, text: w.text.toLowerCase().replace(/[.,!?]+$/, "") })) : found));
  }
  return words;
}
