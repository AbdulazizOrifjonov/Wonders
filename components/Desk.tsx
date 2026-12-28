"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AdminText } from "@/content/admin";
import type { Answers } from "@/lib/admin";
import { average } from "@/lib/chart";
import { written } from "@/lib/day";
import type { Day } from "@/lib/live";
import { money } from "@/lib/plans";
import type { Ui } from "@/lib/ui";
import { useMe } from "@/lib/useMe";
import { useProgress } from "@/lib/useProgress";
import { Avatar } from "./Avatar";
import { Bone } from "./Bones";
import { Bars, DayChart } from "./Charts";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { Star } from "./Star";
import { THREE } from "./Stock";

type Look = Answers["look"];
const PARTS = [{ id: "stats", icon: "gauge" }, { id: "users", icon: "users" }, { id: "news", icon: "megaphone" }, { id: "words", icon: "translate" }, { id: "base", icon: "database" }] as const;
export type Part = (typeof PARTS)[number]["id"];
const hear = (go: () => void) => { addEventListener("hashchange", go); return () => removeEventListener("hashchange", go); };
/** The open part of the panel stands in the address (/admin#users), so the back button of a phone goes from part to part. */
export function usePart(): Part { const hash = useSyncExternalStore(hear, () => location.hash.slice(1), () => ""); return PARTS.find((p) => p.id === hash)?.id ?? "stats"; }
/** Whether the menu beside the panel is put away on a computer: this device remembers it. */
const SHUT = "wonders.desk", hearShut = (go: () => void) => { addEventListener(SHUT, go); return () => removeEventListener(SHUT, go); };
const useShut = () => useSyncExternalStore(hearShut, () => { try { return localStorage.getItem(SHUT) === "1"; } catch { return false; } }, () => false);
const putShut = (shut: boolean) => { try { if (shut) localStorage.setItem(SHUT, "1"); else localStorage.removeItem(SHUT); } catch { /* it stays open then */ } dispatchEvent(new Event(SHUT)); };
const nameOf = (a: AdminText, id: Part) => ({ stats: a.stats, users: a.users, news: a.newsTab, words: a.words, base: a.base })[id];

