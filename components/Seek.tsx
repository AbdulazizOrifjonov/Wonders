"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { someone } from "@/lib/cast";
import type { View } from "@/lib/duel";
import type { Ui } from "@/lib/ui";
import { meet } from "@/lib/useDuel";
import { battle, useMe } from "@/lib/useMe";
import { useProgress } from "@/lib/useProgress";
import { chime } from "@/lib/voice";
import { fill } from "./Arena";
import { Avatar } from "./Avatar";
import { BotArt } from "./BotArt";
import { Shell } from "./Duel";
import { Icon } from "./Icon";
import { UserName, why } from "./UserName";

/** How often the server is asked. PATIENCE: if nobody has come after so long, one of the ten AI players (lib/cast.ts) steps in; without a connection sooner. */
const ASK = 1_500, PATIENCE = [8_000, 14_000], ALONE = 3_000;
/** Looks for anybody who wants to play at this moment: a person first, and if there is none, an AI player, who is marked as one wherever it is seen. */
export function Seek({ count, level, t }: { count: number; level: string; t: Ui }) {
  const me = useMe(), p = useProgress(), router = useRouter(), [error, setError] = useState<string | null>(null), [seconds, setSeconds] = useState(0), [run, again] = useState(0), id = useRef<string | null>(null);
  const bot = `/battle?go=bot&n=${count}&l=${level}`, met = useRef<string[]>([]); met.current = p.fights.map((f) => f.user);
  useEffect(() => {
    if (!me.user) return; const began = Date.now(), most = PATIENCE[0] + Math.random() * (PATIENCE[1] - PATIENCE[0]); let gone = false, timer: ReturnType<typeof setTimeout>, memo: unknown, lost = 0; setError(null); setSeconds(0);
    const clock = setInterval(() => { if (!document.hidden) setSeconds((n) => n + 1); }, 1_000);
    const ask = async () => {
      if (!document.hidden) {
        const got = await battle<View>("seek", { id: id.current, memo, count, level });
        if (gone) { if (typeof got !== "string") void battle("leave", { id: got.id }); return; }
        if (typeof got === "string") { if (got === "net" || got === "store") lost++; else { clearInterval(clock); return setError(got); } }
        else { lost = 0; memo = got.memo; if (got.sides[1]) { id.current = null; meet(got); chime(true); navigator.vibrate?.([60, 40, 60]); return router.replace(`/battle?id=${got.id}`); } id.current = got.id; }
        if (Date.now() - began > (lost > 1 ? ALONE : most)) { chime(true); navigator.vibrate?.([60, 40, 60]); return router.replace(`${bot}&who=${someone(met.current)}`); } // the place in the row is given up below
      }
      timer = setTimeout(() => void ask(), ASK);
    };
    void ask();
    return () => { gone = true; clearTimeout(timer); clearInterval(clock); if (id.current) void battle("leave", { id: id.current }); id.current = null; };
  }, [me.user, count, level, run, router, bot]);
  return (
    <Shell>
      <div className="my-auto text-center">
        {!me.user ? <div className="rounded-3xl bg-card p-5 text-left text-ink sm:p-7"><h1 className="text-xl font-semibold text-balance">{t.seekName}</h1><p className="mt-1 mb-4 text-soft">{t.userWhy}</p><UserName t={t} /></div> : <>
          <div className="relative mx-auto grid size-64 place-items-center sm:size-80">{[0, 1, 2].map((i) => <span key={i} aria-hidden className="sonar absolute inset-0 rounded-full border-2 border-sky/70" style={{ "--i": i } as React.CSSProperties} />)}<span aria-hidden className="absolute inset-[18%] rounded-full bg-white/10" /><Avatar photo={me.photo} look={p.look} frame={p.arena.frame} className="relative size-28 sm:size-34" /></div>
          <h1 role="status" className="mt-4 text-2xl font-bold text-balance">{error ? why(error, t) : t.seeking}</h1>
          {!error && <><p className="mt-2 text-white/85 text-balance">{t.seekText}</p><p className="mt-3 text-lg font-semibold tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p></>}
          <p className="mt-1 text-sm text-white/75">{count} {t.wordsCount} · {level === "mix" ? t.mixed : level}</p>
          {error && <button type="button" onClick={() => again(run + 1)} className="btn mt-5 border-sky bg-white text-deep hover:bg-tint"><Icon name="arrows-clockwise" className="size-5" />{t.again}</button>}</>}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3"><Link href={bot} replace className={`btn min-h-14 ${!me.user || error ? "border-sky bg-white text-deep hover:bg-tint" : "border-white/25 bg-white/15 hover:bg-white/25"}`}><BotArt className="-my-2 size-11" />{t.seekBot}</Link><Link href="/battle" className="flex min-h-12 items-center rounded-2xl px-6 font-semibold text-white/85 hover:bg-white/10">{t.callBack}</Link></div>
      </div>
    </Shell>
  );
}
