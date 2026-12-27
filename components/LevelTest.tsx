"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DO, type Task } from "@/content/level-test";
import { useGo } from "@/lib/going";
import { COUNT, draw, EACH, isRight, kept, keepRun, scoreOf, solved, taskOf, type Place, type Run } from "@/lib/level";
import { LEVELS } from "@/lib/practice";
import { stageArt, stageName } from "@/lib/stageName";
import type { Ui } from "@/lib/ui";
import { follow } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { chime } from "@/lib/voice";
import { fill, turn } from "./Arena";
import { Art } from "./Art";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { Sheet } from "./Sheet";

/** What is to be done: in English, as in a real test, with the learner's own language below it. */
function What({ kind, t }: { kind: Task["kind"]; t: Ui }) { const own = t[`do_${kind}`]; return <><b className="block text-sm font-semibold text-blue" lang="en">{DO[kind]}</b>{own !== DO[kind] && <span className="block text-sm text-soft">{own}</span>}</>; }
const Said = ({ text }: { text: string }) => <>{text.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? <b key={i} className="font-bold text-blue underline decoration-2 underline-offset-4">{x}</b> : x))}</>;

/** Thirty tasks from A1 to C2, one at a time. Whether an answer was right is told only at the end. `rules`: the names of the grammar pages. */
export function LevelTest({ t, back, rules }: { t: Ui; back: string; rules: Record<string, string> }) {
  const [run, setRun] = useState<Run | null>(null), [open, setOpen] = useState(false), [ask, setAsk] = useState(false), { test } = useProgress();
  useEffect(() => setRun(kept()), []);
  const put = (r: Run) => { setRun(r); keepRun(r); }, top = () => scrollTo(0, 0), begin = () => { put(draw(run?.list.map((p) => p.id))); setOpen(true); top(); };
  const end = (r: Run) => { put({ ...r, over: true }); setAsk(false); const { level, right } = scoreOf(r); update((p) => ({ ...p, test: { level, right, at: Date.now() } })); follow(true); chime(true); top(); };
  if (run?.over && open) return <Outcome run={run} t={t} rules={rules} again={begin} />;
  if (!run || !open) { const going = run && !run.over; return (
    <div className="mx-auto max-w-xl">
      <PageHead title={t.levelTitle} back="/home" backLabel={back} />
      <section className="tile rise p-6 text-center sm:p-8"><Art name="target" className="float mx-auto size-36" /><p className="mx-auto mt-3 max-w-md text-lg text-pretty">{t.levelLead}</p>
        <ul className="mt-6 space-y-3 text-left">{([["list-numbers", t.levelHow1], ["arrow-right", t.levelHow2], ["check", t.levelHow3]] as const).map(([icon, text]) => <li key={icon} className="flex items-center gap-3.5"><span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-tint text-blue"><Icon name={icon} className="size-5" /></span><span className="min-w-0 text-pretty">{text}</span></li>)}</ul>
        <button type="button" onClick={() => { if (!going) return begin(); setOpen(true); top(); }} className="btn mt-7 min-h-14 w-full text-lg"><Icon name="play" className="size-5" />{going ? fill(t.levelGoOn, run.at + 1, { m: String(COUNT) }) : test ? t.levelAgain : t.levelGo}</button>
        {going && <button type="button" onClick={begin} className="mx-auto mt-1 block min-h-11 px-6 font-medium text-soft">{t.levelAnew}</button>}
        {!going && run?.over && test && <button type="button" onClick={() => { setOpen(true); top(); }} className="mx-auto mt-1 block min-h-11 px-6 font-medium text-blue">{t.levelLast}: {stageName(test.level, t)}</button>}
      </section>
      <p className="mt-4 px-2 text-center text-sm text-balance text-soft">{t.levelNote}</p>
    </div>); }
  const place = run.list[run.at], left = COUNT - run.answers.filter((x) => x !== null).length;
  const on = (answer: string | null) => { const next = { ...run, answers: run.answers.map((x, i) => (i === run.at ? answer : x)) }; if (run.at === COUNT - 1) return end(next); put({ ...next, at: run.at + 1 }); top(); };
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-5 flex items-center gap-3 sm:gap-4"><button type="button" aria-label={back} onClick={() => { if (run.at) put({ ...run, at: run.at - 1 }); else setOpen(false); }} className="round shrink-0 bg-card"><Icon name="arrow-left" className="size-5" /></button>
        <span role="progressbar" aria-valuemin={0} aria-valuemax={COUNT} aria-valuenow={run.at + 1} aria-label={t.levelTitle} className="h-3 min-w-8 flex-1 overflow-hidden rounded-full bg-tint"><span className="block h-full origin-left rounded-full bg-fill transition-transform duration-500 ease-out dark:bg-sky" style={{ transform: `scaleX(${(run.at + 1) / COUNT})` }} /></span>
        <span className="text-soft tabular-nums">{run.at + 1}/{COUNT}</span><button type="button" onClick={() => (left ? setAsk(true) : end(run))} className="chip shrink-0 px-3.5">{t.levelEnd}</button></div>
      <One key={place.id} place={place} was={run.answers[run.at]} last={run.at === COUNT - 1} t={t} on={on} />
      <Sheet open={ask} onClose={() => setAsk(false)} title={t.levelEndAsk} close={t.close}><p className="text-pretty">{fill(t.levelEndText, left)}</p><div className="mt-6 grid gap-2.5 sm:grid-cols-2"><button type="button" onClick={() => setAsk(false)} className="btn btn-soft min-h-13">{t.goOn}</button><button type="button" onClick={() => end(run)} className="btn min-h-13">{t.levelEnd}</button></div></Sheet>
    </div>
  );
}

function One({ place, was, last, t, on }: { place: Place; was: string | null; last: boolean; t: Ui; on: (answer: string | null) => void }) {
  const x = taskOf(place), [mine, setMine] = useState(was ?? ""), [put, setPut] = useState<string[]>(x.kind === "order" && was ? was.split(" ") : []), field = useRef<HTMLInputElement>(null);
  useEffect(() => { if (matchMedia("(pointer: fine)").matches) field.current?.focus(); }, []);
  const ready = x.kind === "order" ? put.length === x.words.length : !!mine.trim(), answer = x.kind === "order" ? put.join(" ") : mine.trim();
  const piece = (on: boolean) => `min-h-12 rounded-2xl border-[1.5px] border-b-4 px-4 py-2 text-lg font-medium transition-colors ${on ? "border-deep bg-fill text-white" : "border-line bg-card hover:border-sky"}`;
  return (
    <form lang="en" className="pb-24 lg:pb-0" onSubmit={(e) => { e.preventDefault(); if (ready) on(answer); }}>
      <section className="tile rise p-5 sm:p-7">
        <div lang={undefined}><What kind={x.kind} t={t} /></div>
        {"text" in x && x.kind !== "gap" && <p className={`mt-4 text-pretty ${x.kind === "read" ? "rounded-2xl bg-tint p-4 leading-relaxed" : "text-xl leading-relaxed font-semibold sm:text-2xl"}`}>{x.kind === "pick" ? x.text.split("___").map((s, i) => <span key={i}>{i > 0 && <span className={`mx-0.5 inline-block min-w-16 border-b-[3px] px-1.5 text-center ${mine ? "border-sky text-blue" : "border-line"}`}>{mine || "\u00a0"}</span>}{s}</span>) : <Said text={x.text} />}</p>}
        {x.kind === "read" && <p className="mt-4 text-lg font-semibold text-pretty sm:text-xl">{x.ask}</p>}
        {x.kind === "gap" && <p className="mt-4 text-xl leading-[2.6rem] font-semibold sm:text-2xl">{x.text.split("___").map((s, i) => <span key={i}>{i > 0 && <input ref={field} value={mine} maxLength={30} onChange={(e) => setMine(e.target.value)} aria-label={t.do_gap} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" style={{ width: `${Math.max(7, mine.length + 2)}ch` }} className="mx-1 inline-block h-11 max-w-full rounded-xl border-[1.5px] border-line bg-paper px-2 text-center text-blue focus:border-sky" />}{s}</span>)}</p>}
        {(x.kind === "pick" || x.kind === "near" || x.kind === "read") && <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">{place.order.map((o, i) => { const text = x.options[o], own = mine === text; return <button key={text} type="button" aria-pressed={own} onClick={() => setMine(text)} className={`tap flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] border-b-4 px-3 py-2 text-left font-medium transition-colors ${own ? "border-deep bg-fill text-white" : "border-line bg-card"}`}><span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-xl text-sm font-bold ${own ? "bg-white/20" : "bg-tint text-blue"}`}>{"ABCD"[i]}</span><span className="min-w-0 text-pretty">{text}</span></button>; })}</div>}
        {x.kind === "wrong" && <div className="mt-5 flex flex-wrap gap-2">{x.parts.map((p) => <button key={p} type="button" aria-pressed={mine === p} onClick={() => setMine(p)} className={piece(mine === p)}>{p}</button>)}</div>}
        {x.kind === "order" && <>
          <div aria-live="polite" className="mt-5 flex min-h-16 flex-wrap items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-sky/60 bg-tint/50 p-2">{put.map((w) => <button key={w} type="button" onClick={() => setPut(put.filter((v) => v !== w))} className={`pop ${piece(true)}`}>{w}</button>)}{ready && <span className="text-2xl font-bold">{x.end}</span>}</div>
          <div className="mt-3 flex min-h-13 flex-wrap gap-2">{place.order.map((o) => x.words[o]).filter((w) => !put.includes(w)).map((w) => <button key={w} type="button" onClick={() => setPut([...put, w])} className={piece(false)}>{w}</button>)}</div></>}
      </section>
      {/* On a phone the two buttons always stand at the same place, five points above the menu. */}
      <div className="shade lg:before:hidden! fixed inset-x-[max(.75rem,var(--side))] bottom-[calc(var(--bar)+5px)] z-20 mx-auto max-w-xl lg:sticky lg:inset-x-auto lg:bottom-6 lg:mt-5"><div className="tile grid grid-cols-2 gap-2.5 p-2.5 shadow-[0_18px_36px_-18px_#0b2f83]"><button type="button" onClick={() => on(null)} className="btn btn-soft min-h-14 px-2 leading-tight">{t.skipIt}</button><button disabled={!ready} className="btn min-h-14 px-2 text-lg">{last ? t.levelEnd : t.next}{!last && <Icon name="arrow-right" className="size-5 max-[339px]:hidden" />}</button></div></div>
    </form>
  );
}

/** The level, how it came about, and the right answers to everything that was missed. */
function Outcome({ run, t, rules, again }: { run: Run; t: Ui; rules: Record<string, string>; again: () => void }) {
  const { level, right, by } = scoreOf(run), router = useGo(), missed = run.list.map((p, i) => ({ x: taskOf(p), said: run.answers[i] })).filter(({ x, said }) => !isRight(x, said));
  return (
    <div className="mx-auto max-w-xl">
      <section className="rise relative overflow-hidden rounded-[2rem] bg-linear-to-br from-[#2f7bf5] via-[#1450c4] to-[#0a2f86] p-6 text-center text-white shadow-[0_24px_50px_-28px_#061a4d] sm:p-8">
        <Art name={stageArt(level)} className="pop mx-auto size-32 sm:size-36" /><p className="mt-2 text-white/85">{t.levelIs}</p><h1 role="status" className="text-3xl font-bold text-balance sm:text-4xl">{stageName(level, t)}</h1><p className="mt-1.5 text-pretty text-white/85">{t[`can_${level}`]}</p>
        <p className="mt-4 text-lg font-semibold"><Count to={right} /> / {COUNT} {t.levelRight}</p></section>
      <section className="tile rise mt-4 p-5 sm:p-6" style={turn(1)}><h2 className="font-semibold">{t.levelBy}</h2>
        <ul className="mt-4 space-y-3">{LEVELS.map((l, i) => <li key={l} className="flex items-center gap-4"><b className="w-8 font-semibold">{l}</b><span aria-hidden className="grid flex-1 grid-cols-5 gap-1.5">{Array.from({ length: EACH }, (_, k) => <span key={k} className={`h-3 rounded-full ${k < by[i] ? "bg-fill dark:bg-sky" : "bg-tint"}`} />)}</span><span className="w-8 text-right text-soft tabular-nums">{by[i]}/{EACH}</span></li>)}</ul></section>
      <button type="button" onClick={() => router.push("/start")} className="btn rise mt-5 min-h-14 w-full text-lg" style={turn(2)}><Icon name="calendar-check" className="size-5" />{t.levelPlan}</button>
      <button type="button" onClick={again} className="btn btn-soft rise mt-2.5 min-h-13 w-full" style={turn(2)}><Icon name="arrows-clockwise" className="size-5" />{t.levelAgain}</button>
      {missed.length > 0 && <section className="later mt-7"><h2 className="mb-3 flex items-baseline justify-between gap-3 text-xl font-semibold">{t.levelMissed}<span className="text-base font-medium text-soft">{missed.length}</span></h2>
        <ul className="space-y-3">{missed.map(({ x, said }) => { const [before, answer, after] = solved(x); return (
          <li key={x.id} className="tile p-4 sm:p-5"><What kind={x.kind} t={t} />{x.kind === "read" && <p lang="en" className="mt-2 text-sm text-soft">{x.text}</p>}<p lang="en" className="mt-2 text-lg leading-snug font-medium text-pretty">{before}<b className="font-bold text-good">{answer}</b>{after}</p>
            <p className="mt-1.5 text-sm text-soft">{said === null ? t.levelPassed : <>{t.levelYours}: <span lang="en" className="text-bad">{said}</span></>}</p>
            {x.rule && rules[x.rule] && <Link href={`/grammar/${x.rule}`} className="mt-1 inline-flex min-h-10 items-center gap-1 font-medium text-blue">{rules[x.rule]}<Icon name="caret-right" className="size-4" /></Link>}</li>); })}</ul></section>}
      <p className="mt-5 px-2 text-center text-sm text-balance text-soft">{t.levelNote}</p>
    </div>
  );
}