/** The frame of the panel: its menu stands beside it on a computer, in the place of the site's own one (.desk in globals.css), and slides in from the side on a phone. The three lines open and shut it on both. */
export function Desk({ a, t, part, all, onFresh, children }: { a: AdminText; t: Ui; part: Part; all: Look | null; onFresh: () => Promise<void>; children: React.ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null), first = useRef(true), [busy, setBusy] = useState(false), [open, setOpen] = useState(false), shut = useShut();
  const turn = () => { if (matchMedia("(width >= 64rem)").matches) putShut(!shut); else { drawer.current?.showModal(); setOpen(true); } };
  useEffect(() => { drawer.current?.close(); if (first.current) first.current = false; else scrollTo(0, 0); }, [part]);
  return (
    <div className="desk" data-shut={shut || undefined}>
      <aside id="desk-menu" inert={shut} className={`fixed inset-y-0 left-0 z-30 hidden w-68 flex-col overflow-y-auto border-r border-line bg-card p-4 transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none lg:flex ${shut ? "invisible -translate-x-full" : ""}`}><Menu a={a} part={part} all={all} /></aside>
      <dialog ref={drawer} aria-label={a.menu} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) drawer.current?.close(); }} className="drawer m-0 h-dvh max-h-none w-[min(19rem,86vw)] max-w-none bg-card p-0 text-ink"><div className="relative flex min-h-full flex-col p-5 pt-[calc(1.25rem+var(--up))] pb-[calc(1.25rem+var(--down))]"><button type="button" aria-label={t.close} onClick={() => drawer.current?.close()} className="round absolute top-[calc(1.25rem+var(--up))] right-4"><Icon name="x" className="size-5" /></button><Menu a={a} part={part} all={all} /></div></dialog>
      <header className="sticky top-0 z-20 -mx-[max(1rem,var(--side))] flex items-center gap-3 border-b border-line bg-card px-[max(1rem,var(--side))] pt-[calc(.6rem+var(--up))] pb-2.5 sm:-mx-[max(2rem,var(--side))] sm:px-[max(2rem,var(--side))] lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:pt-8 lg:pb-0">
        <button type="button" aria-label={a.menu} title={a.menu} aria-expanded={open || undefined} onClick={turn} className="round lg:bg-card"><Icon name="list" /></button>
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold lg:text-3xl">{nameOf(a, part)}</h1>
        {all && part !== "stats" && <p className="hidden items-center gap-2 text-sm font-medium text-soft sm:flex"><Pulse on={all.online > 0} />{a.onlineN.replace("{n}", money(all.online))}</p>}
        <button type="button" onClick={async () => { setBusy(true); await onFresh(); setBusy(false); }} aria-busy={busy} aria-label={a.again} title={a.again} className="round lg:bg-card"><Icon name="arrows-clockwise" className={`size-5 ${busy ? "animate-spin motion-reduce:animate-none" : ""}`} /></button>
      </header>
      <div className="mt-5 lg:mt-7">{children}</div>
    </div>
  );
}
const Pulse = ({ on }: { on: boolean }) => <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${on ? "animate-pulse bg-good motion-reduce:animate-none" : "bg-line"}`} />;
function Menu({ a, part, all }: { a: AdminText; part: Part; all: Look | null }) {
  const { user, photo } = useMe(), { name, look } = useProgress();
  return (
    <>
      <p className="flex items-center gap-3 px-2 pt-1"><Star className="size-10" /><span><b className="block text-xl leading-tight">Wonders</b><span className="text-sm text-soft">Admin panel</span></span></p>
      <nav aria-label="Admin panel" className="mt-8"><ul className="space-y-1.5">{PARTS.map(({ id, icon }) => (
        <li key={id}><a href={`#${id}`} aria-current={part === id ? "page" : undefined} className={`flex min-h-13 items-center gap-2.5 rounded-2xl px-3 font-medium transition-colors ${part === id ? "bg-tint text-blue" : "text-soft hover:bg-tint/50 hover:text-ink"}`}><Icon name={icon} /><span className="min-w-0 flex-1 truncate">{nameOf(a, id)}</span>
          {all && id === "users" && <span className="text-sm text-soft tabular-nums">{money(all.users)}</span>}{all && !all.lasting && id === "base" && <Icon name="warning-circle" className="size-5 text-bad" />}</a></li>))}</ul></nav>
      <div className="mt-auto space-y-3 pt-8">
        <div className="flex items-center gap-3 px-2"><Avatar photo={photo} look={look} className="size-11" /><span className="min-w-0"><b className="block truncate font-semibold">{name || a.owner}</b>{user && <span className="block truncate text-sm text-soft">@{user}</span>}</span></div>
        <Link href="/profile" className="btn btn-soft w-full"><Icon name="arrow-left" className="size-5" />{a.toApp}</Link>
      </div>
    </>
  );
}
/** Where the numbers will stand. */
export const DeskBones = () => <div aria-busy className="bones space-y-4"><Bone className="h-64 rounded-3xl lg:h-36" /><Bone className="h-80 rounded-3xl" /><div className="grid gap-4 lg:grid-cols-3">{[0, 1, 2].map((i) => <Bone key={i} className="h-56 rounded-3xl" />)}</div></div>;

