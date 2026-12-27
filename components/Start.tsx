"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useGo } from "@/lib/going";
import { isDay } from "@/lib/day";
import type { ModelName } from "@/lib/models";
import { dayKey } from "@/lib/day";
import { above, AIMS, begin, goalOf, inMonths, load, MUCH, STAGES, wordsOf, type Aim, type Stage } from "@/lib/plan";
import { stageArt as art, stageName as label } from "@/lib/stageName";
import type { Ui } from "@/lib/ui";
import { useNow } from "@/lib/useNow";
import { update, useProgress } from "@/lib/useProgress";
import { chime } from "@/lib/voice";
import { fill, turn } from "./Arena";
import { Art } from "./Art";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { Ring } from "./Ring";

const AIM_ART: Record<Aim, ModelName> = { ielts: "trophy", cefr: "target", general: "globe" }, MONTHS = [3, 6, 12] as const, TELL = 650;
const choice = (on: boolean, tall = false) => `tap rise flex w-full items-center rounded-3xl border-[1.5px] border-b-5 p-3 transition-colors ${tall ? "flex-col gap-1 text-center" : "gap-4 pr-4 text-left"} ${on ? "border-deep bg-fill text-white" : "border-line bg-card"}`;

/** The first questions: what the learner knows, what for, and up to where by which day. The goal for a day comes out of the answers. */
export function Start({ t, backLabel }: { t: Ui; backLabel: string }) {
  const { plan, test } = useProgress(), now = useNow(), router = useGo(), [step, setStep] = useState(1), [picked, setLevel] = useState<Stage | null>(null), [why, setWhy] = useState<Aim | null>(null), [far, setFar] = useState<Stage | null>(null), [day, setDay] = useState<string | null>(null);
  const level = picked ?? (test && (!plan || dayKey(test.at) >= plan.made) ? test.level : plan?.level) ?? null, /* what the test said, unless a plan was made after it */ aim = why ?? plan?.aim ?? null, goals = level ? above(level) : [], goal = [far, plan?.goal, goals[Math.min(1, goals.length - 1)]].find((g) => g && goals.includes(g)) ?? null;
  const least = inMonths(now, 0), until = [day, plan?.until].find((d) => d && d > least) ?? inMonths(now, 6), sum = level && goal ? load({ level, goal, until }, now) : null, ready = [level, aim, sum][step - 1];
  const next = () => { scrollTo(0, 0); if (step < 3) return setStep(step + 1); if (!level || !aim || !goal || !sum) return; update((p) => ({ ...p, plan: { level, aim, goal, until, made: least }, goal: goalOf(sum.daily) })); setStep(4); };
  const back = () => (step > 1 && step < 4 ? setStep(step - 1) : router.push("/home"));
  if (step === 4 && sum) return <Making lines={[fill(t.making1, label(level!, t)), fill(t.making2, sum.total), fill(t.making3, sum.days), fill(t.making4, sum.daily)]} title={t.making} done={() => { chime(true); setStep(5); }} />;
  if (step === 5 && sum) return (
    <div className="mx-auto max-w-xl pt-4 text-center">
      <Art name="target" className="pop mx-auto size-40" /><h1 role="status" className="rise mt-3 text-2xl font-bold text-balance sm:text-3xl">{t.planDone}</h1><p className="rise mt-2 text-soft" style={turn(1)}>{label(level!, t)} → {label(goal!, t)}</p>
      <dl className="mt-6 grid grid-cols-2 gap-3">{([["calendar", sum.daily, t.perDay2], ["flame", sum.weekly, t.perWeek2], ["book", sum.monthly, t.perMonth2], ["trophy", sum.total, t.inAll2]] as const).map(([name, n, text], i) => <div key={name} className="tile rise flex flex-col items-center p-4" style={turn(i + 2)}><Art name={name} className="size-16" /><dd className="order-1 mt-1 text-3xl font-bold"><Count to={n} /></dd><dt className="order-2 text-sm text-soft">{text}</dt></div>)}</dl>
      <div className="mt-6 space-y-3"><button type="button" onClick={() => router.push(`/lesson?level=${begin(level!)}&step=1`)} className="btn shine relative min-h-15 w-full overflow-hidden text-lg"><Icon name="play" className="size-5" />{t.firstLesson}</button><button type="button" onClick={() => router.push("/home")} className="btn btn-soft min-h-13 w-full">{t.toApp}</button></div>
    </div>
  );
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-4"><button type="button" aria-label={backLabel} onClick={back} className="round bg-card"><Icon name="arrow-left" className="size-5" /></button><span role="progressbar" aria-valuemin={0} aria-valuemax={3} aria-valuenow={step} aria-label={t.planTitle} className="h-3 flex-1 overflow-hidden rounded-full bg-tint"><span className="block h-full origin-left rounded-full bg-fill transition-transform duration-500 ease-out dark:bg-sky" style={{ transform: `scaleX(${step / 3})` }} /></span><span className="text-soft tabular-nums">{step}/3</span></div>
      <div key={step}>
        <h1 className="rise text-2xl font-bold text-balance sm:text-3xl">{[t.ask1, t.ask2, t.ask3][step - 1]}</h1>{step < 3 && <p className="rise mt-1.5 text-soft" style={turn(1)}>{[t.ask1Text, t.ask2Text][step - 1]}</p>}
        {step === 1 && <Link href="/level" className="tile tap rise mt-5 flex items-center gap-3 p-3 pr-4" style={turn(1)}><Art name="ask" className="size-14 shrink-0" /><span className="min-w-0 flex-1"><b className="block leading-tight font-semibold">{test ? `${t.levelLast}: ${label(test.level, t)}` : t.levelUnsure}</b><span className="mt-0.5 block text-sm text-soft">{test ? t.levelAgain : t.levelCard}</span></span><Icon name="caret-right" className="size-5 text-soft" /></Link>}
        {step === 1 && <ul className="mt-3 space-y-3">{STAGES.filter(([id]) => above(id).length).map(([id, words], i) => { const on = id === level; return <li key={id}><button type="button" aria-pressed={on} onClick={() => setLevel(id)} className={choice(on)} style={turn(i + 1)}><Art name={art(id)} className="size-14 shrink-0" /><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{label(id, t)}</b><span className={`block text-sm ${on ? "text-white/85" : "text-soft"}`}>{t[`can_${id}`]}</span>{words > 0 && <span className={`mt-0.5 block text-sm font-semibold sm:hidden ${on ? "" : "text-blue"}`}>{fill(t.wordsN, words)}</span>}</span>{words > 0 && <span className={`text-sm font-semibold whitespace-nowrap max-sm:hidden ${on ? "" : "text-blue"}`}>{fill(t.wordsN, words)}</span>}</button></li>; })}</ul>}
        {step === 2 && <ul className="mt-5 space-y-3">{AIMS.map((id, i) => { const on = id === aim; return <li key={id}><button type="button" aria-pressed={on} onClick={() => setWhy(id)} className={choice(on)} style={turn(i + 1)}><Art name={AIM_ART[id]} className="size-20 shrink-0" /><span className="min-w-0 flex-1"><b className="block text-xl font-semibold">{t[`aim_${id}`]}</b><span className={`block text-pretty ${on ? "text-white/85" : "text-soft"}`}>{t[`aim_${id}Text`]}</span></span>{on && <Icon name="check" className="pop size-6" />}</button></li>; })}</ul>}
        {step === 3 && <>
          <fieldset className="mt-5"><legend className="mb-2.5 font-medium">{t.ask3Level}</legend><div className="grid grid-cols-2 gap-3">{goals.map((id, i) => { const on = id === goal; return <button key={id} type="button" aria-pressed={on} onClick={() => setFar(id)} className={choice(on, true)} style={turn(i + 1)}><Art name={art(id)} className="size-16" /><b className="leading-tight font-semibold">{label(id, t)}</b><span className={`text-sm ${on ? "text-white/85" : "text-soft"}`}>{fill(t.wordsN, wordsOf(id))}</span></button>; })}</div></fieldset>
          <fieldset className="mt-6"><legend className="mb-2.5 font-medium">{t.ask3Date}</legend><div className="grid grid-cols-3 gap-2">{MONTHS.map((m) => { const d = inMonths(now, m); return <button key={m} type="button" aria-pressed={until === d} onClick={() => setDay(d)} className="chip justify-center px-0">{t[`months${m}`]}</button>; })}</div>
            <label className="mt-3 flex min-h-13 items-center justify-between gap-3 rounded-2xl border-[1.5px] border-line bg-card px-4 focus-within:border-sky"><span className="flex items-center gap-2 text-soft"><Icon name="calendar-check" className="size-5" />{t.pickDate}</span><input type="date" value={until} min={inMonths(now, 1)} max={inMonths(now, 120)} onChange={(e) => { if (isDay(e.target.value)) setDay(e.target.value); }} className="min-h-11 bg-transparent text-right font-semibold" /></label></fieldset>
          {sum && <p role="status" className={`mt-4 flex items-center gap-3 rounded-2xl p-4 ${sum.daily > MUCH ? "bg-bad/12" : "bg-tint"}`}><Icon name={sum.daily > MUCH ? "warning-circle" : "calendar-check"} className={`size-6 shrink-0 ${sum.daily > MUCH ? "text-bad" : "text-blue"}`} /><span className="font-medium text-pretty">{fill(sum.daily > MUCH ? t.tooMuch : t.perDay, sum.daily)}</span></p>}</>}
      </div>
      <div className="tile sticky bottom-[calc(4.9rem+var(--down))] z-20 mt-6 grid grid-cols-[auto_1fr] gap-2.5 p-2.5 shadow-[0_18px_36px_-18px_#0b2f83] lg:bottom-6"><button type="button" onClick={back} className="btn btn-soft min-h-14 px-4 sm:px-6">{step > 1 ? backLabel : t.cancel}</button><button type="button" disabled={!ready} onClick={next} className="btn min-h-14 px-4 text-lg">{t.next}<Icon name="arrow-right" className="size-5 max-[339px]:hidden" /></button></div>
    </div>
  );
}

