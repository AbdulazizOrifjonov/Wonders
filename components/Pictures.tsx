"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { TopicWord } from "@/content/topics";
import type { Ui } from "@/lib/ui";
import { meaning } from "@/lib/useWords";
import { Pic } from "./Art";
import { Find } from "./Find";
import { Icon } from "./Icon";
import { SaveWord } from "./SaveWord";
import { Sheet } from "./Sheet";
import { Speak } from "./Speak";

type Text = { t: Ui; none: string; locale: "uz" | "ru" | "en" };
const say = (w: TopicWord, locale: string) => (locale === "en" ? `${w.uz}, ${w.ru}` : meaning(w, locale));

export function PictureGroups({ groups, t, none, locale }: Text & { groups: { id: string; title: string; words: TopicWord[] }[] }) {
  const [q, setQ] = useState("");
  const ask = q.trim().toLowerCase(), hits = ask ? groups.flatMap((g) => g.words).filter((w) => [w.en, w.uz, w.ru].some((x) => x.toLowerCase().includes(ask))) : [];
  return (
    <>
      <div className="mx-auto max-w-3xl"><Find value={q} set={setQ} label={t.findPicture} /></div>
      {ask ? hits.length ? <PictureGrid key={ask} words={hits} t={t} none={none} locale={locale} /> : <p className="py-10 text-center text-soft">{none}</p>
        : <ul className="grid gap-3 sm:gap-5 md:grid-cols-2">{groups.map((g, i) => (
          <li key={g.id} className={i < 4 ? "rise" : "later"} style={{ "--i": i } as React.CSSProperties}><Link href={`/pictures/${g.id}`} className="tile tap group block p-5"><span className="flex items-center justify-between gap-3"><b className="text-xl font-semibold">{g.title}</b><span className="round transition-transform group-hover:translate-x-1"><Icon name="arrow-right" className="size-5" /></span></span>
            <span className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">{g.words.slice(0, 4).map((w, n) => <span key={w.en} className="grid aspect-square place-items-center rounded-2xl bg-tint transition-transform duration-500 ease-out group-hover:-translate-y-1.5" style={{ transitionDelay: `${n * 45}ms` }}><Pic icon={w.icon} className="size-3/4" /></span>)}</span></Link></li>))}</ul>}
    </>
  );
}

export function PictureGrid({ words, t, locale }: Text & { words: TopicWord[] }) {
  const [at, setAt] = useState<number | null>(null);
  const [last, setLast] = useState(0); // keeps the picture in place while the sheet closes
  const open = at !== null, w = words[last];
  const show = (i: number) => { const next = (i + words.length) % words.length; setAt(next); setLast(next); };
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") show(last + 1); if (e.key === "ArrowLeft") show(last - 1); };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{words.map((x, i) => <li key={x.en} className="rise" style={{ "--i": Math.min(i, 14) } as React.CSSProperties}><button type="button" onClick={() => show(i)} className="tile tap flex w-full flex-col items-center gap-3 p-4 sm:p-5"><Pic icon={x.icon} className="size-24 sm:size-28" /><b className="text-lg font-semibold">{x.en}</b></button></li>)}</ul>
      <Sheet open={open} onClose={() => setAt(null)} title={`${last + 1} / ${words.length}`} close={t.close}>
        <div className="flex items-center gap-2"><button type="button" aria-label={t.prev} onClick={() => show(last - 1)} className="round"><Icon name="caret-left" /></button><div key={last} className="pop grid flex-1 place-items-center"><Pic icon={w.icon} className="size-48 sm:size-60" /></div><button type="button" aria-label={t.next} onClick={() => show(last + 1)} className="round"><Icon name="caret-right" /></button></div>
        <div key={`t${last}`} className="rise mt-4 text-center"><b className="font-display text-3xl font-bold">{w.en}</b><p className="mt-1 text-xl text-soft">{say(w, locale)}</p>
          <div className="mt-5 flex justify-center gap-3"><Speak text={w.en} label={t.listen2} /><SaveWord word={{ word: w.en, uz: w.uz, ru: w.ru }} save={t.save} saved={t.saved} /><Link href={`/word/${encodeURIComponent(w.en)}`} className="btn min-h-0 py-2">{t.open}</Link></div></div>
      </Sheet>
    </>
  );
}
