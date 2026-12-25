"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Person, Ranking } from "@/lib/players";
import { befriend } from "@/lib/progress";
import { levelOf } from "@/lib/stars";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { find, photoOf, ranking, useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { fill, turn } from "./Arena";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { Fights } from "./Fights";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { isHere, nameOf, seenText } from "./PersonCard";
import { why } from "./UserName";

/** The ranking, the friends and the games of a learner. */
export function BattlePeople({ t, back }: { t: Ui; back: string }) {
  const asked = useAsked(), tab = (["friends", "games"] as const).find((x) => x === asked?.get("tab")) ?? "top", tabs = [["top", t.ranking], ["friends", t.friends], ["games", t.games]] as const, at = tabs.findIndex(([x]) => x === tab);
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title={tabs[at][1]} art={({ top: "trophy", friends: "links", games: "battle" } as const)[tab]} back="/battle" backLabel={back} />
      <nav className="relative mb-6 grid grid-cols-3 rounded-2xl border-[1.5px] border-line bg-card p-1.5"><span aria-hidden className="absolute inset-y-1.5 left-1.5 w-[calc((100%-.75rem)/3)] rounded-xl bg-fill transition-transform duration-300 ease-out" style={{ transform: `translateX(${at * 100}%)` }} />{tabs.map(([x, label]) => <Link key={x} href={`/battle/people?tab=${x}`} replace scroll={false} aria-current={x === tab ? "page" : undefined} className={`relative flex min-h-11 items-center justify-center rounded-xl font-semibold transition-colors ${x === tab ? "text-white" : "text-soft hover:text-ink"}`}>{label}</Link>)}</nav>
      {asked && (tab === "top" ? <Top t={t} /> : tab === "friends" ? <Friends t={t} /> : <Games t={t} />)}
    </div>
  );
}
const Empty = ({ art, text, children }: { art: "trophy" | "links" | "battle"; text: string; children?: React.ReactNode }) => <div className="rise py-8 text-center"><Art name={art} className="float mx-auto size-36" /><p className="mx-auto mt-5 max-w-sm text-lg text-balance text-soft">{text}</p>{children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}</div>;

function Top({ t }: { t: Ui }) {
  const me = useMe(), [got, setGot] = useState<Ranking | string | null>(null), [run, again] = useState(0);
  useEffect(() => { let gone = false; void ranking().then((r) => { if (!gone) setGot(r); }); return () => { gone = true; }; }, [me.user, run]);
  if (!got) return <div className="grid min-h-60 place-items-center"><Art name="trophy" className="float size-32" /></div>;
  if (typeof got === "string") return <Empty art="trophy" text={why(got, t)}><button type="button" className="btn" onClick={() => { setGot(null); again(run + 1); }}>{t.again}</button></Empty>;
  if (!got.top.length) return <Empty art="trophy" text={t.rankEmpty}><Link href="/battle" className="btn">{t.playNow}</Link></Empty>;
  const medal = ["bg-[#f3c64b] text-[#4a3200]", "bg-[#c6d3ea] text-[#22304f]", "bg-[#dfa070] text-[#46210a]"];
  return (
    <>
      <p className="tile rise mb-4 flex items-center gap-3 p-4 font-medium"><Art name={got.place ? "trophy" : "target"} className="size-12 shrink-0" /><span className="flex-1 text-pretty">{got.place ? fill(t.rankYou, got.place) : t.rankNone}</span></p>
      <ol className="space-y-2.5">{got.top.map((x, i) => { const mine = x.user === me.user; return (
        <li key={x.user} className={i > 12 ? "later [contain-intrinsic-size:auto_4.75rem]" : "rise"} style={turn(Math.min(i, 6))}><Link href={mine ? "/profile" : `/battle?go=friend&to=${x.user}`} className={`tile tap flex items-center gap-3 p-3 pr-4 ${mine ? "border-sky bg-tint" : ""}`}><span className={`grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-1.5 font-bold tabular-nums ${medal[i] ?? "text-soft"}`}>{i + 1}</span><Avatar photo={mine ? me.photo : photoOf(x)} look={x.look} frame={x.frame} className="size-12" />
          <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{x.name || `@${x.user}`}</b>{x.name && <span className="block truncate text-sm text-soft">@{x.user}</span>}</span><span className="text-right"><b className="block font-bold tabular-nums">{fill("{n}", x.words)}</b><span className="text-sm text-soft">{levelOf(x.words)}</span></span></Link></li>); })}</ol>
      <p className="mt-5 text-center text-sm text-balance text-soft">{t.rankLead}</p>
    </>
  );
}

function Friends({ t }: { t: Ui }) {
  const { friends } = useProgress(), [cards, setCards] = useState<Record<string, (Person & { now: number }) | string>>({}), list = friends.join();
  useEffect(() => { // a few at a time
    let gone = false; const wait = friends.slice(0, 40), next = async (): Promise<void> => { const user = wait.shift(); if (!user || gone) return; const got = await find(user); if (!gone) setCards((c) => ({ ...c, [user]: got })); return next(); };
    void Promise.all([next(), next(), next()]); return () => { gone = true; };
  }, [list]); // eslint-disable-line react-hooks/exhaustive-deps
  const add = <Link href="/battle?go=friend" className="btn"><Icon name="magnifying-glass" className="size-5" />{t.friendFind}</Link>;
  if (!friends.length) return <Empty art="links" text={t.friendsNone}>{add}</Empty>;
  return (
    <>
      <ul className="space-y-3">{friends.map((user, i) => { const x = cards[user], card = typeof x === "object" ? x : null, ago = card ? card.now - card.seen : 0; return (
        <li key={user} className="tile rise flex items-center gap-1 p-3" style={turn(i)}><Link href={`/battle?go=friend&to=${user}`} className="flex min-w-0 flex-1 items-center gap-3"><Avatar photo={card && photoOf(card)} look={card?.card.look ?? "person"} frame={card?.card.frame} here={card ? isHere(ago) : undefined} className="size-13" />
          <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{card ? nameOf(card) : `@${user}`}</b><span className={`block truncate text-sm ${card && isHere(ago) ? "font-medium text-good" : "text-soft"}`}>{card ? seenText(ago, t) : x ? why(x as string, t) : "…"}</span></span>{!!card?.card.rated && <span className="text-sm font-semibold text-blue tabular-nums">{levelOf(card.card.words)}</span>}</Link>
          <button type="button" aria-label={`${t.friendDrop}: @${user}`} title={t.friendDrop} onClick={() => update((p) => befriend(p, user))} className="round bg-transparent text-soft hover:bg-tint"><Icon name="x" className="size-5" /></button></li>); })}</ul>
      <div className="mt-5 text-center">{add}</div>
    </>
  );
}

function Games({ t }: { t: Ui }) {
  const p = useProgress();
  if (!p.fights.length || !p.games) return <Empty art="battle" text={t.gamesNone}><Link href="/battle" className="btn">{t.playNow}</Link></Empty>;
  return <><dl className="tile rise mb-4 grid grid-cols-3 divide-x divide-line py-4 text-center">{([[t.games, p.games], [t.wonIt, p.won], [`${t.wonIt}, %`, Math.round((p.won / p.games) * 100)]] as const).map(([label, value]) => <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-soft">{label}</dt><dd className="text-2xl font-bold tabular-nums">{value}</dd></div>)}</dl><Fights list={p.fights} t={t} /></>;
}
