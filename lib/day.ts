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
const MONTHS = { uz: "yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr", ru: "января февраля марта апреля мая июня июля августа сентября октября ноября декабря", en: "January February March April May June July August September October November December" };
/** "26-dekabr", with `year` "26-dekabr, 2026". Browsers do not know the Uzbek months and would write "M12". */
export const written = (at: number, l: "uz" | "ru" | "en", year = false) => { const d = new Date(at), m = MONTHS[l].split(" ")[d.getMonth()]; return `${d.getDate()}${l === "uz" ? "-" : " "}${m}${year ? `${l === "uz" ? "," : ""} ${d.getFullYear()}` : ""}`; };
