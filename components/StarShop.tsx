"use client";
import { useState } from "react";
import { FRAMES, wear, type FrameId } from "@/lib/stars";
import type { Ui } from "@/lib/ui";
import { follow, useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { chime } from "@/lib/voice";
import { fill, StarPill, turn } from "./Arena";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { Sheet } from "./Sheet";

/** Where stars are spent: frames for the picture, seen by everybody in the ranking and in battles. Stars are never sold. */
export function StarShop({ t, back }: { t: Ui; back: string }) {
  const { arena: a, look } = useProgress(), me = useMe(), [ask, setAsk] = useState<FrameId | null>(null), price = (id: FrameId) => FRAMES.find(([x]) => x === id)![1];
  const put = (id: FrameId) => { update((p) => ({ ...p, arena: wear(p.arena, id) })); chime(true); follow(true); };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title={t.shopTitle} lead={t.shopLead} art="star" back="/battle" backLabel={back} />
      <section className="rise relative overflow-hidden rounded-[2rem] bg-linear-to-br from-[#2f7bf5] via-[#1450c4] to-[#0a2f86] p-6 text-center text-white"><Avatar photo={me.photo} look={look} frame={a.frame} className="mx-auto size-32" /><p className="mt-5 font-semibold">{a.frame ? t[`frame_${a.frame}`] : t.frames}</p><p className="mt-1 text-sm text-white/85">{t.framesText}</p><div className="mt-4 flex justify-center text-ink"><StarPill label={t.stars} /></div></section>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{FRAMES.map(([id, cost], i) => { const own = a.own.includes(id), on = a.frame === id, short = cost - a.stars; return (
        <li key={id} className="tile rise flex flex-col items-center p-4 pt-6 text-center" style={turn(i + 1)}><Avatar photo={me.photo} look={look} frame={id} className="size-22" /><b className="mt-4 font-semibold">{t[`frame_${id}`]}</b><span className="mt-0.5 flex items-center gap-1 text-soft"><Art name="star" className="size-5" />{fill("{n}", cost)}</span>
          <button type="button" aria-pressed={own ? on : undefined} disabled={!own && short > 0} onClick={() => (own ? put(id) : setAsk(id))} className={`btn mt-3 min-h-11 w-full px-2 ${own && !on ? "btn-soft" : ""}`}>{on ? <><Icon name="check" className="size-5" />{t.wornIt}</> : own ? t.wearIt : t.buy}</button>{!own && short > 0 && <span className="mt-2 text-xs text-soft">{fill(t.starsShort, short)}</span>}</li>); })}</ul>
      <section className="tile mt-5 p-5 sm:p-6"><h2 className="text-lg font-semibold">{t.howStars}</h2><ul className="mt-3 space-y-3">{([["battle", t.howStars1], ["trophy", t.howStars2], ["crown", t.howStars3], ["flame", t.howStars4]] as const).map(([art, text]) => <li key={art} className="flex items-center gap-3"><Art name={art} className="size-11 shrink-0" late /><span className="text-pretty">{text}</span></li>)}</ul></section>
      <Sheet open={!!ask} onClose={() => setAsk(null)} title={ask ? t[`frame_${ask}`] : t.frames} close={t.close}>{ask && <div className="text-center"><Avatar photo={me.photo} look={look} frame={ask} className="mx-auto mt-3 size-32" /><p className="mt-6 text-lg text-balance">{fill(t.buyAsk, price(ask), { name: t[`frame_${ask}`] })}</p><div className="mt-5 grid grid-cols-2 gap-3"><button type="button" className="btn btn-soft" onClick={() => setAsk(null)}>{t.cancel}</button><button type="button" className="btn" onClick={() => { put(ask); setAsk(null); }}>{t.buy}</button></div></div>}</Sheet>
    </div>
  );
}
