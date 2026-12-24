"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Call } from "@/lib/players";
import type { Ui } from "@/lib/ui";
import { playing } from "@/lib/useDuel";
import { battle, follow, photoOf, useMe } from "@/lib/useMe";
import { usePlace } from "@/lib/usePlace";
import { chime } from "@/lib/voice";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { nameOf } from "./PersonCard";

type Words = Pick<Ui, "callsYou" | "joinGo" | "refuse" | "wordsCount" | "mixed" | "goBack" | "goBackGo">;
const heard = new Set<string>();
/** Somebody calls to a battle: it shows on every page while the app is open. Nobody without a username is asked about, and less often the longer a page lies open. */
export function Calls({ t }: { t: Words }) {
  const me = useMe(), path = usePlace(), router = useRouter(), [calls, setCalls] = useState<Call[]>([]), fight = path === "/battle";
  useEffect(() => {
    if (!me.user) return setCalls([]);
    let from = Date.now(), timer: ReturnType<typeof setTimeout>, gone = false;
    const ask = async () => {
      clearTimeout(timer); if (gone || document.hidden) return;
      if (!playing.on) { const got = await battle<{ calls: Call[] }>("here"); if (gone) return; if (typeof got !== "string") { setCalls(got.calls); if (got.calls.some((c) => !heard.has(c.id))) { got.calls.forEach((c) => heard.add(c.id)); chime(true); navigator.vibrate?.([80, 60, 80]); } } follow(); } else setCalls([]);
      const open = Date.now() - from; timer = setTimeout(ask, fight ? (open < 600_000 ? 3_000 : 15_000) : open < 180_000 ? 5_000 : open < 600_000 ? 12_000 : 30_000);
    };
    const seen = () => { if (!document.hidden) { from = Date.now(); void ask(); } };
    timer = setTimeout(ask, 1_200); document.addEventListener("visibilitychange", seen);
    return () => { gone = true; clearTimeout(timer); document.removeEventListener("visibilitychange", seen); };
  }, [me.user, fight]);
  const call = calls[0], drop = () => setCalls((all) => all.filter((c) => c !== call)), box = "rise fixed inset-x-3 top-[calc(.75rem+var(--up))] z-50 mx-auto max-w-md rounded-3xl border border-line bg-card p-4 text-ink shadow-[0_24px_60px_-20px_#061a4dcc]";
  if (call) return (
    <div role="alertdialog" aria-label={`${nameOf(call.from)} ${t.callsYou}`} className={box}>
      <div className="flex items-center gap-3"><Avatar photo={photoOf(call.from)} look={call.from.card.look} className="size-14" /><p className="min-w-0 flex-1 leading-snug"><b className="font-semibold">{nameOf(call.from)}</b> {t.callsYou}<span className="mt-0.5 block text-sm text-soft">{call.from.card.name && `@${call.from.user} · `}{call.count} {t.wordsCount} · {call.level === "mix" ? t.mixed : call.level}</span></p></div>
      <div className="mt-4 flex gap-3"><button type="button" className="btn flex-1" onClick={() => { drop(); router.push(`/battle?id=${call.id}&join=1`); }}>{t.joinGo}</button><button type="button" className="btn btn-soft flex-1" onClick={() => { drop(); void battle("no", { id: call.id }); }}>{t.refuse}</button></div>
    </div>
  );
  if (me.duel && !fight) return <Link href={`/battle?id=${me.duel}`} className={`${box} flex items-center gap-3 font-semibold`}><Icon name="sparkle" className="size-6 text-blue" /><span className="flex-1">{t.goBack}</span><span className="btn min-h-10 px-4">{t.goBackGo}</span></Link>;
  return null;
}
