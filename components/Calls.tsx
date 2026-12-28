"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useGo } from "@/lib/going";
import { due, known, present, signed } from "@/lib/presence";
import { listen, QUICK } from "@/lib/ring";
import type { Call } from "@/lib/players";
import type { Ui } from "@/lib/ui";
import { playing } from "@/lib/useDuel";
import { battle, follow, photoOf, useMe } from "@/lib/useMe";
import { usePlace } from "@/lib/usePlace";
import { chime } from "@/lib/voice";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { nameOf } from "./PersonCard";

type Words = Pick<Ui, "battle" | "callsYou" | "joinGo" | "refuse" | "wordsCount" | "mixed" | "goBack" | "goBackGo">;
/** How often each call has rung, and the calls that were answered: the server may still name them for a second or two. */
const rung = new Map<string, number>(), done = new Set<string>();
const USED = ["pointerdown", "keydown", "visibilitychange", "online", "pageshow"] as const;
/** Somebody calls to a battle: the call comes down from above on every page while the app is open. Nobody without a username is asked about. */
export function Calls({ t }: { t: Words }) {
  const me = useMe(), path = usePlace(), router = useGo(), [calls, setCalls] = useState<Call[]>([]), fight = path === "/battle";
  useEffect(() => known(!!me.user), [me.user]);
  useEffect(() => {
    if (!me.user) return setCalls([]);
    let gone = false;
    const ear = listen(async () => {
      if (playing.on) return void setCalls([]);
      const sign = due(), got = await battle<{ calls: Call[] }>("here", { sign }); if (sign && typeof got !== "string") signed(sign); if (gone) return; follow(); if (typeof got === "string") return got !== "net";
      const open = got.calls.filter((c) => !done.has(c.id)); setCalls(open);
      if (open.some((c) => (rung.get(c.id) ?? 0) < 2)) { open.forEach((c) => rung.set(c.id, (rung.get(c.id) ?? 0) + 1)); chime(true); navigator.vibrate?.([120, 80, 120, 80, 200]); }
    }, () => document.hidden, fight ? 3_000 : QUICK);
    ear.later(900); USED.forEach((e) => addEventListener(e, ear.touch, true));
    return () => { gone = true; ear.stop(); USED.forEach((e) => removeEventListener(e, ear.touch, true)); };
  }, [me.user, fight]);
  useEffect(present, []);
  const call = calls[0], drop = () => { done.add(call.id); setCalls((all) => all.filter((c) => c.id !== call.id)); }, place = "fixed inset-x-3 top-[calc(.75rem+var(--up))] z-50 mx-auto max-w-md";
  if (call) return (
    <div key={call.id} role="alertdialog" aria-label={`${nameOf(call.from)} ${t.callsYou}`} className={`${place} call-in overflow-hidden rounded-[1.75rem] bg-linear-to-br from-[#2f7bf5] via-[#1450c4] to-[#0a2f86] text-white shadow-[0_28px_70px_-18px_#061a4d] ring-1 ring-white/30`}>
      <div className="flex items-center gap-2 px-5 pt-3 text-sm font-semibold text-white/90"><Art name="battle" className="-my-1 size-8" />{t.battle}<span className="ml-auto font-medium tabular-nums">{call.count} {t.wordsCount} · {call.level === "mix" ? t.mixed : call.level}</span></div>
      <div className="flex items-center gap-4 px-5 pt-3"><span className="halo relative isolate shrink-0 rounded-full"><Avatar photo={photoOf(call.from)} look={call.from.card.look} className="size-17" /></span>
        <p className="min-w-0 flex-1 leading-snug"><b className="block truncate text-xl font-bold">{nameOf(call.from)}</b>{call.from.card.name && <span className="block truncate text-white/80">@{call.from.user}</span>}<span className="mt-0.5 block text-[.95rem] text-balance">{t.callsYou}</span></p></div>
      <div className="grid grid-cols-2 gap-3 p-4 pt-4">
        <button type="button" className="btn border-sky bg-white px-3 text-deep hover:bg-tint" onClick={() => { drop(); router.push(`/battle?id=${call.id}&join=1`); }}><Icon name="check" className="size-5" />{t.joinGo}</button>
        <button type="button" className="btn border-white/20 bg-white/15 px-3 hover:bg-white/25" onClick={() => { drop(); void battle("no", { id: call.id }); }}><Icon name="x" className="size-5" />{t.refuse}</button></div>
    </div>
  );
  if (me.duel && !fight) return <Link href={`/battle?id=${me.duel}`} className={`${place} rise flex items-center gap-3 rounded-3xl border border-line bg-card p-4 font-semibold text-ink shadow-[0_24px_60px_-20px_#061a4dcc]`}><Icon name="sparkle" className="size-6 text-blue" /><span className="flex-1">{t.goBack}</span><span className="btn min-h-10 px-4">{t.goBackGo}</span></Link>;
  return null;
}
