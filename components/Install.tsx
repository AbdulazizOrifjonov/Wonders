"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { installed, isApple, NEWEST, oldApp } from "@/lib/phone";
import { renewsAlone } from "@/lib/renew";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";
import { Renew } from "./Renew";

/** The browser's own offer to install, kept by the script in app/layout.tsx until somebody presses the button. */
type Ask = Event & { prompt(): Promise<unknown> };
declare global { interface Window { installAsk?: Ask | null } }
/** "ask": the browser can install at once; "steps": the page /install shows how; "new": this is an app that has a newer version; "none": this is the app already. */
export type Way = "ask" | "steps" | "new" | "none";

const SEEN = `no ${NEWEST}`, AGAIN = 20 * 3_600_000, kept = () => { try { return localStorage.getItem("install"); } catch { return null; } };
export const way = (): Way => oldApp() ? "new" : installed() ? "none" : window.installAsk ? "ask" : "steps";
/** Put away it comes back the next day: in a browser the words and the name are easily lost, so whoever stays should have the app. */
const rests = (k: string | null) => Date.now() - Number(/^no@(\d+)$/.exec(k ?? "")?.[1]) < AGAIN;
const cardWay = (): Way => { const w = way(), k = kept(); if (w === "new") return k === SEEN || renewsAlone() ? "none" : w; return rests(k) || (w === "steps" && k === "done") ? "none" : w; };
/** The browser has put it on this device; it may be this very tab that looks on. */
export const added = () => kept() === "done";
export const watch = (tell: () => void) => { addEventListener("installask", tell); return () => removeEventListener("installask", tell); };
const tell = () => dispatchEvent(new Event("installask"));
export const ask = () => { const a = window.installAsk; window.installAsk = null; a?.prompt().catch(() => {}).finally(tell); };

/** On the front page and in the profile, in a browser: the app as a file, or its icon on the home screen at one press. */
export function Install({ t, className = "mb-4" }: { t: Ui; className?: string }) {
  const now = useSyncExternalStore(watch, cardWay, () => "none" as Way); if (now === "none") return null;
  const close = <button type="button" aria-label={t.close} onClick={() => { try { localStorage.setItem("install", now === "new" ? SEEN : `no@${Date.now()}`); } catch {} tell(); }} className="-mr-1.5 grid size-11 shrink-0 place-items-center self-start rounded-full text-soft hover:text-ink sm:order-last sm:self-center"><Icon name="x" className="size-4" /></button>;
  if (now === "new") return <section className={`tile rise p-4 ${className}`}><div className="mb-3 flex items-center gap-3"><img src="/app/icon-192.png?v=3" alt="" width={56} height={56} className="size-12 shrink-0 rounded-2xl" /><h2 className="min-w-0 flex-1 text-lg leading-tight font-semibold">{t.appNew}</h2>{close}</div><Renew t={t} /></section>;
  const file = /Android/.test(navigator.userAgent), big = "btn grow px-3 whitespace-nowrap max-[23rem]:gap-1.5 max-[23rem]:px-2 max-[23rem]:text-sm sm:px-5"; // a file only for Android: on a computer the browser does it alone, and Chrome blocks programs without a paid signature
  return (
    <section aria-label={t.installApp} className={`tile rise grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3.5 p-4 sm:flex sm:gap-4 ${className}`}>
      <div className="flex min-w-0 flex-1 items-center gap-3.5"><img src="/app/icon-192.png?v=3" alt="" width={56} height={56} className="size-13 shrink-0 rounded-2xl sm:size-14" /><div className="min-w-0"><h2 className="text-lg leading-tight font-semibold">{t.installApp}</h2><p className="mt-1 text-sm text-soft text-pretty">{t.installText}</p></div></div>
      {close}
      <div className="col-span-2 flex flex-wrap gap-2.5 sm:shrink-0 sm:flex-nowrap">
        {now === "ask" && !file ? <button type="button" onClick={ask} className={big}><Icon name="download-simple" className="size-5" />{t.installNow}</button>
          : <Link href="/install" className={big}><Icon name={isApple() ? "plus" : "download-simple"} className="size-5" />{isApple() ? t.installShort : file ? t.installFile : t.installNow}</Link>}
        {now === "ask" && file && <button type="button" onClick={ask} className={`${big} btn-soft`}><Icon name="plus" className="size-5" />{t.installShort}</button>}
      </div>
    </section>
  );
}
