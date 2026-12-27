"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useGo } from "@/lib/going";
import { dated } from "@/lib/day";
import { active, cost, ends, money, OPEN, PLANS, type PlanId } from "@/lib/plans";
import type { Ui } from "@/lib/ui";
import { useBot } from "@/lib/useBot";
import { useNow } from "@/lib/useNow";
import { update, useProgress } from "@/lib/useProgress";
import { Art, type Picture } from "./Art";
import { Crown } from "./Crown";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

/** Sparkles of the sky: left %, top %, size, layer. Near ones are bigger and follow the pointer further. */
const SKY = [[5, 47, 40, 1], [13, 21, 46, 1], [25, 17, 16, 0], [13, 43, 15, 0], [34, 19, 28, 0], [26, 57, 28, 1], [6, 71, 17, 0], [15, 70, 16, 0], [31, 79, 15, 0], [18, 94, 16, 0], [58, 6, 44, 1], [66, 19, 15, 0], [68, 37, 15, 0], [88, 9, 16, 0], [83, 21, 18, 0], [92, 41, 60, 1], [77, 62, 32, 1], [68, 61, 15, 0], [97, 62, 9, 0], [88, 80, 28, 1], [74, 84, 26, 1], [9, 3, 18, 0], [44, 93, 20, 0], [57, 96, 12, 0], [40, 40, 11, 0], [61, 50, 11, 0]];
export const day = dated;
type Gain = "offline" | "noAds" | "words" | "groups" | "topics" | "ai" | "scan" | "system" | "play" | "tutor";

