"use client";
import Link from "next/link";
import { useState } from "react";
import { written } from "@/lib/day";
import type { Locale } from "@/lib/i18n";
import type { News } from "@/lib/news";
import type { Ui } from "@/lib/ui";
import { fresh, newsPhoto, shut, useNews } from "@/lib/useNews";
import { Icon } from "./Icon";

const GO = "btn mt-4";
/** A page of the site opens here, another address beside it. */
const Go = ({ to, text }: { to: string; text: string }) => (to.startsWith("/") ? <Link href={to} className={GO}>{text}<Icon name="arrow-right" className="size-5" /></Link> : <a href={to} target="_blank" rel="noopener noreferrer" className={GO}>{text}<Icon name="arrow-right" className="size-5" /></a>);

export function NewsItem({ n, t, locale, children }: { n: News; t: Pick<Ui, "newsGo">; locale: Locale; children?: React.ReactNode }) {
  const photo = newsPhoto(n);
  return <article className="tile overflow-hidden">{photo && <img src={photo} alt="" loading="lazy" className="max-h-96 w-full object-cover" />}<div className="p-5 sm:p-6"><p className="text-sm text-soft" suppressHydrationWarning>{written(n.at, locale, true)}</p><h2 className="mt-1 text-xl font-semibold break-words text-balance">{n.title}</h2>{n.text && <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{n.text}</p>}{n.link && <Go to={n.link} text={t.newsGo} />}{children}</div></article>;
}
export function NewsList({ t, locale }: { t: Ui; locale: Locale }) {
  const all = useNews();
  return !all ? <p role="status" className="text-center text-soft">{t.newsLoad}</p> : all === "net" || !all.length ? <p className="tile mx-auto max-w-xl p-6 text-center text-soft">{all === "net" ? t.noNet : t.newsNone}</p> : <ul className="mx-auto max-w-2xl space-y-4">{all.map((n, i) => <li key={n.id} className="rise" style={{ "--i": Math.min(i, 6) } as React.CSSProperties}><NewsItem n={n} t={t} locale={locale} /></li>)}</ul>;
}
/** On the front page: the newest one, until it is put away. */
export function NewsCard({ t }: { t: Pick<Ui, "news" | "newsClose"> }) {
  const all = useNews(), [gone, setGone] = useState(""), n = Array.isArray(all) ? fresh(all) : undefined; if (!n || gone === n.id) return null; const photo = newsPhoto(n);
  return (
    <section aria-label={t.news} className="tile rise mb-4 flex items-center gap-1 pr-2">
      <Link href="/news" onClick={() => shut(n)} className="flex min-w-0 flex-1 items-center gap-4 p-3.5">{photo ? <img src={photo} alt="" className="size-14 shrink-0 rounded-2xl object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-tint"><Icon name="megaphone" className="size-8 text-blue" /></span>}
        <span className="min-w-0"><span className="block text-sm font-medium text-blue">{t.news}</span><b className="line-clamp-2 leading-tight font-semibold break-words">{n.title}</b></span></Link>
      <button type="button" aria-label={t.newsClose} onClick={() => { shut(n); setGone(n.id); }} className="grid size-11 shrink-0 place-items-center rounded-full text-soft hover:text-ink"><Icon name="x" className="size-5" /></button>
    </section>
  );
}
