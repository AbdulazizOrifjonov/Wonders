"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { inApp, NEWEST, oldApp } from "@/lib/phone";
import { renewsAlone } from "@/lib/renew";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";
import { Renew } from "./Renew";

/** The browser's own offer to install, kept by the script in app/layout.tsx until somebody presses the button. */
type Ask = Event & { prompt(): Promise<unknown> };
declare global { interface Window { installAsk?: Ask | null } }
/** "ask": the browser can install at once; "steps": the page /install shows how; "new": this is an app that has a newer version; "none": this is the app already. */
export type Way = "ask" | "steps" | "new" | "none";

const SEEN = `no ${NEWEST}`, kept = () => { try { return localStorage.getItem("install"); } catch { return null; } };
/** This is one of the apps, or the site on the home screen, and not a tab of a browser. */
export const installed = () => inApp() || !!(navigator as { standalone?: boolean }).standalone || ["fullscreen", "standalone"].some((m) => matchMedia(`(display-mode: ${m})`).matches);
export const way = (): Way => oldApp() ? "new" : installed() ? "none" : window.installAsk ? "ask" : "steps";
/** On the front page the card shows only where it helps: not after a "no", and without the browser's offer only on a phone. */
const cardWay = (): Way => { const w = way(), k = kept(); if (w === "new") return k === SEEN || renewsAlone() ? "none" : w; return k === "no" || (w !== "ask" && (k === "done" || !matchMedia("(pointer: coarse)").matches)) ? "none" : w; };
export const watch = (tell: () => void) => { addEventListener("installask", tell); return () => removeEventListener("installask", tell); };
const tell = () => dispatchEvent(new Event("installask"));
export const ask = () => { const a = window.installAsk; window.installAsk = null; a?.prompt().catch(() => {}).finally(tell); };

export function Install({ t }: { t: Ui }) {
  const now = useSyncExternalStore(watch, cardWay, () => "none" as Way); if (now === "none") return null;
  const close = <button type="button" aria-label={t.close} onClick={() => { try { localStorage.setItem("install", now === "new" ? SEEN : "no"); } catch {} tell(); }} className="-ml-2 grid size-9 shrink-0 place-items-center text-soft"><Icon name="x" className="size-4" /></button>;
  if (now === "new") return <section className="tile rise mb-4 p-4"><div className="mb-3 flex items-center gap-3"><img src="/app/icon-192.png?v=3" alt="" width={56} height={56} className="size-12 shrink-0 rounded-2xl" /><h2 className="min-w-0 flex-1 text-lg leading-tight font-semibold">{t.appNew}</h2>{close}</div><Renew t={t} /></section>;
  return (
    <div className="@container"><section className="tile rise mb-4 flex items-center gap-3 p-2.5 sm:gap-4 sm:p-4">
      <img src="/app/icon-192.png?v=3" alt="" width={56} height={56} className="size-12 shrink-0 rounded-2xl sm:size-14 @max-[20.5rem]:hidden" />
      <div className="min-w-0 flex-1 @max-[20.5rem]:pl-1"><h2 className="leading-tight font-semibold sm:text-lg @max-[16rem]:text-sm">{t.installApp}</h2><p className="mt-0.5 hidden text-sm text-soft sm:block">{t.installText}</p></div>
      <Link href="/install" className="btn shrink-0 px-4">{t.installGo}</Link>
      {close}
    </section></div>
  );
}
