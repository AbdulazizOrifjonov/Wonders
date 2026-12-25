export const DAY = 86_400_000;
/** The day on the learner's own clock, so an evening answer is never counted for tomorrow. */
export function dayKey(now: number): string {
  const d = new Date(now), two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
/** Noon of a day before today, or after it with a number below zero. */
export const daysBack = (now: number, back: number) => { const d = new Date(now); d.setHours(12, 0, 0, 0); return d.getTime() - back * DAY; };
export const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) && !Number.isNaN(Date.parse(x));
/** 25.12.2026 */
export const dated = (at: number) => { const d = new Date(at), two = (n: number) => String(n).padStart(2, "0"); return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`; };
