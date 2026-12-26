"use client";
// The installed apps (apps/) renew themselves at one press: they fetch the newest file and put it in, and tell the page how far they are.
import { useSyncExternalStore } from "react";
import { oldApp, phone } from "./phone";

/** "load": the file is coming; "ask": the phone's own window is open and waits for an answer; "fail": nothing came. */
export type Renewing = { state: "off" | "load" | "ask" | "fail"; share: number };
type Host = { postMessage(x: string): void };
declare global { interface Window { wondersRenew?: (state: Renewing["state"], share: number) => void } }
const OFF: Renewing = { state: "off", share: 0 }, all = new Set<() => void>(); let now = OFF, alone: boolean | undefined;
const show = (next: Renewing) => { now = next; for (const tell of all) tell(); };
/** The window of the Windows program; up to 1.2 it did not listen. */
const host = (): Host | undefined => (/ WondersApp\/1\.[012]\b/.test(navigator.userAgent) ? undefined : (window as { chrome?: { webview?: Host } }).chrome?.webview);
const wake = () => { window.wondersRenew ??= (state, share) => show({ state, share }); };
export const useRenewing = (): Renewing => useSyncExternalStore((tell) => { wake(); all.add(tell); return () => { all.delete(tell); }; }, () => now, () => OFF);
/** False for an app from before 1.3: there the browser has to bring the file. */
export const canRenew = () => !!phone()?.update || !!host();
export function renew() { wake(); show({ state: "load", share: 0 }); const p = phone(); if (p?.update) p.update(); else host()?.postMessage("update"); }
/** Fetches a newer app ahead of time. True when it will be put in without anybody pressing anything: then there is no need to speak of it. */
export function renewsAlone(): boolean {
  if (alone !== undefined) return alone; if (!oldApp()) return false;
  try { const p = phone(), h = host(); if (h) h.postMessage("prepare"); return (alone = h ? true : !!p?.prepare?.()); } catch { return (alone = false); }
}
