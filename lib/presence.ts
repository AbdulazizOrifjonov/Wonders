"use client";
import { inApp, installed, isApple } from "./phone.ts";

// A sign once a minute that this device has Wonders open, so that the owner sees how many people use it (lib/live.ts). The device calls itself by a random number; who it is stays unknown.
export type Sign = { device: string; /** the first one on this day */ first: boolean; /** the first one ever */ fresh?: true; /** how Wonders is open here: said once a day, and when it has changed */ how?: string };
const KEY = "wonders.device", EVERY = 60_000; let id = "", day = "", told = "", last = 0, fresh = false, named = false;
const now = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10); // the same day as in lib/live.ts
const how = (): string | undefined => { try { const a = navigator.userAgent, page = document.documentElement.lang; return `${inApp() ? "app" : installed() ? "home" : "tab"}.${isApple() ? "apple" : /Android/.test(a) ? "android" : /Windows/.test(a) ? "windows" : "other"}.${page}${named ? ".me" : ""}`; } catch { return undefined; } };
/** Somebody on this device has a username: that alone is said, not which one. */
export const known = (yes: boolean) => { named = yes; };
/** The sign, when it is time for one. Whoever has a username asks about calls anyway, and it travels with that question. */
export function due(): Sign | undefined {
  if (document.hidden || !navigator.onLine || Date.now() - last < EVERY - 5_000) return; last = Date.now();
  if (!id) { try { [id = "", day = "", told = ""] = (localStorage.getItem(KEY) ?? "").split(" "); } catch { /* private mode: a new one each time */ } if (!/^[0-9a-f]{16}$/.test(id)) { fresh = true; id = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join(""); } }
  const open = how(), first = day !== now(); return { device: id, first, ...(fresh && { fresh }), ...(open && (first || open !== told) && { how: open }) };
}
/** It has arrived. */
export function signed(sign: Sign) { if (!sign.first && !sign.how) return; fresh = false; day = now(); told = sign.how ?? told; try { localStorage.setItem(KEY, `${id} ${day} ${told}`.trim()); } catch { /* private mode */ } }
async function send() { const sign = due(); if (sign && (await fetch("/api/live", { method: "POST", body: JSON.stringify(sign), signal: AbortSignal.timeout(8_000) }).then((r) => r.ok, () => false))) signed(sign); }
export function present(): () => void { const soon = setTimeout(send, 3_500), timer = setInterval(send, EVERY), seen = () => void send(); document.addEventListener("visibilitychange", seen); return () => { clearTimeout(soon); clearInterval(timer); document.removeEventListener("visibilitychange", seen); }; }
