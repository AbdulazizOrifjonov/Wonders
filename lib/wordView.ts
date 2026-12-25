"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { WordPage } from "./dictionary";
import { wordPage } from "./names";
import { api } from "./net";
import type { Lang } from "./text";

/** A word opened on top of the page that is there already; `sub` is the translation that the pressed row shows, so something stands there at once. */
export type Shown = { word: string; of: Lang; sub?: string };
let shown: Shown | null = null, back: number | undefined; const all = new Set<() => void>();
const put = (next: Shown | null) => { shown = next; for (const tell of all) tell(); };
export const useShown = () => useSyncExternalStore((tell) => { all.add(tell); return () => { all.delete(tell); }; }, () => shown, () => null);
export const closeWord = () => put(null);
/** Where the page under the word had been scrolled to, once. */
export const scrolled = () => { const y = back; back = undefined; return y; };

/** The address changes, the page below stays as it is: "back" finds the same list at the same place. */
export function openWord(next: Shown) {
  history.replaceState({ ...history.state, y: scrollY }, "");
  history.pushState({ word: next }, "", wordPage(next.word, next.of)); put(next);
}
/** "Back" and "forward" of the browser. */
export function watchBack() {
  const go = (e: PopStateEvent) => { const next: Shown | null = e.state?.word ?? null; if (shown && !next) back = e.state?.y; if (next || shown) put(next); };
  addEventListener("popstate", go); return () => removeEventListener("popstate", go);
}

const pages = new Map<string, WordPage | null>(), asked = new Map<string, Promise<void>>(), key = (word: string, of: Lang) => `${of}:${word}`;
/** Asks for the page of a word; a press asks as soon as the finger touches the screen. */
export function wantWord(word: string, of: Lang): Promise<void> {
  const k = key(word, of); if (pages.has(k)) return Promise.resolve();
  if (!asked.has(k)) asked.set(k, api(`/api/word?w=${encodeURIComponent(word)}&of=${of}`).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); pages.set(k, await r.json()); }).finally(() => asked.delete(k)));
  return asked.get(k)!;
}
/** `undefined` while it is on its way, null when there is no such word. */
export function useWord({ word, of }: Shown): { page?: WordPage | null; failed: boolean; again: () => void } {
  const [state, set] = useState({ n: 0, failed: false });
  useEffect(() => { let gone = false; if (!pages.has(key(word, of))) wantWord(word, of).then(() => { if (!gone) set((s) => ({ ...s, failed: false })); }, () => { if (!gone) set((s) => ({ ...s, failed: true })); }); return () => { gone = true; }; }, [word, of, state.n]);
  return { page: pages.get(key(word, of)), failed: state.failed, again: () => set((s) => ({ n: s.n + 1, failed: false })) };
}