/** Shows how the goal comes about, one number after another. */
function Making({ lines, title, done }: { lines: string[]; title: string; done: () => void }) {
  const [at, setAt] = useState(0), all = lines.length;
  useEffect(() => { const timer = setTimeout(() => (at < all ? setAt(at + 1) : done()), TELL); return () => clearTimeout(timer); }, [at, all]); // eslint-disable-line react-hooks/exhaustive-deps -- `done` is new at every drawing
  return (
    <div className="mx-auto grid min-h-[70dvh] max-w-md content-center text-center">
      <Ring share={at / all} width={5} className="mx-auto size-52"><Art name="target" className="float size-32" /></Ring>
      <h1 role="status" className="mt-6 text-2xl font-bold text-balance">{title}</h1>
      <ul className="tile mx-auto mt-6 w-full space-y-3 p-5 text-left">{lines.map((x, i) => <li key={x} className={`flex items-center gap-3 transition-opacity duration-300 ${i < at ? "" : "opacity-35"}`}><span className={`grid size-7 shrink-0 place-items-center rounded-full ${i < at ? "bg-fill text-white" : "bg-tint"}`}>{i < at && <Icon name="check" className="pop size-4" />}</span><span className="font-medium">{x}</span></li>)}</ul>
    </div>
  );
}
