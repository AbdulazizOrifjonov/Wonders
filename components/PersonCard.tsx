"use client";
import type { Card, Person } from "@/lib/players";
import { BADGES, titleOf } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { isAi } from "@/lib/useBotDuel";
import { photoOf } from "@/lib/useMe";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";

/** Without a sign for so long, somebody is no longer in the app (lib/players.ts knows the same number). */
const HERE = 270_000;
export const seenText = (ago: number, t: Ui) => { const m = Math.max(2, Math.round(ago / 60_000)); return ago < HERE ? t.hereNow : m < 60 ? t.hereMin.replace("{n}", String(m)) : m < 1440 ? t.hereHour.replace("{n}", String(Math.round(m / 60))) : t.hereDay.replace("{n}", String(Math.round(m / 1440))); };
export const isHere = (ago: number) => ago < HERE;
export const nameOf = (p: Person) => p.card.name || `@${p.user}`;
/** Level and title in one pill. */
export const Rank = ({ level, t, className = "" }: { level: number; t: Ui; className?: string }) => <span className={`inline-flex items-center gap-1.5 rounded-2xl bg-tint px-3 py-1 text-sm leading-snug font-semibold text-blue max-sm:px-2.5 max-sm:text-[.8rem] ${className}`}><Icon name="sparkle" className="size-4" />{t.levelN.replace("{n}", String(level))} · {t[`title_${titleOf(level)}` as "title_0"]}</span>;

/** The profile of a learner as others see it. */
export function PersonCard({ person, ago, t, children }: { person: Person; ago: number; t: Ui; children?: React.ReactNode }) {
  const c: Card = person.card, ai = isAi(person.user), here = !ai && isHere(ago), top = Math.max(1, ...c.week), done = BADGES.filter(([id]) => c.badges.includes(id)).slice(-4).reverse(), sum = c.week.reduce((a, b) => a + b, 0);
  return (
    <article className="tile rise p-5 sm:p-6">
      <div className="flex items-center gap-4"><Avatar photo={photoOf(person)} look={c.look} here={ai ? undefined : here} className="size-22 sm:size-26" />
        <div className="min-w-0 flex-1"><h2 className="truncate text-xl font-bold sm:text-2xl">{nameOf(person)}</h2>{c.name && <p className="truncate text-soft">@{person.user}</p>}<p className={`mt-0.5 text-sm font-medium ${here ? "text-good" : "text-soft"}`}>{ai ? t.aiPlayer : seenText(ago, t)}</p></div></div>
      <p className="mt-4"><Rank level={c.level} t={t} /></p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">{([["flame", c.streak, t.statStreak], ["book", c.learned, t.statLearned], ["trophy", c.games ? `${c.won}/${c.games}` : 0, t.statWon]] as const).map(([art, value, name]) => <div key={art} className="flex flex-col-reverse items-center rounded-2xl bg-tint/60 px-1 pt-2 pb-3"><dt className="text-xs leading-tight text-soft">{name}</dt><dd className="flex flex-col items-center text-xl font-bold"><Art name={art} className="size-10" />{value}</dd></div>)}</dl>
      <div className="mt-4 flex items-end justify-between gap-4"><p className="text-sm text-soft"><b className="block font-semibold text-ink">{t.statWeek.replace("{n}", String(sum))}</b>{t.statDays.replace("{n}", String(c.days))}</p>
        <ul aria-hidden className="flex h-12 items-end gap-1">{c.week.map((n, i) => <li key={i} className={`grow-y w-3 rounded-t-[3px] ${n ? "bg-fill dark:bg-sky" : "bg-line"}`} style={{ height: n ? `${Math.max(12, (n / top) * 100)}%` : 3, "--i": i } as React.CSSProperties} />)}</ul></div>
      {done.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{done.map(([id, art]) => <li key={id} className="flex items-center gap-1.5 rounded-full border border-line py-1 pr-3 pl-1.5 text-sm font-medium"><Art name={art} className="size-7" />{t[`badge_${id}`]}</li>)}</ul>}
      {children && <div className="mt-5">{children}</div>}
    </article>
  );
}
