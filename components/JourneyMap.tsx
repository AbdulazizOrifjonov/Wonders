"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ModelName } from "@/lib/models";
import { STEP } from "@/lib/practice";
import type { Ui } from "@/lib/ui";
import { useProgress } from "@/lib/useProgress";
import { Art } from "./Art";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { Ring } from "./Ring";
import { Setup } from "./Setup";
import { Sheet } from "./Sheet";

export type Stop = { level: string; place: string; words: string[] };
const ROW = 7, SWAY = [-1.5, 3.5, 5, 1, -4]; // rem: height of a row and how far each step leans from the middle

export function JourneyMap({ stops, t }: { stops: Stop[]; t: Ui }) {
  const { cards } = useProgress();
  const [help, setHelp] = useState(false), [at, setAt] = useState<{ level: string; step: number; words: number } | null>(null), [open, setOpen] = useState(false);
  const pick = (level: string, step: number, words: number) => { setAt({ level, step, words }); setOpen(true); };
  const known = useMemo(() => new Set(cards.filter((c) => c.box > 0).map((c) => c.id)), [cards]);
  const levels = stops.map((s) => ({ ...s, steps: Array.from({ length: Math.ceil(s.words.length / STEP) }, (_, i) => { const words = s.words.slice(i * STEP, (i + 1) * STEP); return { n: i + 1, share: words.filter((w) => known.has(w)).length / words.length, level: s.level, words: words.length }; }) }));
  const current = levels.flatMap((l) => l.steps).find((s) => s.share < 1);
  const tips: [ModelName, string, string][] = [["target", t.how1, t.how1Text], ["cards", t.how2, t.how2Text], ["calendar", t.how3, t.how3Text], ["trophy", t.how4, t.how4Text]];
  return (
    <>
      <div className="mb-8 flex flex-wrap justify-center gap-3">{current && <button type="button" onClick={() => pick(current.level, current.n, current.words)} className="btn"><Icon name="play" className="size-5" />{known.size ? t.goOn : t.go}</button>}<button type="button" onClick={() => setHelp(true)} className="btn btn-soft"><Icon name="question" className="size-5" />{t.how}</button></div>
      <Sheet open={help} onClose={() => setHelp(false)} title={t.how} close={t.close}><ul className="grid grid-cols-2 gap-3">{tips.map(([art, title, text]) => <li key={art} className="rounded-3xl bg-tint p-4"><Art name={art} className="size-18" /><b className="mt-2 block font-semibold">{title}</b><span className="text-sm text-soft">{text}</span></li>)}</ul></Sheet>
      <Sheet open={open} onClose={() => setOpen(false)} title={at ? t.lessonN.replace("{n}", String(at.step)) : t.how} close={t.close}>{at && <><Setup key={`${at.level}${at.step}`} {...at} t={t} /><Link href={`/practice?level=${at.level}&step=${at.step}`} className="mx-auto mt-3 flex min-h-11 w-fit items-center gap-2 font-semibold text-blue"><Icon name="cards-three" className="size-5" />{t.cards}</Link></>}</Sheet>
      {levels.map((l, at) => {
        const lean = SWAY.map((x) => (at % 2 ? -x : x)), done = l.words.filter((w) => known.has(w)).length;
        const point = (i: number) => [10 + lean[i], ROW * (i + 0.5)], path = l.steps.map((_, i) => { const [x, y] = point(i); if (!i) return `M${x} ${y}`; const [px, py] = point(i - 1); return `C${px} ${py + ROW / 2} ${x} ${y - ROW / 2} ${x} ${y}`; }).join("");
        return (
          <section key={l.level} className={`mx-auto max-w-2xl overflow-x-clip ${at ? "later" : ""}`} style={{ containIntrinsicSize: `auto ${l.steps.length * ROW + 12}rem` }}>
            <header className="rise relative flex items-center gap-4 overflow-hidden rounded-3xl bg-linear-to-r from-navy to-fill p-5 text-white sm:px-8" style={{ "--i": at * 2 } as React.CSSProperties}>
              <span className="min-w-0 flex-1"><b className="block text-2xl font-bold sm:text-3xl">{l.level}</b><span className="text-lg">{l.place}</span>
                <span className="mt-3 flex items-center gap-3 text-sm"><span className="h-2 max-w-52 flex-1 overflow-hidden rounded-full bg-white/20"><span className="grow-x block h-full rounded-full bg-white" style={{ width: `${(done / l.words.length) * 100}%` }} /></span><span><Count to={done} />/{l.words.length}</span></span></span>
              <Art name={l.level as ModelName} className="float -my-3 size-32 sm:size-40" /></header>
            <ol className="relative left-1/2 my-5 -ml-40 w-80" style={{ height: `${l.steps.length * ROW}rem` }}>
              <svg viewBox={`0 0 20 ${l.steps.length * ROW}`} className="absolute inset-0 size-full stroke-sky" fill="none" aria-hidden><path d={path} strokeWidth=".28" strokeLinecap="round" strokeDasharray=".01 .85" /></svg>
              {l.steps.map((s, i) => { const now = s === current; return (
                <li key={s.n} className="rise absolute grid size-24 place-items-center" style={{ left: `${point(i)[0] - 3}rem`, top: `${point(i)[1] - 3}rem`, "--i": Math.min(at * 2 + i + 1, 14) } as React.CSSProperties}>
                  <button type="button" onClick={() => pick(l.level, s.n, s.words)} aria-label={`${l.level}, ${s.n}-${t.step}: ${Math.round(s.share * 100)}%`} className={`relative isolate grid size-22 place-items-center rounded-full bg-card transition-transform duration-300 ease-out hover:scale-110 active:scale-95 ${now ? "halo" : ""}`}>
                    <Ring share={s.share} className="size-22"><span className={`grid size-16 place-items-center rounded-full border-b-4 text-2xl font-bold ${s.share === 1 || now ? "border-deep bg-fill text-white" : "border-line bg-tint text-blue"}`}>{s.share === 1 ? <Icon name="check" className="size-8" /> : now ? <Icon name="play" className="size-7" /> : s.n}</span></Ring></button></li>); })}
            </ol>
          </section>);
      })}
    </>
  );
}
