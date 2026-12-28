"use client";
import { useState, useSyncExternalStore } from "react";
import type { Device } from "@/content/install";
import { isApple } from "@/lib/phone";
import { send } from "@/lib/share";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";
import { added, ask, way, watch, type Way } from "./Install";
import { Renew } from "./Renew";

/** One device in the visitor's language. */
export type Kind = { id: Device; name: string; file?: string; size?: string; steps: { icon: string; text: string }[]; note: string };
const mine = (): Device => (isApple() ? "apple" : /Android/.test(navigator.userAgent) ? "android" : /Windows/.test(navigator.userAgent) ? "windows" : "mac");

/** The visitor's own device comes first; the others are one press away. */
export function GetApp({ kinds, t }: { kinds: Kind[]; t: Ui }) {
  const own = useSyncExternalStore(watch, mine, () => "android" as Device), now = useSyncExternalStore(watch, way, () => "steps" as Way), done = useSyncExternalStore(watch, added, () => false), [picked, pick] = useState<Device | null>(null), [copied, setCopied] = useState(false);
  const at = picked ?? own, kind = kinds.find((k) => k.id === at)!, index = kinds.indexOf(kind), here = at === own;
  return (
    <div className="mx-auto max-w-2xl">
      <div role="group" aria-label={t.installDevice} className="relative grid grid-cols-4 rounded-2xl bg-tint p-1 font-semibold">
        <span aria-hidden className="absolute inset-y-1 left-1 w-[calc((100%-.5rem)/4)] rounded-xl bg-fill transition-transform duration-300 ease-out" style={{ transform: `translateX(${index * 100}%)` }} />
        {kinds.map((k) => <button key={k.id} type="button" aria-pressed={at === k.id} onClick={() => pick(k.id)} className={`relative min-h-12 rounded-xl px-1 text-sm transition-colors duration-300 sm:text-base ${at === k.id ? "text-white" : "text-soft hover:text-ink"}`}>{k.name}</button>)}
      </div>

      <section key={at} className="tile rise mt-4 p-5 sm:p-7">
        <div className="flex items-center gap-4">
          <img src="/app/icon-192.png?v=3" alt="" width={80} height={80} className="size-16 shrink-0 rounded-2xl sm:size-20" />
          <div className="min-w-0"><h2 className="text-2xl font-bold">Wonders</h2><p className="text-soft">{[kind.name, kind.size].filter(Boolean).join(", ")}</p></div>
        </div>
        {here && now === "new" ? <div className="mt-5"><Renew t={t} /></div> : here && (now === "none" || (now === "steps" && done && !kind.file)) ? <p role="status" className="mt-5 flex items-center gap-3 rounded-2xl bg-tint p-4 font-medium"><Icon name="check" className="size-6 shrink-0 text-blue" />{now === "none" ? t.installHere : t.installDone}</p> : (
          <div className="mt-5 flex flex-wrap gap-3 empty:hidden">
            {kind.file && <a href={kind.file} download className="btn grow text-lg"><Icon name="download-simple" className="size-5" />{t.installFile}</a>}
            {here && now === "ask" && <button type="button" onClick={ask} className={`btn grow ${kind.file ? "btn-soft" : "text-lg"}`}>{kind.file ? t.installAsk : <><Icon name="download-simple" className="size-5" />{t.installNow}</>}</button>}
            {at === "apple" && <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(location.origin + "/install"); setCopied(true); } catch { prompt(t.installCopy, location.origin + "/install"); } }} className="btn grow text-lg"><Icon name={copied ? "check" : "copy"} className="size-5" />{copied ? t.copied : t.installCopy}</button>}
          </div>)}
        <ol className="mt-6 space-y-4">{kind.steps.map((s, i) => <li key={s.icon} className="flex gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint text-blue"><Icon name={s.icon} /></span><span className="self-center"><b>{i + 1}.</b> {s.text}</span></li>)}</ol>
        <p className="mt-6 rounded-2xl bg-tint p-4 text-sm">{kind.note}</p>
      </section>

      <button type="button" onClick={async () => setCopied(await send(t.installShare, location.origin + "/install"))} className="tile rise mt-4 flex w-full items-center gap-4 p-4 text-left" style={{ "--i": 1 } as React.CSSProperties}>
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint text-blue"><Icon name="paper-plane-tilt" /></span>
        <span className="flex-1"><b className="block font-semibold">{t.installFriends}</b><span className="text-sm text-soft" aria-live="polite">{copied && at !== "apple" ? t.copied : t.installFriendsText}</span></span><Icon name="caret-right" className="size-5 text-soft" />
      </button>
    </div>
  );
}
