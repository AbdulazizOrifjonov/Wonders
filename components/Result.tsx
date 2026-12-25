"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { State, Who } from "@/lib/arena";
import type { View } from "@/lib/duel";
import { addGroup, battled, befriend, toggleInGroup } from "@/lib/progress";
import { levelOf, SURE } from "@/lib/stars";
import type { Ui } from "@/lib/ui";
import { BOT } from "@/lib/useBotDuel";
import { battle, follow } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { meaning } from "@/lib/useWords";
import { Bar, Face, fill, turn } from "./Arena";
import { Art } from "./Art";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { nameOf } from "./PersonCard";
import { Speak } from "./Speak";
import { why } from "./UserName";

const SPARK = "M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10";
/** A battle that is over: who won, what it brought, and which words are worth another look. */
export function Result({ view, s, again, t, locale }: { view: View; s: State; again?: () => void; t: Ui; locale: string }) {
  const me = view.me as Who, rival = (1 - me) as Who, them = view.people[rival]!, bot = them.user === BOT, won = s.winner === me, even = s.winner === null, router = useRouter(), p = useProgress(), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const played = view.asks?.slice(0, s.firsts.length) ?? [], known = !!view.asks && played.every((_, i) => view.right[i] >= 0), group = t.battle, by = Math.abs(s.score[me] - s.score[rival]);
  const words = known ? played.map((a, i) => ({ word: a.word, ...a.options[view.right[i]], right: !!view.sides[me]!.picks.find((x) => x[0] === i)?.[2], first: s.firsts[i] })) : [], missed = words.filter((w) => !w.right), good = words.filter((w) => w.right), kept = new Set(p.groups.find((g) => g.name === group)?.words.map((w) => w.word)), left = missed.filter((w) => !kept.has(w.word));
  useEffect(() => { if (!known) return; update((x) => battled(x, { id: view.id, user: them.user, name: nameOf(them), look: them.card.look, photo: them.photo, mine: s.score[me], theirs: s.score[rival], won, at: Date.now(), how: bot ? "bot" : view.random ? "random" : "friend" }, words.map(({ word, right }) => ({ word, right })), view.level)); follow(true); }, [known, view.id]); // eslint-disable-line react-hooks/exhaustive-deps -- a battle that is over does not change
  const rematch = async () => { if (again) return again(); setBusy(true); const got = await battle<View>("make", { to: them.user, count: view.count, level: view.level }); if (typeof got === "string") { setBusy(false); return setError(got); } router.push(`/battle?id=${got.id}`); };
  const save = (list: typeof words) => update((x) => list.reduce((q, w) => toggleInGroup(q, group, { word: w.word, uz: w.uz, ru: w.ru }), addGroup(x, group)));
  const time = (who: Who) => fill(t.secs, (view.sides[who]!.picks.reduce((n, x) => n + x[3], 0) / 1000).toFixed(1).replace(".", locale === "en" ? "." : ",")), fight = p.fights.find((f) => f.id === view.id), from = fight?.from ?? p.arena.words, to = fight?.to ?? from, friend = p.friends.includes(them.user), share = words.length ? good.length / words.length : 0;
  const line = (w: (typeof words)[number]) => <li key={w.word} className="flex items-center gap-2 py-2.5"><Speak text={w.word} label={t.listen2} /><span className="min-w-0 flex-1 pl-1"><b lang="en" className="font-semibold break-words">{w.word}</b><span className="block text-sm text-soft">{meaning(w, locale)}</span></span>{w.first !== null && <Face person={view.people[w.first]!} className="size-8" />}<button type="button" aria-pressed={kept.has(w.word)} aria-label={`${kept.has(w.word) ? t.saved : t.save}: ${w.word}`} onClick={() => save([w])} className={`round ${kept.has(w.word) ? "bg-fill text-white" : ""}`}><Icon name={kept.has(w.word) ? "check" : "plus"} className="size-5" /></button></li>;
  return (
    <>
      <Link href="/battle" aria-label={t.close} className="round fixed top-[calc(.75rem+var(--up))] right-3 z-20 size-10 bg-white/15 text-white hover:bg-white/25"><Icon name="x" className="size-5" /></Link>
      <div className="my-auto pt-4 pb-6 text-center">
        <div className="relative mx-auto w-fit">{won && Array.from({ length: 14 }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className={`burst size-7 ${i % 2 ? "fill-sky" : "fill-white"}`} style={{ "--a": `${i * 26}deg` } as React.CSSProperties}><path d={SPARK} /></svg>)}<Art name={won ? "trophy" : even ? "links" : "battle"} className="pop size-36 sm:size-44" /></div>
        <h1 role="status" className="rise mt-2 text-3xl font-bold text-balance sm:text-4xl">{even ? t.even : won ? t.youWon : fill(t.youLost, nameOf(them))}</h1>
        <p className="mt-1.5 text-white/85 text-balance">{s.gone !== null ? (s.gone === me ? t.youGone : fill(t.hasGone, nameOf(them))) : even || !by ? t.evenBy : fill(won ? t.winBy : t.loseBy, by, { name: nameOf(them) })}</p>
        <div className="rise mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-3xl bg-white/12 p-4" style={turn(2)}>{([me, rival] as const).map((who, k) => <div key={who} className={`min-w-0 ${k ? "order-3" : ""}`}><Face person={view.people[who]!} className="mx-auto size-18" /><b className="mt-2 line-clamp-2 leading-tight font-semibold break-words">{nameOf(view.people[who]!)}</b><span className="text-sm text-white/80 tabular-nums">{time(who)}</span></div>)}<p className="order-2 px-1 text-5xl font-bold tabular-nums"><Count to={s.score[me]} /> : <Count to={s.score[rival]} /></p></div>
        {!!fight?.count && <>
          <div className="mt-3 grid grid-cols-2 gap-3">{([["target", to - from, t.sizeTitle.toLowerCase()], ["star", fight.stars ?? 0, t.starsGot]] as const).map(([art, n, label], i) => <div key={art} className="rise flex items-center gap-2.5 rounded-3xl bg-white/12 p-3 text-left" style={turn(i + 3)}><Art name={art} className="size-12 shrink-0" /><p className="min-w-0"><b className="block text-2xl leading-tight font-bold">{n < 0 ? "−" : "+"}<Count to={Math.abs(n)} /></b><span className="block text-sm leading-tight text-white/85">{label}</span></p></div>)}</div>
          <section className="mt-3 rounded-3xl bg-card p-5 text-left text-ink sm:p-6"><h2 className="text-lg font-semibold">{t.yourResult}</h2>
            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">{([[t.before, from], [t.after, to]] as const).map(([label, n], k) => <div key={label} className={`rounded-2xl px-2 py-3 ${k ? "order-3 bg-tint" : "border border-line"}`}><span className="block text-sm text-soft">{label}</span><b className="block text-2xl font-bold tabular-nums"><Count to={n} /></b><span className={`text-sm font-semibold ${k ? "text-blue" : "text-soft"}`}>{levelOf(n)}</span></div>)}<Icon name="arrow-right" className="order-2 size-6 text-blue" /></div>
            {p.arena.rated < SURE && <div className="mt-4"><p className="mb-2 flex justify-between text-sm font-medium"><span>{t.fixing}</span><span className="tabular-nums">{p.arena.rated}/{SURE}</span></p><Bar share={p.arena.rated / SURE} /><p className="mt-2 text-sm text-soft">{t.sureFast}</p></div>}
            <dl className="mt-4 grid grid-cols-3 divide-x divide-line text-center">{([[t.rightN, `${good.length}/${words.length}`], [t.exact, `${Math.round(share * 100)}%`], [t.timeN, time(me)]] as const).map(([label, value]) => <div key={label} className="flex flex-col-reverse px-1"><dt className="text-sm text-soft">{label}</dt><dd className="text-xl font-bold tabular-nums">{value}</dd></div>)}</dl></section></>}
        {error && <p role="alert" className="mt-3 font-medium">{why(error, t)}</p>}
        {words.length > 0 && <section className="mt-3 rounded-3xl bg-card p-5 text-left text-ink sm:p-6">
          {missed.length > 0 && <><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{t.wrongWords}</h2>{left.length > 1 && <button type="button" className="chip min-h-9 text-sm" onClick={() => save(left)}><Icon name="bookmark-simple" className="size-4" />{fill(t.missedSave, left.length)}</button>}</div>
            {!left.length && <p role="status" className="mt-1 text-sm text-good">{fill(t.savedTo, group)}</p>}<ul className="mt-2 divide-y divide-line">{missed.map(line)}</ul></>}
          {good.length > 0 && <details open={!missed.length} className={missed.length ? "mt-3 border-t border-line pt-3" : ""}><summary className="flex min-h-10 items-center gap-2 font-semibold"><Icon name="caret-right" className="chevron size-4 text-blue" />{t.rightWords} ({good.length})</summary><ul className="divide-y divide-line">{good.map(line)}</ul></details>}</section>}
      </div>
      <div className="sticky bottom-0 z-10 -mx-1 bg-linear-to-t from-[#061a4d] from-85% to-transparent px-1 pt-6 pb-[max(.75rem,var(--down))]"><div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => void rematch()} className="btn min-w-0 flex-1 border-white/20 bg-white/15 px-3 hover:bg-white/25"><Icon name="arrows-clockwise" className="size-5" />{t.revenge}</button>
        {!bot && <button type="button" aria-pressed={friend} onClick={() => update((x) => befriend(x, them.user))} className="btn min-w-0 flex-1 border-white/20 bg-white/15 px-3 leading-tight hover:bg-white/25"><Icon name={friend ? "check" : "plus"} className="size-5" />{friend ? t.isFriend : t.addFriend}</button>}
      </div><Link href={view.random || bot ? `/battle?go=random&n=${view.count}&l=${view.level}` : "/battle"} className="btn mt-2 min-h-14 w-full border-sky bg-white text-lg text-deep hover:bg-tint"><Icon name="play" className="size-5" />{t.newGame}</Link></div>
    </>
  );
}