export function Premium({ t, back, close }: { t: Ui; back: string; close: string }) {
  const { premium } = useProgress(), router = useGo(), now = useNow(), on = active(premium, now) ? premium : null;
  const [picked, setPicked] = useState<PlanId | null>(null), [open, setOpen] = useState(false), [done, setDone] = useState(false);
  const layers = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const names = { month: t.planMonth, half: t.planHalf, year: t.planYear }, plan = picked ?? on?.plan ?? "year", at = PLANS.findIndex((p) => p.id === plan), chosen = PLANS[at], until = ends(now, chosen.months);
  const bot = useBot();
  const gains: [Picture, Gain, string | null][] = [[bot, "tutor", "/tutor"], ["battle", "play", "/battle"], ["book", "words", "/search"], ["talk", "ai", "/translate"], ["camera", "scan", "/library/scan"], ["cards", "topics", "/topics"], ["folder", "groups", "/library"], ["rocket", "offline", "/settings"], ["star", "noAds", null], ["gear", "system", "/settings"]], [seen, setSeen] = useState<Gain | null>(null), [more, setMore] = useState(false), shown = gains.find((g) => g[1] === seen);
  const row = "flex items-baseline justify-between gap-4 py-3";
  return (
    <div className="cover absolute inset-x-0 top-0 z-40 min-h-dvh overflow-x-clip text-white"
      onPointerMove={(e) => { const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5; layers.forEach((l, i) => { if (l.current) l.current.style.transform = `translate3d(${x * (i ? -46 : -16)}px, ${y * (i ? -34 : -12)}px, 0)`; }); }}>
      <div aria-hidden className="pointer-events-none fixed inset-0">{layers.map((ref, layer) => (
        <div key={layer} ref={ref} className="absolute inset-0 transition-transform duration-700 ease-out">{SKY.map(([x, y, size, l], i) => l === layer && (
          <span key={i} className="drift absolute" style={{ left: `${x}%`, top: `${y}%`, "--i": i } as React.CSSProperties}><svg viewBox="0 0 20 20" className={`twinkle ${layer ? "fill-[#a9ccff]/75" : "fill-[#a9ccff]/45"}`} style={{ width: size, "--i": i } as React.CSSProperties}><path d="M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10" /></svg></span>))}</div>))}</div>

      <button type="button" aria-label={back} onClick={() => (history.length > 1 ? router.back() : router.push("/profile"))} className="round fixed top-[calc(1rem+var(--up))] right-5 z-10 bg-[#2560cf] text-white shadow-[0_6px_18px_-6px_#020b2b99] hover:bg-[#3f7ae8]"><Icon name="x" className="size-5" /></button>

      <div className="relative mx-auto w-full max-w-2xl px-4 pt-[calc(.5rem+var(--up))] sm:px-6">
        <Crown label={t.spinIt} className="mx-auto block h-52 w-72 sm:h-64 sm:w-88" />
        <h1 className="rise text-center text-2xl font-bold sm:text-4xl">{t.premiumTitle}</h1>
        <p className="rise mt-2 text-center text-white/80" style={{ "--i": 1 } as React.CSSProperties}>{OPEN || on ? <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-semibold text-white"><Icon name="check" className="size-4" />{OPEN || !on ? t.premiumAlready : `${t.premiumIsOn}, ${t.until.replace("{date}", day(on.until))}`}</span> : t.premiumLead}</p>
        {OPEN && <p className="rise mt-3 text-center text-balance text-white/80" style={{ "--i": 1 } as React.CSSProperties}>{t.premiumAll}</p>}

        <div className="@container"><fieldset className="rise relative mt-7 min-w-0 overflow-hidden rounded-3xl border border-white/20 bg-[#0c379a]/90" style={{ "--i": 2 } as React.CSSProperties}><legend className="sr-only">{t.choosePlan}</legend>
          <span aria-hidden className="absolute inset-x-0 top-0 h-28 p-1.5 transition-transform duration-500 ease-out" style={{ transform: `translateY(${at * 100}%)` }}><span className="block size-full rounded-[1.1rem] border border-sky/70 bg-[#2a6df0]/70" /></span>
          {PLANS.map((p) => { const { total, usual, off } = cost(p.id), mine = p.id === plan; return (
            <label key={p.id} className="relative flex h-28 cursor-pointer items-center gap-3 px-4 sm:gap-4 sm:px-6 @max-[17rem]:gap-2 @max-[17rem]:px-3">
              <input type="radio" name="plan" value={p.id} checked={mine} onChange={() => setPicked(p.id)} className="peer sr-only" />
              <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky ${mine ? "border-sky bg-sky text-navy" : "border-white/55"}`}>{mine && <Icon name="check" className="pop size-4" />}</span>
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg leading-tight font-semibold sm:text-2xl">{names[p.id]}{off > 0 && <span className="rounded-lg bg-sky px-2 py-0.5 text-sm font-bold text-navy @max-[17rem]:hidden">-{off}%</span>}</span><span className="mt-1 block text-white/75 @max-[17rem]:text-sm">{p.months} {t.months}</span></span>
              <span className="text-right">{off > 0 && <s className="block text-sm text-white/65">{money(usual)} {t.sum}</s>}<b className="block font-semibold whitespace-nowrap sm:text-2xl @max-[17rem]:text-sm">{money(p.price)} {p.months > 1 ? t.perMonth : t.sum}</b>{off > 0 && <span className="block text-sm text-white/75">{money(total)} {t.sum}</span>}</span>
            </label>); })}</fieldset></div>

        <h2 className="mt-8 mb-3 px-1 text-sm font-semibold tracking-wide text-white/75 uppercase">{t.included}</h2>
        <p className="-mt-2 mb-3 px-1 text-sm text-white/75">{t.incTap}</p>
        <ul className="later rounded-3xl border border-white/20 bg-[#0c379a]/90 px-5 sm:px-6">{gains.map(([art, id]) => (
          <li key={id} className="border-white/15 not-last:border-b"><button type="button" onClick={() => { setSeen(id); setMore(true); }} className="flex min-h-18 w-full items-center gap-4 text-left text-lg transition-transform active:scale-[.98]"><Art name={art} className="size-13 shrink-0" late /><span className="min-w-0 flex-1">{t[`gain_${id}`]}</span><Icon name="caret-right" className="size-5 text-white/60" /></button></li>))}</ul>

        <div className="sticky bottom-0 -mx-1 mt-2 bg-linear-to-t from-[#061a4d] from-72% to-transparent px-1 pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => { setDone(OPEN); setOpen(true); }} className="btn shine relative min-h-16 w-full overflow-hidden border-[#0b3a9c] bg-[#3f8bff] text-xl shadow-[0_18px_40px_-12px_#020b2bcc] hover:bg-[#5598ff]">{t.choose}</button>
          {on && !OPEN && <button type="button" onClick={() => update((p) => ({ ...p, premium: null }))} className="mx-auto mt-3 block text-white/80 underline-offset-4 hover:underline">{t.turnOff}</button>}
        </div>
      </div>

      <Sheet open={more} onClose={() => setMore(false)} title={seen ? t[`gain_${seen}`] : t.included} close={close}>{shown && <div className="text-center"><Art name={shown[0]} className="pop mx-auto size-44" /><p className="mt-4 text-lg text-balance">{t[`gain_${shown[1]}Text`]}</p>{OPEN && <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-tint px-4 py-1.5 font-semibold text-blue"><Icon name="check" className="size-4" />{t.premiumAlready}</p>}{shown[2] && <Link href={shown[2]} className="btn mt-5 min-h-13 w-full text-lg">{t.tryIt}<Icon name="arrow-right" className="size-5" /></Link>}</div>}</Sheet>
      <Sheet open={open} onClose={() => setOpen(false)} title={done ? t.premiumTitle : t.checkout} close={close}>
        {done ? <div className="relative overflow-hidden pb-2 text-center" role="status">
          <span className="relative mx-auto block size-52">{Array.from({ length: 14 }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className="burst size-6 fill-fill dark:fill-sky" style={{ "--a": `${(i * 360) / 14}deg` } as React.CSSProperties}><path d="M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10" /></svg>)}<Art name="crown" className="pop relative size-52" /></span>
          <p className="text-2xl font-bold">{OPEN ? t.premiumAlready : t.premiumOn}</p><p className="mt-2 text-balance text-soft">{OPEN ? t.premiumAll : `${names[plan]}, ${on ? t.until.replace("{date}", day(on.until)) : ""}`}</p>
          <Link href="/practice" className="btn mt-6 w-full">{t.startLearning}<Icon name="arrow-right" className="size-5" /></Link>
        </div> : <>
          <dl className="divide-y divide-line rounded-2xl border border-line px-5"><div className={row}><dt className="text-soft">{t.premiumTitle}</dt><dd className="font-semibold">{names[plan]}</dd></div><div className={row}><dt className="text-soft">{t.period}</dt><dd className="font-semibold">{chosen.months} {t.months}</dd></div><div className={row}><dt className="text-soft">{t.validUntil}</dt><dd className="font-semibold">{day(until)}</dd></div>
            <div className={row}><dt className="text-soft">{t.total}</dt><dd className="font-semibold">{money(cost(plan).total)} {t.sum}</dd></div><div className={row}><dt className="font-semibold">{t.payNow}</dt><dd className="text-xl font-bold text-blue">0 {t.sum}</dd></div></dl>
          <p className="mt-4 flex gap-3 rounded-2xl bg-tint p-4"><Icon name="info" className="mt-0.5 size-5 shrink-0 text-blue" />{t.noPay}</p>
          <button type="button" onClick={() => { update((p) => ({ ...p, premium: { plan, until } })); setDone(true); }} className="btn mt-5 min-h-14 w-full text-lg">{t.turnOn}</button>
        </>}
      </Sheet>
    </div>
  );
}
