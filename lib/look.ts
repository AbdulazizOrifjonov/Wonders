"use client";
import { useSyncExternalStore } from "react";
import { gone } from "./net";

/** How the site looks for this visitor. It is kept in cookies and read by the browser itself: a page that asked the server for them could not
    lie ready near the visitor, and every press of the menu would wait for a computer in another country. */
export type Look = { dark: boolean; size: number; snow: boolean };
const PLAIN: Look = { dark: false, size: 100, snow: true }, all = new Set<() => void>();
let now: Look | undefined;

/** Made by the script in app/[lang]/layout.tsx, which runs before the first paint: a dark page never flashes white. */
declare global { interface Window { look?: () => Look } }

export const keep = (name: string, value: string | number) => { document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`; };
/** Another language: the pages kept on the phone (public/sw.js) are in the old one, so they go first. Without internet there would be nothing in their place. */
export async function speakIn(lang: string) { if (gone()) return; keep("lang", lang); try { localStorage.setItem("wonders.lang", lang); sessionStorage.removeItem("tongue"); } catch { /* the cookie is enough */ } try { for (const box of await caches.keys()) if (box.startsWith("wonders")) await caches.delete(box); } catch { /* nothing is kept without https */ } location.reload(); }
export function saveLook(name: "theme" | "size" | "snow", value: string | number) { keep(name, value); now = window.look?.() ?? PLAIN; for (const tell of all) tell(); }
export const useLook = (): Look => useSyncExternalStore((tell) => { all.add(tell); return () => { all.delete(tell); }; }, () => (now ??= window.look?.() ?? PLAIN), () => PLAIN);
/** A page the server answers with "nothing found" is built by the browser, and a script inside it does not run: such a page is dressed here, with the same words (lib/dress.ts). */
export function dress(code: string) { if (window.look) return; const script = document.createElement("script"); script.textContent = code; document.head.append(script); script.remove(); now = (window as Window).look?.() ?? PLAIN; for (const tell of all) tell(); }
