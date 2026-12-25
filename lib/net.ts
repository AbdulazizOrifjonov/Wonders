// The door to the server. When the internet is away, or too slow for a dictionary, the copy on the device answers (lib/keep.ts, lib/offline.ts).
import { useSyncExternalStore } from "react";
import { has } from "./keep.ts";
import type { Said } from "./offline.ts";
import type { Ask } from "./offline.worker.ts";
import { LANGS } from "./text.ts";

/** Stands in an answer that the device gave. */
export const OWN = "x-offline";
const SLOW = 2500, AGAIN = 15_000, IDLE = 90_000, CALM = 1200; // milliseconds: how long a word is waited for, how often a lost net is tried, when the dictionary leaves the memory, and how long the app first opens in peace
const SAME = /^\/api\/(search|words?|quick|level|gloss|scan)\b|^\/api\/battle\?bot$/; // here the device says the same as the server; where the AI answers, its own answer is only for when there is no net
let lost = false, until = 0, probe: ReturnType<typeof setTimeout> | undefined, watched = false; const all = new Set<() => void>();

/** There is no internet just now. A phone can be on a Wi-Fi that leads nowhere, so what the browser says is not enough. */
export const gone = () => lost || (typeof navigator !== "undefined" && !navigator.onLine);
const tell = () => { for (const f of all) f(); };
/** A small file that is never kept: does the site answer? */
const reach = async () => { try { return (await fetch("/offline/list.json", { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(4000) })).status < 500; } catch { return false; } };
function good() { clearTimeout(probe); if (lost) { lost = false; tell(); } until = 0; if (worker && !waiting.size) rest(); }
function bad() {
  until = Date.now() + AGAIN; if (!lost) { lost = true; tell(); if (has()) wake(); } clearTimeout(probe);
  probe = setTimeout(async () => { if (document.hidden || !(await reach())) bad(); else good(); }, AGAIN);
}
function watch() {
  if (watched) return; watched = true; addEventListener("online", () => { until = 0; tell(); void reach().then((ok) => (ok ? good() : bad())); }); addEventListener("offline", () => { tell(); if (has()) wake(); }); if (!has()) return; if (gone()) wake();
  setTimeout(() => { if (!gone()) void reach().then((ok) => { if (!ok) bad(); }); }, CALM); // a Wi-Fi that leads nowhere is noticed before the first question
}
/** For the sign "no internet" and for the pages that need it. */
export const useAway = (): boolean => useSyncExternalStore((f) => { watch(); all.add(f); return () => { all.delete(f); }; }, gone, () => false);

let worker: Worker | undefined, n = 0, off: ReturnType<typeof setTimeout> | undefined; const waiting = new Map<number, (said: Said | null) => void>();
const drop = () => { worker?.terminate(); worker = undefined; for (const done of waiting.values()) done(null); waiting.clear(); };
/** With the internet back the dictionary is not needed in the memory for long. */
const rest = () => { clearTimeout(off); off = setTimeout(() => { if (!gone() && !waiting.size) drop(); }, IDLE); };
function start(): Worker {
  if (worker) return worker; worker = new Worker(new URL("./offline.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = ({ data }: MessageEvent<{ n: number; said: Said | null }>) => { waiting.get(data.n)?.(data.said); waiting.delete(data.n); }; worker.onerror = drop; return worker;
}
/** The dictionary is taken out of its box before the first question. */
const wake = () => { try { start().postMessage("wake"); } catch { /* an old browser: only the net */ } };
async function device(address: string, init: RequestInit): Promise<Response | null> {
  const ask: Ask = { n: ++n, address, sent: typeof init.body === "string" ? init.body : null, lang: LANGS.find((x) => x === document.documentElement.lang) ?? "uz" };
  const said = await new Promise<Said | null>((done) => { waiting.set(ask.n, done); try { start().postMessage(ask); } catch { waiting.delete(ask.n); done(null); } });
  if (!gone()) rest(); return said && new Response(said.text, { headers: { "Content-Type": said.type, [OWN]: "1" } });
}

/** Like `fetch`, for the addresses of app/api. An answer of the device has the header OWN. */
export async function api(address: string, init: RequestInit = {}): Promise<Response> {
  const stop = init.signal, ended = () => { if (stop?.aborted) throw stop.reason; };
  const net = (signal = stop) => fetch(address, { ...init, signal }).then((r) => { good(); return r; }, (e) => { if (!signal?.aborted) bad(); throw e; });
  watch(); if (!has()) return net();
  const same = SAME.test(address);
  if (!navigator.onLine || (same && Date.now() < until)) { const own = await device(address, init); ended(); return own ?? net(); }
  // The net first. A word waits for it only a moment; an answer of the AI may take its time as long as the site can be reached at all.
  const cut = new AbortController(), asked = net(stop ? AbortSignal.any([stop, cut.signal]) : cut.signal), late = new Promise<"late">((done) => setTimeout(() => done("late"), SLOW));
  const first = await Promise.race([asked.catch(() => null), late]); ended();
  if (first === "late") { if (same || !(await reach())) { const own = await device(address, init); ended(); if (own) { if (!same) { cut.abort(); bad(); } else asked.catch(() => {}); return own; } } return asked; }
  if (first && !(same && first.status >= 500)) return first;
  const own = await device(address, init); ended(); return own ?? asked;
}
