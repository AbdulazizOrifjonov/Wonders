// The Premium packages. Prices are in so'm a month; change them here and every page follows.
/** Premium is open for everybody: whoever wants to buy it is told that they already have it. `false` brings the packages back (then the texts
    `heroPremiumText` in lib/ui.ts and "pay", "cancel" in content/support.ts have to change too). */
export const OPEN: boolean = true;
export const PLANS = [{ id: "month", months: 1, price: 19_000 }, { id: "half", months: 6, price: 15_000 }, { id: "year", months: 12, price: 12_000 }] as const;
export type PlanId = (typeof PLANS)[number]["id"];
export type Premium = { plan: PlanId; until: number };

/** What a package costs in all, next to the same time paid month by month. */
export function cost(id: PlanId) {
  const plan = PLANS.find((p) => p.id === id)!, usual = PLANS[0].price * plan.months, total = plan.price * plan.months;
  return { total, usual, off: Math.round((1 - total / usual) * 100) };
}
export const money = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
/** The same day of a later month; 31 January and one month is the last day of February. */
export function ends(from: number, months: number): number {
  const d = new Date(from), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + months); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.getTime();
}
/** Whether this person has Premium now. */
export const has = (p: Premium | null, now: number, open = OPEN) => open || active(p, now);
export const active = (p: Premium | null, now: number): p is Premium => !!p && p.until > now;