const SPANS = [7, 14, 30] as const;
/** The first part: today in numbers, then day by day, then the people. `lately`: the list of those who were here last. */
export function Overview({ all, a, t, locale, lately }: { all: Look; a: AdminText; t: Ui; locale: "uz" | "ru" | "en"; lately: React.ReactNode }) {
  const [span, setSpan] = useState<(typeof SPANS)[number]>(14), days = all.days.slice(-span), names = days.map((d) => d.day), { now, before } = average(all.days, span), says = (d: string) => written(new Date(`${d}T12:00`).getTime(), locale), broken = (n: number) => (Number.isInteger(n) ? money(n) : String(n).replace(".", locale === "en" ? "." : ","));
  const yesterday = (of: (d: Day) => number) => { const past = all.days.slice(0, -1); return past.some(of) ? `${a.yesterday.replace("{n}", money(of(past[past.length - 1])))}, ` : ""; }; // nothing is said about a day on which it was not counted yet
  const today = [[a.today, all.today, yesterday((d) => d.n) + a.weekN.replace("{n}", money(all.week))], [a.newDevices, all.fresh, yesterday((d) => d.fresh) + a.total.replace("{n}", money(all.all))], [a.newNames, all.joined, yesterday((d) => d.joined) + a.total.replace("{n}", money(all.users))], [a.plays, all.games, yesterday((d) => d.games) + a.total.replace("{n}", money(all.gamesAll))]] as const;
  const small = [[a.newDevices, (d: Day) => d.fresh], [a.newNames, (d: Day) => d.joined], [a.battles, (d: Day) => d.games]] as const;
  const done = [[a.learnedAll, all.done.learned], [a.answersAll, all.done.answers], [a.pointsAll, all.done.xp]] as const, { way, kind, tongue } = all.how, told = way.app + way.home + way.tab;
  const ways: [string, [string, number][]][] = [[a.openHow, [[a.wayApp, way.app], [a.wayHome, way.home], [a.wayTab, way.tab]]], [a.kinds, [["Android", kind.android], ["iPhone, iPad", kind.apple], ["Windows", kind.windows], [a.kindOther, kind.other]]], [a.tongues, [[a.inUz, tongue.uz], [a.inRu, tongue.ru], [a.inEn, tongue.en]]]];
  return (
    <>
      {!all.lasting && <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border-[1.5px] border-line bg-card px-4 py-3"><Icon name="warning-circle" className="size-6 text-bad" /><span className="min-w-52 flex-1 text-pretty">{a.forget}</span><a href="#base" className="font-semibold text-blue underline-offset-4 hover:underline">{a.howTo}</a></p>}
      <section aria-label={a.today} className="tile overflow-hidden"><dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-[1.25fr_repeat(4,1fr)]">
        <div className="col-span-2 flex flex-col bg-card p-5 lg:col-span-1"><dt className="flex items-center gap-2 font-medium text-soft"><Pulse on={all.online > 0} />{a.online}</dt><dd aria-live="polite" className="mt-1 text-6xl font-bold"><Count to={all.online} /></dd><dd className="mt-auto pt-1 text-sm text-soft">{a.live}</dd></div>
        {today.map(([name, n, more]) => <div key={name} className="flex flex-col bg-card p-4 sm:p-5"><dt className="text-sm font-medium text-soft text-balance">{name}</dt><dd className="mt-1 text-3xl font-bold sm:text-4xl"><Count to={n} /></dd><dd className="mt-auto pt-2 text-sm text-soft text-pretty">{more}</dd></div>)}
      </dl></section>

      <div className="mt-9 mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{a.byDays}</h2><div role="group" aria-label={a.period} className="flex rounded-2xl border-[1.5px] border-line bg-card p-1">{SPANS.map((n) => <button key={n} type="button" aria-pressed={span === n} onClick={() => setSpan(n)} className={`min-h-10 rounded-xl px-4 font-medium transition-colors ${span === n ? "bg-fill text-white" : "text-soft hover:text-ink"}`}>{a.daysN.replace("{n}", String(n))}</button>)}</div></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="tile p-5 sm:p-6 lg:col-span-3"><div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><div><h3 className="text-lg font-semibold">{a.visits}</h3><p className="text-sm text-soft">{a.chartNote}</p></div><p className="text-soft sm:text-right"><b className="text-ink">{a.average.replace("{n}", broken(now))}</b>{before !== null && <span className="block text-sm">{a.before.replace("{d}", String(span)).replace("{n}", broken(before))}</span>}</p></div>
          <DayChart line name={a.visits} days={names} values={days.map((d) => d.n)} says={says} className="h-52 lg:h-64" /></section>
        {small.map(([name, of]) => { const values = days.map(of), sum = values.reduce((x, y) => x + y, 0); return <section key={name} className="tile flex flex-col p-5 sm:p-6"><h3 className="flex items-baseline justify-between gap-3 font-semibold">{name}<span className="text-2xl">{money(sum)}</span></h3>{sum ? <DayChart name={name} days={names} values={values} says={says} /> : <p className="grid min-h-32 flex-1 place-items-center text-center text-sm text-soft">{a.noneYet}</p>}</section>; })}
      </div>
      <details className="group tile mt-4 px-5 py-2 sm:px-6"><summary className="flex min-h-11 cursor-pointer items-center justify-between font-medium text-blue">{a.asTable}<Icon name="caret-right" className="size-5 transition-transform group-open:rotate-90" /></summary><div className="overflow-x-auto pb-4"><table className="w-full min-w-xl text-left tabular-nums"><thead className="text-sm text-soft"><tr>{[a.date, a.visits, a.newDevices, a.newNames, a.battles].map((h) => <th key={h} scope="col" className="border-b border-line py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
        <tbody>{[...days].reverse().map((d) => <tr key={d.day}><th scope="row" className="border-b border-line/60 py-2 pr-4 font-medium">{says(d.day)}</th>{[d.n, d.fresh, d.joined, d.games].map((n, i) => <td key={i} className="border-b border-line/60 py-2 pr-4">{money(n)}</td>)}</tr>)}</tbody></table></div></details>

      <div className="mt-9 grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">{lately}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <section className="tile p-5 sm:p-6"><h2 className="text-lg font-semibold">{a.active}</h2><Bars rows={[[a.today, all.today], [a.week, all.week], [a.month, all.month], [a.devices, all.all]]} /></section>
          <section className="tile p-5 sm:p-6"><h2 className="text-lg font-semibold">{a.ranks}</h2><Bars rows={all.titles.map((n, i) => [t[`title_${i}` as "title_0"], n])} /></section>
        </div>
      </div>
      <h2 className="mt-9 mb-4 text-xl font-semibold">{a.together}</h2>
      <section aria-label={a.together} className="tile overflow-hidden"><dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">{done.map(([name, n]) => <div key={name} className="flex flex-col bg-card p-4 sm:p-5"><dt className="text-sm font-medium text-soft text-balance">{name}</dt><dd className="mt-auto pt-1 text-2xl font-bold tabular-nums sm:text-3xl">{money(n)}</dd></div>)}
        <div className="relative flex flex-col bg-card p-4 transition-colors hover:bg-tint/50 sm:p-5"><dt className="text-sm font-medium text-balance"><a href="#words" className="text-blue after:absolute after:inset-0">{a.wordsInBase}</a></dt><dd className="mt-auto pt-1 text-2xl font-bold tabular-nums sm:text-3xl">{money(THREE)}</dd></div></dl></section>
      <h2 className="mt-9 text-xl font-semibold">{a.openTitle}</h2><p className="mt-1 mb-4 text-sm text-soft">{a.openNote}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{ways.map(([name, rows]) => <section key={name} className="tile p-5 sm:p-6"><h3 className="font-semibold">{name}</h3>{told ? <Bars rows={rows} /> : <p className="mt-3 text-sm text-soft">{a.noneYet}</p>}</section>)}</div>
      <p className="mt-5 max-w-[75ch] text-sm text-soft text-pretty">{a.counted}</p>
    </>
  );
}

/** Where everything is kept: in a database for good, or in a memory that forgets, and then how to connect one. */
export function Base({ all, a }: { all: Look; a: AdminText }) {
  return (
    <section className="tile max-w-3xl p-5 sm:p-7">
      <div className="flex items-start gap-4 max-sm:flex-col"><span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-tint text-blue"><Icon name="database" className="size-7" /></span><div><h2 className="text-xl font-semibold">{all.lasting ? a.baseOn : a.baseOff}</h2><p className="mt-1 text-soft text-pretty">{all.lasting ? a.baseOnText : a.baseOffText}</p></div></div>
      <dl className="mt-6 grid gap-x-4 gap-y-2 border-t border-line pt-5 sm:grid-cols-3">{([[a.users, all.users], [a.devices, all.all], [a.battles, all.gamesAll]] as const).map(([name, n]) => <div key={name} className="max-sm:flex max-sm:items-baseline max-sm:justify-between"><dt className="text-sm text-soft">{name}</dt><dd className="text-2xl font-bold sm:mt-0.5">{money(n)}</dd></div>)}</dl>
      {!all.lasting && <><h3 className="mt-7 font-semibold">{a.howTo}</h3><ol className="mt-3 space-y-3">{[a.base1, a.base2, a.base3, a.base4].map((s, i) => <li key={s} className="flex gap-3"><b className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-blue">{i + 1}</b><span className="pt-1 text-pretty">{s}</span></li>)}</ol><a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer" className="btn mt-6 max-sm:w-full">{a.toVercel}<Icon name="arrow-right" className="size-5" /></a></>}
    </section>
  );
}
