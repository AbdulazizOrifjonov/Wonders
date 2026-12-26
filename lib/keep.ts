// The copy for the time without internet: all pages, pictures and the dictionary on the device. public/sw.js brings and keeps it; here the page
// asks for it and shows how far it is. Nobody has to press anything: an installed app begins by itself, a browser as soon as its visitor comes back another day.
import { useSyncExternalStore } from "react";
import type { Contents } from "./pocket.ts";

/** What scripts/pocket.ts has made: each file with its size and its contents as a short number. */
export type List = { made: string; version: string; /** the drawing the pictures of public/3d belong to (SHOT in lib/art.ts) */ shot: string; pages: string[]; files: [path: string, size: number, hash: string][]; camera: [path: string, size: number, hash: string][]; words: { size: number; pieces: [name: string, size: number][]; it: Contents }; /** all of `files` once more, one after another in a few large ones */ parcels: [name: string, size: number, files: number][] };
/** The same names as in public/sw.js. */
export const BOX = "pocket-1", LIST = "/-/list";
/** "waiting": the connection was lost, it goes on by itself; "full": there is no room on the device. */
export type Keep = { state: "off" | "loading" | "waiting" | "full" | "ready"; done: number; all: number; /** the reader of pictures too */ camera: boolean };

const KEY = "wonders.pocket", LATER = "wonders.pocket.later", CAMERA = "wonders.pocket.camera", FIRST = "wonders.first", DAY = 20 * 3_600_000, OFF: Keep = { state: "off", done: 0, all: 0, camera: false }, all = new Set<() => void>(); let now: Keep = OFF, awake = false, more = false; // `more`: the reader of pictures was asked for just now
/** "ready" when everything has once been here, "on" while it comes, "no" when the visitor has removed it from the device. */
export const wished = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const mark = (x: string) => { try { localStorage.setItem(KEY, x); } catch { /* private mode: asked again next time */ } };
/** The dictionary is on this device. */
export const has = () => wished() === "ready";
export const canKeep = () => typeof caches !== "undefined" && "serviceWorker" in navigator && process.env.NODE_ENV === "production";
const send = (keep: string) => { void navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ keep })); };
const show = (next: Keep) => { now = next; for (const tell of all) tell(); };

function wake() {
  if (awake || !canKeep()) return; awake = true; const was = wished(); if (was === "ready") now = { ...OFF, state: "ready" }; else if (was === "on") now = { ...OFF, state: "loading" };
  const on = () => { if (now.state === "loading" || now.state === "waiting") send("on"); };
  navigator.serviceWorker.addEventListener("message", ({ data }) => {
    const keep: Keep | undefined = data?.keep; if (!keep || (more && keep.state === "ready" && !keep.camera)) return; // the second: that was the end of what went on before
    if (keep.state === "ready" || keep.state === "off") more = false;
    if (keep.state === "ready") mark("ready"); else if (keep.state === "off" && wished() !== "no") { try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } }
    const busy = (x: Keep) => x.state === "loading" || x.state === "waiting"; if (!(has() && busy(keep) && !busy(now))) show(keep); // a newer copy comes quietly: the old one works until it is here
    if (data.more) send("on");
  });
  addEventListener("online", on); setInterval(() => { if (!document.hidden && navigator.onLine) on(); }, 20_000); // a browser may stop the worker in the middle of a long download
}
export const useKeep = (): Keep => useSyncExternalStore((tell) => { wake(); all.add(tell); return () => { all.delete(tell); }; }, () => now, () => OFF);
const never = () => () => {};
/** False on the server and at the first drawing, so that both draw the same. */
export const useCanKeep = (): boolean => useSyncExternalStore(never, canKeep, () => false);
/** Brings everything, with `camera` the reader of pictures too. `quiet`: nobody has pressed anything, so the browser is not made to ask either (Firefox would). */
export function keepAll(camera = false, quiet = false) { wake(); more = camera; if (!has()) mark("on"); show({ ...now, state: "loading", camera }); if (!quiet) void navigator.storage?.persist?.().catch(() => {}); send(camera ? "camera" : "all"); }
export function throwAway() { mark("no"); try { localStorage.removeItem(CAMERA); } catch { /* nothing was kept */ } show(OFF); send("off"); }
/** How many bytes it is, without and with the camera. */
export const sizes = async (): Promise<{ all: number; camera: number }> => { const list: List = await (await fetch("/offline/list.json")).json(), sum = (x: [unknown, number, ...unknown[]][]) => x.reduce((n, f) => n + f[1], 0); return { all: sum(list.files) + sum(list.words.pieces) + list.pages.length * 14_000 + 900_000, camera: sum(list.camera) }; };
/** The phone was told to save internet: then only the visitor may begin. */
export const saves = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
/** Called a moment after every opening: brings the copy without a word. An app gets everything; a browser tab only on another day than its first,
    and without the reader of pictures, so that nobody who looks in once pays for 50 MB. */
export function begin(app: boolean) {
  if (!canKeep()) return;
  try {
    if (localStorage.getItem(LATER)) { localStorage.removeItem(LATER); if (wished() === "no") localStorage.removeItem(KEY); } // "Later" was a button of the time when this was still asked
    const first = Number(localStorage.getItem(FIRST)); if (!first) localStorage.setItem(FIRST, String(Date.now()));
    if (saves() || (!app && !(first && Date.now() - first > DAY))) return; const w = wished();
    if (!w) keepAll(app, !app); else if (w === "ready" && app && !localStorage.getItem(CAMERA)) send("camera"); else return; if (app) localStorage.setItem(CAMERA, "1");
  } catch { /* private mode: nothing would stay */ }
}
