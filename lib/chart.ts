import type { Day } from "./live.ts";

/** The numbers beside a chart, from zero up: round, whole (people are counted) and at most six. */
export function ticks(most: number): number[] {
  for (let ten = 1; ; ten *= 10) for (const one of [1, 2, 5]) { const step = one * ten; if (most <= step * 5) return Array.from({ length: Math.max(1, Math.ceil(most / step)) + 1 }, (_, i) => i * step); }
}
/** Devices a day on average in the last `span` days, and in as many days before them. Days before the counting began are no days without visitors, so they are left out;
    `before` is null unless the whole time before was counted. */
export function average(days: Day[], span: number): { now: number; before: number | null } {
  const began = days.findIndex((d) => d.n > 0), from = days.length - span, mean = (x: Day[]) => (x.length ? Math.round((x.reduce((sum, d) => sum + d.n, 0) / x.length) * 10) / 10 : 0); if (began < 0) return { now: 0, before: null };
  return { now: mean(days.slice(Math.max(from, began))), before: from - span >= began ? mean(days.slice(from - span, from)) : null };
}
