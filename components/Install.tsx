"use client";
import { useState, useSyncExternalStore } from "react";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

/** The browser's own offer to install, kept by the script in app/layout.tsx until somebody presses the button. */
type Ask = Event & { prompt(): Promise<unknown> };
declare global { interface Window { installAsk?: Ask | null } }
/** "ask": the browser can install at once; "apple" and "menu": only by hand, so the steps are shown; "none": this is the app already. */
type Way = "ask" | "apple" | "menu" | "none";

const kept = () => { try { return localStorage.getItem("install"); } catch { return null; } };
function way(): Way {
  if ((navigator as { standalone?: boolean }).standalone || ["fullscreen", "standalone"].some((m) => matchMedia(`(display-mode: ${m})`).matches)) return "none";
  if (window.installAsk) return "ask";
  return /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "apple" : "menu";
}
/** On the front page the card shows only where it helps: not after a "no", and by hand only on a phone. */
const cardWay = (): Way => { const w = way(), k = kept(); return k === "no" || (w !== "ask" && (k === "done" || !matchMedia("(pointer: coarse)").matches)) ? "none" : w; };
const watch = (tell: () => void) => { addEventListener("installask", tell); return () => removeEventListener("installask", tell); };
const tell = () => dispatchEvent(new Event("installask"));

export function Install({ t, card = false }: { t: Ui; card?: boolean }) {
  const now = useSyncExternalStore(watch, card ? cardWay : way, () => "none" as Way), [open, setOpen] = useState(false);
  if (now === "none") return null;
  const press = () => { const ask = window.installAsk; if (!ask) return setOpen(true); window.installAsk = null; ask.prompt().catch(() => {}).finally(tell); };
  const steps: [string, string][] = now === "apple" ? [["share", t.installApple1], ["plus", t.installApple2], ["check", t.installApple3]] : [["dots", t.installMenu1], ["download-simple", t.installMenu2], ["check", t.installMenu3]];
  return (
    <section className={`tile rise flex items-center ${card ? "mb-4 gap-3 p-2.5 sm:gap-4 sm:p-4" : "gap-4 p-4 sm:p-5"}`}>
      <img src="/app/icon-192.png?v=2" alt="" width={56} height={56} className={`shrink-0 rounded-2xl ${card ? "size-12 sm:size-14" : "size-14"}`} />
      <div className="min-w-0 flex-1"><h2 className="text-lg leading-tight font-semibold">{t.installApp}</h2><p className={`mt-0.5 text-sm text-soft ${card ? "hidden sm:block" : ""}`}>{t.installText}</p></div>
      <button type="button" onClick={press} className="btn px-4">{t.installGo}</button>
      {card && <button type="button" aria-label={t.close} onClick={() => { try { localStorage.setItem("install", "no"); } catch {} tell(); }} className="-ml-2 grid size-9 shrink-0 place-items-center text-soft"><Icon name="x" className="size-4" /></button>}
      <Sheet open={open} onClose={() => setOpen(false)} title={t.installApp} close={t.close}>
        <ol className="space-y-3">{steps.map(([icon, text], i) => <li key={icon} className="flex items-center gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint text-blue"><Icon name={icon} /></span><span><b>{i + 1}.</b> {text}</span></li>)}</ol>
        <p className="mt-5 rounded-2xl bg-tint p-4 text-sm">{now === "apple" ? t.installAppleNote : t.installMenuNote}</p>
      </Sheet>
    </section>
  );
}
