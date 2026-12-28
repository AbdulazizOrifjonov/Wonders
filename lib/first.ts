import type { Progress } from "./progress.ts";

/** The first opening: the language, the name and a short walk through the menu, once. PLAN: the questions about the level were offered (components/PlanCard.tsx). */
const WELCOME = "wonders.welcome", PLAN = "wonders.asked";
const kept = (key: string) => { try { return !!localStorage.getItem(key); } catch { return true; } }; // nothing can be remembered here, so nobody is asked again and again
const keep = (key: string) => { try { localStorage.setItem(key, "1"); } catch { /* private mode */ } };
/** Nothing was done here yet. Whoever has a word, a name or a game is no newcomer, whatever version the app has. */
export const newcomer = (p: Progress, user: string | null) => !user && !p.name && !p.plan && !p.test && !p.saved.length && !p.cards.length && !p.groups.length && !p.games && !p.recent.length && !Object.keys(p.days).length;
export const greets = (p: Progress, user: string | null) => newcomer(p, user) && !kept(WELCOME) && !kept(PLAN);
export const greeted = () => { keep(WELCOME); keep(PLAN); };
export const asksPlan = () => !kept(PLAN);
export const planAsked = () => keep(PLAN);

/** On the first day nobody is asked for a username: many only look in with a browser first, and the name they took there was gone when they had the app. From the second day on the profile reminds them. */
const FIRST = "wonders.since"; // "wonders.first" belongs to lib/keep.ts
/** The day of the first opening on this device; "0" for whoever was here before it was written down. */
export function firstDay(today: string): string { try { const had = localStorage.getItem(FIRST); if (had) return had; const day = kept(WELCOME) || kept(PLAN) || kept("wonders.progress") ? "0" : today; localStorage.setItem(FIRST, day); return day; } catch { return today; } }
export const nameDue = (user: string | null, first: string, today: string) => !user && first < today;
/** Somebody who really learns here: ten answers, a game of Word Battle or a second day. In an installed app the reminder comes then, even on the first day: the name is taken where it will stay. */
export const lively = (p: Pick<Progress, "days" | "games">) => p.games > 0 || Object.keys(p.days).length > 1 || Object.values(p.days).reduce((n, x) => n + x, 0) >= 10;

/** A username that fits a name: "Jasur Rahimov" gives "jasur_rahimov", "Жасур" gives "jasur". Empty when nothing can be made of it. */
const LATIN: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", қ: "q", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ў: "o", ф: "f", х: "x", ҳ: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya" };
export function handle(name: string): string {
  const parts = name.toLowerCase().split(/\s+/).map((p) => [...p].map((c) => LATIN[c] ?? c).join("").normalize("NFKD").replace(/[^a-z0-9]/g, "").replace(/^\d+/, "")).filter(Boolean), whole = parts.join("_");
  return whole.length <= 20 ? (whole.length < 4 ? "" : whole) : (parts[0] ?? "").slice(0, 20);
}
