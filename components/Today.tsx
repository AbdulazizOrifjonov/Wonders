"use client";
import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/text";
import { Icon } from "./Icon";
import { Speak } from "./Speak";
import { WordLink } from "./WordLink";

type Day = { day: number; word: string; uz: string[]; ru: string[]; example: string };
const never = () => () => {}, today = () => Math.floor(Date.now() / 86_400_000);
/** The word of the day. The page may have been made days ago, so the browser takes the word of today from those that came with it. */
export function Today({ days, title, label, locale, turn }: { days: Day[]; title: string; label: string; locale: Lang; turn: number }) {
  const now = useSyncExternalStore(never, today, () => days[0].day), w = days.find((d) => d.day === now) ?? days[now % days.length], sub = (locale === "ru" ? w.ru : w.uz).join(", ");
  return (
    <section className="tile rise relative p-6 sm:p-8" style={{ "--i": turn } as React.CSSProperties}>
      <h2 className="flex items-center gap-2 text-soft"><Icon name="sparkle" className="size-5 text-blue" />{title}</h2>
      <p className="mt-3 flex flex-wrap items-center gap-4"><WordLink word={w.word} sub={sub} className="font-display text-3xl font-bold break-all hover:text-blue sm:text-4xl">{w.word}</WordLink><Speak text={w.word} label={label} /></p>
      <p className="mt-2 text-xl">{sub}</p>
      {w.example && <p className="mt-3 text-soft">{w.example}</p>}</section>
  );
}
