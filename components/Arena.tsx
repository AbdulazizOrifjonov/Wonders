"use client";
import Link from "next/link";
import { COUNTS, LEVELS, MAX, MIN } from "@/lib/arena";
import type { Person } from "@/lib/players";
import { money } from "@/lib/plans";
import { levelOf, take, type PrizeId } from "@/lib/stars";
import type { Ui } from "@/lib/ui";
import { photoOf, useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { chime } from "@/lib/voice";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { Count } from "./Count";

// Small parts that the pages of Word Battle share.
export const fill = (text: string, n: string | number, more: Record<string, string> = {}) => Object.entries(more).reduce((x, [k, v]) => x.replace(`{${k}}`, v), text).replace("{n}", typeof n === "number" ? money(n) : n);
/** "2,4 s" */
export const seconds = (ms: number, t: Ui, locale: string) => fill(t.secs, (ms / 1000).toFixed(1).replace(".", locale === "en" ? "." : ","));
export const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** Somebody's picture with the frame they wear; one's own comes from this phone. */
export function Face({ person, className, here }: { person: Pick<Person, "user" | "photo" | "card">; className?: string; here?: boolean }) {
  const me = useMe(); return <Avatar photo={person.user === (me.user ?? "") ? me.photo : photoOf(person)} look={person.card.look} frame={person.card.frame} here={here} className={className} />;
}
/** How many stars there are; a press opens the page where they are spent. */
export function StarPill({ label }: { label: string }) {
  const { arena } = useProgress();
  return <Link href="/battle/stars" className="tile tap flex shrink-0 items-center gap-1.5 rounded-full py-1.5 pr-4 pl-2 text-lg font-bold"><Art name="star" className="size-8" /><Count to={arena.stars} /><span className="sr-only">{label}</span></Link>;
}
export const Gift = ({ n, className = "" }: { n: number; className?: string }) => <span className={`inline-flex items-center gap-1 font-bold whitespace-nowrap tabular-nums ${className}`}><Art name="star" className="size-6" />+{n}</span>;
/** Takes a prize that is ready. */
export const Take = ({ id, stars, label, className = "" }: { id: PrizeId; stars: number; label: string; className?: string }) => <button type="button" onClick={() => { update((p) => ({ ...p, arena: take(p.arena, id, Date.now()) })); chime(true); }} className={`btn pop min-h-11 shrink-0 px-4 ${className}`}>{label}<span className="inline-flex items-center gap-0.5"><Art name="star" className="size-5" />+{stars}</span></button>;
export const Bar = ({ share, className = "h-2.5", light = false }: { share: number; className?: string; light?: boolean }) => <span className={`block overflow-hidden rounded-full ${light ? "bg-white/20" : "bg-tint"} ${className}`}>{share > 0 && <span className={`grow-x block h-full rounded-full transition-[width] duration-700 ${light ? "bg-white" : "bg-fill dark:bg-sky"}`} style={{ width: `${Math.max(3, Math.min(1, share) * 100)}%` }} />}</span>;
/** "A2 · Elementary" */
export const levelName = (words: number, t: Ui) => { const l = levelOf(words); return l === "Pre-A1" ? l : `${l} · ${t[`lvl_${l}`]}`; };

/** How many words, and which. The choice is remembered for the next game. */
export function Rules({ t }: { t: Ui }) {
  const { count, level } = useProgress().arena, set = (more: { count?: number; level?: string }) => update((p) => ({ ...p, arena: { ...p.arena, ...more } }));
  return (
    <>
      <fieldset><legend className="mb-2 flex w-full items-baseline justify-between font-medium">{t.howMany}<b className="text-2xl font-bold text-blue tabular-nums">{count}</b></legend>
        <input type="range" aria-label={t.howMany} min={MIN} max={MAX} step={5} value={count} onChange={(e) => set({ count: Number(e.target.value) })} className="h-8 w-full accent-fill" />
        <div className="mt-1 grid grid-cols-5 gap-2">{COUNTS.map((n) => <button key={n} type="button" aria-pressed={count === n} onClick={() => set({ count: n })} className="chip justify-center px-0">{n}</button>)}</div></fieldset>
      <fieldset className="mt-5"><legend className="mb-2 font-medium">{t.howHard}</legend><div className="flex flex-wrap gap-2">{["mix", ...LEVELS].map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => set({ level: l })} className="chip justify-center">{l === "mix" ? t.mixed : l}</button>)}</div></fieldset>
    </>
  );
}
