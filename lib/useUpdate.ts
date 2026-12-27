"use client";
// Tells whether the site has a newer version than the one that is open, and brings it at one press. A page says in <html data-built> when it was made, public/version.json names the newest.
import { useSyncExternalStore } from "react";
import type { RELEASE } from "../content/release";
import { oldApp } from "./phone";

export type Version = { at: number; what: typeof RELEASE };
/** `newer`: a version that is not here yet. `done`: the app has renewed itself since the visitor last looked. `dot`: the red point at the profile. `old`: the installed program itself needs a new file. */
export type Update = { step: "" | "load" | "same" | "fail"; newer: Version | null; done: boolean; dot: boolean; mine: number; old: boolean };
const NONE: Update = { step: "", newer: null, done: false, dot: false, mine: 0, old: false }, SEEN = "wonders.version", OFTEN = 10 * 60_000, all = new Set<() => void>();
let now = NONE, begun = false, asked = 0, failed = 0;
const show = (x: Partial<Update>) => { now = { ...now, ...x }; for (const tell of all) tell(); };
const newest = async (): Promise<Version> => { const r = await fetch("/version.json", { cache: "no-store", signal: AbortSignal.timeout(12_000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };

/** Looks by itself: when the app opens, when somebody comes back to it, and now and then while it stays open. */
async function look(rest = 60_000) {
  if (!now.mine || now.step === "load" || document.hidden || Date.now() - asked < rest) return; asked = Date.now();
  try { const v = await newest(); if (v.at > now.mine) show({ newer: v, dot: true }); } catch { /* no net: next time */ }
}
function begin() {
  if (begun) return; begun = true; const mine = Number(document.documentElement.dataset.built) || 0; if (!mine) return;
  let done = false; try { const seen = localStorage.getItem(SEEN); done = seen ? +seen < mine : !!localStorage.getItem("wonders.progress"); if (!done && !seen) localStorage.setItem(SEEN, String(mine)); } catch { /* private mode */ } // nothing is new to a new visitor
  show({ mine, done, dot: done, old: oldApp() }); setTimeout(look, 3000); setInterval(look, OFTEN); document.addEventListener("visibilitychange", () => void look());
  navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data === "new") void look(0); });
}
export const useUpdate = (): Update => useSyncExternalStore((tell) => { all.add(tell); begin(); return () => { all.delete(tell); }; }, () => now, () => NONE);
/** The visitor has read that the app has renewed itself. */
export function seen() { try { localStorage.setItem(SEEN, String(now.mine)); } catch { /* private mode */ } if (now.dot && !now.newer) show({ dot: false }); }

/** Asks public/sw.js for something and waits for the answer; 0 when none comes. */
const tell = (worker: ServiceWorker, what: object, ms: number) => new Promise<number>((done) => { const c = new MessageChannel(); c.port1.onmessage = (e) => done(Number(e.data) || 0); setTimeout(() => done(0), ms); worker.postMessage(what, [c.port2]); });
/** The button: brings the newest version and opens it. When the kept copy cannot take it up twice (a full phone, say), the copy is given up and the page comes from the site. */
export async function update() {
  if (now.step === "load") return; show({ step: "load" });
  try {
    const v = await newest(); if (v.at <= now.mine) return show({ step: "same", newer: null, dot: false }); show({ newer: v, dot: true });
    const worker = (await navigator.serviceWorker?.getRegistration())?.active; let ready = !worker || (await tell(worker, { renew: v.at }, 75_000)) > now.mine;
    if (!ready && failed++) { await tell(worker!, { leave: true }, 10_000); ready = true; } if (ready) return location.reload();
  } catch { /* no net */ }
  show({ step: "fail" });
}
