"use client";
import { useState } from "react";
import { ticks } from "@/lib/chart";
import { money } from "@/lib/plans";

const MARK = "bg-fill dark:bg-[#5b93f5]"; // the blue of the site; the dark page has a lighter step of it
/** One measure, day by day: a line, or columns. The mouse, a finger or the arrow keys find a day; all numbers also stand in a table on the same page. */
export function DayChart({ name, days, values, says, line, className = "h-32" }: { name: string; /** 2026-12-27, the oldest first */ days: string[]; values: number[]; /** a day in words */ says: (day: string) => string; line?: boolean; /** its height */ className?: string }) {
  const [at, setAt] = useState<number | null>(null), n = values.length, last = n - 1, lines = ticks(Math.max(...values)), top = lines[lines.length - 1], here = Math.min(at ?? last, last), every = n > 14 ? 5 : n > 7 ? 2 : 1;
  const x = (i: number) => ((i + 0.5) / n) * 100, y = (v: number) => 100 - (v / top) * 100, path = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(""), dates = days.map((d, i) => ({ d, i })).filter(({ i }) => (last - i) % every === 0);
  const find = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(last, Math.floor(((e.clientX - r.left) / r.width) * n)))); };
  const step = (e: React.KeyboardEvent) => { const to = { ArrowLeft: here - 1, ArrowRight: here + 1, Home: 0, End: last }[e.key]; if (to === undefined) return; e.preventDefault(); setAt(Math.max(0, Math.min(last, to))); };
  return (
    <div className="mt-8 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-xs text-soft tabular-nums">
      <div aria-hidden className={`relative ${className}`} style={{ width: `${money(top).length}ch` }}>{lines.map((v) => <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>{money(v)}</span>)}</div>
      <div role="slider" tabIndex={0} aria-label={name} aria-valuemin={0} aria-valuemax={last} aria-valuenow={here} aria-valuetext={`${says(days[here])}: ${values[here]}`} onPointerDown={find} onPointerMove={find} onPointerLeave={(e) => { if (e.pointerType === "mouse") setAt(null); }} onBlur={() => setAt(null)} onKeyDown={step} className={`relative touch-pan-y rounded-lg ${className}`}>
        {lines.map((v) => <span key={v} aria-hidden className={`absolute inset-x-0 h-px ${v ? "bg-line/60" : "bg-line"}`} style={{ top: `${y(v)}%` }} />)}
        {line ? <>
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible"><path d={`${path}L${x(last)},100L${x(0)},100Z`} className="fill-fill/10 dark:fill-[#5b93f5]/15" /><path d={path} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="stroke-fill dark:stroke-[#5b93f5]" /></svg>
          {at !== null && <span aria-hidden className="absolute inset-y-0 w-px bg-soft/60" style={{ left: `${x(here)}%` }} />}
          <span aria-hidden className={`absolute size-3 -translate-1/2 rounded-full ring-2 ring-card ${MARK}`} style={{ left: `${x(here)}%`, top: `${y(values[here])}%` }} />
          {at === null && <b aria-hidden className="absolute right-0 -translate-y-[1.9rem] text-base text-ink" style={{ top: `${y(values[last])}%` }}>{money(values[last])}</b>}
        </> : <div aria-hidden className="absolute inset-0 grid items-end" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{values.map((v, i) => <span key={days[i]} className={`mx-auto w-[66%] max-w-6 min-w-1 rounded-t-[4px] ${at === i ? "bg-navy dark:bg-sky" : MARK}`} style={{ height: v ? `max(3px, ${(v / top) * 100}%)` : 0 }} />)}</div>}
        {at !== null && <p aria-hidden className={`pointer-events-none absolute top-0 z-10 rounded-xl bg-ink px-3 py-1.5 whitespace-nowrap text-card ${here > last / 2 ? "-translate-x-[calc(100%+.75rem)]" : "translate-x-3"}`} style={{ left: `${x(here)}%` }}><b className="text-base">{money(values[here])}</b> {says(days[here])}</p>}
      </div>
      <div aria-hidden className="relative col-start-2 mt-2 h-4">{dates.map(({ d, i }, k) => <span key={d} className="absolute -translate-x-1/2" style={{ left: `${x(i)}%` }}>{!k || d.endsWith("-01") ? `${d.slice(8)}.${d.slice(5, 7)}` : +d.slice(8)}</span>)}</div>
    </div>
  );
}
/** Named numbers with a bar for each, all on one scale. */
export function Bars({ rows }: { rows: [name: string, n: number][] }) {
  const top = Math.max(1, ...rows.map(([, n]) => n));
  return <dl className="mt-5 space-y-3.5">{rows.map(([name, n]) => <div key={name}><div className="flex items-baseline justify-between gap-3"><dt className="text-sm text-soft">{name}</dt><dd className="font-semibold tabular-nums">{money(n)}</dd></div><div aria-hidden className="mt-1.5 h-2 rounded-full bg-tint"><div className={`h-full rounded-full transition-[width] duration-300 ${MARK}`} style={{ width: `${(n / top) * 100}%` }} /></div></div>)}</dl>;
}
