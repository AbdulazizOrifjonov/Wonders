"use client";
import Link from "next/link";
import { useEffect } from "react";
import { written } from "@/lib/day";
import type { Locale } from "@/lib/i18n";
import type { Ui } from "@/lib/ui";
import { close, isMine, newsPhoto, opened, usePosts, type Post } from "@/lib/useNews";
import { Dot } from "./Dot";
import { Icon } from "./Icon";

const GO = "btn mt-4";
/** A page of the site opens here, another address beside it. */
const Go = ({ to, text }: { to: string; text: string }) => (to.startsWith("/") ? <Link href={to} className={GO}>{text}<Icon name="arrow-right" className="size-5" /></Link> : <a href={to} target="_blank" rel="noopener noreferrer" className={GO}>{text}<Icon name="arrow-right" className="size-5" /></a>);

export function NewsItem({ n, t, locale, children }: { n: Post; t: Pick<Ui, "newsGo" | "letter">; locale: Locale; children?: React.ReactNode }) {
  const photo = newsPhoto(n);
  return <article className="tile overflow-hidden">{photo && <img src={photo} alt="" loading="lazy" className="max-h-96 w-full object-cover" />}<div className="p-5 sm:p-6"><p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-soft" suppressHydrationWarning>{isMine(n) && <span className="flex items-center gap-1.5 font-semibold text-blue"><Icon name="envelope" className="size-5" />{t.letter}</span>}{written(n.at, locale, true)}</p><h2 className="mt-1 text-xl font-semibold break-words text-balance">{n.title}</h2>{n.text && <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{n.text}</p>}{n.link && <Go to={n.link} text={t.newsGo} />}{children}</div></article>;
}
export function NewsList({ t, locale }: { t: Ui; locale: Locale }) {
  const { all } = usePosts(); useEffect(opened, [all]);
  return !all ? <p role="status" className="text-center text-soft">{t.newsLoad}</p> : all === "net" || !all.length ? <p className="tile mx-auto max-w-xl p-6 text-center text-soft">{all === "net" ? t.noNet : t.newsNone}</p> : <ul className="mx-auto max-w-2xl space-y-4">{all.map((n, i) => <li key={n.id} className="rise" style={{ "--i": Math.min(i, 6) } as React.CSSProperties}><NewsItem n={n} t={t} locale={locale} /></li>)}</ul>;
}
/** On the front page: the newest one, until it is opened or put away. */
export function NewsCard({ t }: { t: Pick<Ui, "news" | "newsClose" | "letter"> }) {
  const n = usePosts().unread; if (!n) return null; const photo = newsPhoto(n), name = isMine(n) ? t.letter : t.news;
  return (
    <section aria-label={name} className="tile rise mb-4 flex items-center gap-1 pr-2">
      <Link href="/news" className="flex min-w-0 flex-1 items-center gap-4 p-3.5">{photo ? <img src={photo} alt="" className="size-14 shrink-0 rounded-2xl object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-tint"><Icon name={isMine(n) ? "envelope" : "megaphone"} className="size-8 text-blue" /></span>}
        <span className="min-w-0"><span className="block text-sm font-medium text-blue">{name}</span><b className="line-clamp-2 leading-tight font-semibold break-words">{n.title}</b></span></Link>
      <button type="button" aria-label={t.newsClose} onClick={() => close(n)} className="grid size-11 shrink-0 place-items-center rounded-full text-soft hover:text-ink"><Icon name="x" className="size-5" /></button>
    </section>
  );
}
/** In the profile, where the red point leads: something was written that is not read yet. */
export function PostCard({ t }: { t: Ui }) {
  const n = usePosts().unread; if (!n) return null; const own = isMine(n);
  return <Link href="/news" className="tile tap rise mt-7 flex items-center gap-4 p-4 pr-5"><span className="relative grid size-13 shrink-0 place-items-center rounded-2xl bg-tint"><Icon name={own ? "envelope" : "megaphone"} className="size-8 text-blue" /><Dot /></span><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{own ? t.letter : t.news}</b><span className="mt-0.5 line-clamp-2 text-sm break-words text-soft">{n.title}</span></span><Icon name="caret-right" className="size-5 text-soft" /></Link>;
}
