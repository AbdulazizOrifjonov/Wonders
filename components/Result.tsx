"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FAST, POINT, worth, type Pick, type State, type Who } from "@/lib/arena";
import type { View } from "@/lib/duel";
import { addGroup, battled, befriend, toggleInGroup } from "@/lib/progress";
import { levelOf, SURE } from "@/lib/stars";
import type { Ui } from "@/lib/ui";
import { isAi } from "@/lib/useBotDuel";
import { battle, follow } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { meaning } from "@/lib/useWords";
import { Bar, Face, fill, seconds, turn } from "./Arena";
import { Art } from "./Art";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { nameOf, PersonCard } from "./PersonCard";
import { Sheet } from "./Sheet";
import { Speak } from "./Speak";
import { why } from "./UserName";

const SPARK = "M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10", FEW = 10;
/** A battle that is over: who won and by what, how both of them answered every question, what it brought, and which words are worth another look. `done`: nothing can change any more. */
export function Result({ view, s, again, done, t, locale }: { view: View; s: State; again?: () => void; done: boolean; t: Ui; locale: string }) {
  const me = view.me as Who, rival = (1 - me) as Who, them = view.people[rival]!, ai = isAi(them.user), won = s.winner === me, even = s.winner === null, router = useRouter(), p = useProgress(), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [all, setAll] = useState(false), [card, setCard] = useState(false);
  const played = view.asks?.slice(0, s.firsts.length) ?? [], known = !!view.asks && played.every((_, i) => view.right[i] >= 0), group = t.battle, by = Math.abs(s.score[me] - s.score[rival]), cut = s.gone === me && !view.sides[me]!.left; // the connection was lost, nobody has left
  const picks = ([me, rival] as const).map((who) => new Map(view.sides[who]!.picks.map((x) => [x[0], x])));
  const words = known ? played.map((a, i) => ({ word: a.word, ...a.options[view.right[i]], i, mine: picks[0].get(i), theirs: picks[1].get(i), right: !!picks[0].get(i)?.[2] })) : [], missed = words.filter((w) => !w.right), good = words.filter((w) => w.right), kept = new Set(p.groups.find((g) => g.name === group)?.words.map((w) => w.word)), left = missed.filter((w) => !kept.has(w.word));
  useEffect(() => { if (!known || !done) return; update((x) => battled(x, { id: view.id, user: them.user, name: nameOf(them), look: them.card.look, photo: them.photo, mine: s.score[me], theirs: s.score[rival], won, at: Date.now(), how: ai ? "bot" : view.random ? "random" : "friend" }, words.filter((w) => !cut || w.mine).map((w) => ({ word: w.word, right: w.right, took: w.mine?.[3] })), view.level)); follow(true); }, [known, done, view.id]); // eslint-disable-line react-hooks/exhaustive-deps -- a battle that is over does not change
  const rematch = async () => { if (again) return again(); setBusy(true); const got = await battle<View>("make", { to: them.user, count: view.count, level: view.level }); if (typeof got === "string") { setBusy(false); return setError(got); } router.push(`/battle?id=${got.id}`); };
  const save = (list: typeof words) => update((x) => list.reduce((q, w) => toggleInGroup(q, group, { word: w.word, uz: w.uz, ru: w.ru }), addGroup(x, group)));
  const time = (who: Who) => { const x = view.sides[who]!.picks; return x.length ? x.reduce((n, y) => n + y[3], 0) / x.length : 0; }, fight = p.fights.find((f) => f.id === view.id), from = fight?.from ?? p.arena.words, to = fight?.to ?? from, friend = p.friends.includes(them.user), share = words.length ? good.length / words.length : 0;
  const line = (w: (typeof words)[number]) => <li key={w.i} className="flex items-center gap-2 py-2.5"><Speak text={w.word} label={t.listen2} /><span className="min-w-0 flex-1 pl-1"><b lang="en" className="font-semibold break-words">{w.word}</b><span className="block text-sm text-soft">{meaning(w, locale)}</span></span><button type="button" aria-pressed={kept.has(w.word)} aria-label={`${kept.has(w.word) ? t.saved : t.save}: ${w.word}`} onClick={() => save([w])} className={`round ${kept.has(w.word) ? "bg-fill text-white" : ""}`}><Icon name={kept.has(w.word) ? "check" : "plus"} className="size-5" /></button></li>;
  /** One answer: how long it took and what it brought. The quicker right one stands on a blue ground. */
  const cell = (pick: Pick | undefined, who: Who, i: number) => {
    const points = worth(s.firsts, who, i, !!pick?.[2]), quick = !!pick?.[2] && s.firsts[i] === who;
    return <td key={who} className="w-20 py-1.5 pl-1.5 align-middle sm:w-26">{pick ? <span className={`flex flex-col items-center rounded-xl py-1.5 leading-tight ${quick ? "bg-tint text-blue" : ""}`}><span className={`flex items-center gap-1 font-semibold tabular-nums ${pick[2] ? (quick ? "" : "text-good") : "text-bad"}`}><Icon name={pick[2] ? "check" : "x"} className="size-4" />{seconds(pick[3], t, locale)}</span><span className="text-xs tabular-nums">{points ? `+${points}` : 0}</span></span> : <span className="block text-center text-xs text-soft">{t.noAnswer}</span>}</td>;
  };
  const gain = !!fight?.count && <>
    <div className="mt-3 grid grid-cols-2 gap-3">{([["target", to - from, t.sizeTitle.toLowerCase()], ["star", fight.stars ?? 0, t.starsGot]] as const).map(([art, n, label], i) => <div key={art} className="rise flex items-center gap-2.5 rounded-3xl bg-white/12 p-3 text-left" style={turn(i + 3)}><Art name={art} className="size-12 shrink-0" /><p className="min-w-0"><b className="block text-2xl leading-tight font-bold">{n < 0 ? "−" : "+"}<Count to={Math.abs(n)} /></b><span className="block text-sm leading-tight text-white/85">{label}</span></p></div>)}</div>
    <section className="mt-3 rounded-3xl bg-card p-5 text-left text-ink sm:p-6"><h2 className="text-lg font-semibold">{t.yourResult}</h2>
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">{([[t.before, from], [t.after, to]] as const).map(([label, n], k) => <div key={label} className={`rounded-2xl px-2 py-3 ${k ? "order-3 bg-tint" : "border border-line"}`}><span className="block text-sm text-soft">{label}</span><b className="block text-2xl font-bold tabular-nums"><Count to={n} /></b><span className={`text-sm font-semibold ${k ? "text-blue" : "text-soft"}`}>{levelOf(n)}</span></div>)}<Icon name="arrow-right" className="order-2 size-6 text-blue" /></div>
      {p.arena.rated < SURE && <div className="mt-4"><p className="mb-2 flex justify-between text-sm font-medium"><span>{t.fixing}</span><span className="tabular-nums">{p.arena.rated}/{SURE}</span></p><Bar share={p.arena.rated / SURE} /><p className="mt-2 text-sm text-soft">{t.sureFast}</p></div>}
      <p className="mt-4 text-center text-soft">{t.exact}: <b className="font-bold text-ink tabular-nums">{Math.round(share * 100)}%</b></p></section></>;
  return (
    <>
      <Link href="/battle" aria-label={t.close} className="round fixed top-[calc(.75rem+var(--up))] right-3 z-20 size-10 bg-white/15 text-white hover:bg-white/25"><Icon name="x" className="size-5" /></Link>
      <div className="my-auto pt-4 pb-6 text-center">
        <div className="relative mx-auto w-fit">{won && Array.from({ length: 14 }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className={`burst size-7 ${i % 2 ? "fill-sky" : "fill-white"}`} style={{ "--a": `${i * 26}deg` } as React.CSSProperties}><path d={SPARK} /></svg>)}<Art name={won ? "trophy" : even ? "links" : "battle"} className="pop size-32 sm:size-40" /></div>
        <h1 role="status" className="rise mt-2 text-3xl font-bold text-balance sm:text-4xl">{even ? t.even : won ? t.youWon : fill(t.youLost, nameOf(them))}</h1>
        <p className="mt-1.5 text-white/85 text-balance">{s.gone !== null ? (cut ? t.youCut : s.gone === me ? t.youGone : fill(view.sides[rival]!.left ? t.hasGone : t.hasCut, nameOf(them))) : even || !by ? t.evenBy : fill(won ? t.winBy : t.loseBy, by, { name: nameOf(them) })}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">{([me, rival] as const).map((who, k) => { const first = s.winner === who, faster = s.firsts.filter((f) => f === who).length; return (
          <section key={who} aria-label={nameOf(view.people[who]!)} className={`rise flex min-w-0 flex-col items-center rounded-3xl p-3.5 sm:p-5 ${first ? "bg-white text-[#0a1b40]" : "bg-white/12"}`} style={turn(k + 1)}>
            {k ? <button type="button" aria-label={`${t.profile}: ${nameOf(them)}`} onClick={() => setCard(true)} className="tap rounded-full"><Face person={them} className="size-18" /></button> : <Face person={view.people[who]!} className="size-18" />}
            <b className="mt-2 line-clamp-2 leading-tight font-semibold break-words">{nameOf(view.people[who]!)}</b>{k === 1 && ai && <span className={`text-xs ${first ? "text-[#4d5f88]" : "text-white/80"}`}>{t.aiPlayer}</span>}
            <p className="mt-1.5 text-4xl leading-none font-bold tabular-nums"><Count to={s.score[who]} /></p><p className={`text-sm ${first ? "text-[#4d5f88]" : "text-white/80"}`}>{t.points}</p>
            <dl className={`mt-3 w-full space-y-1 border-t pt-3 text-sm ${first ? "border-[#0a1b40]/12" : "border-white/20"}`}>{([[t.foundOf, `${s.right[who]}/${s.firsts.length}`], [t.average, time(who) ? seconds(time(who), t, locale) : "–"], [t.quicker, String(faster)]] as const).map(([label, value]) => <div key={label} className="flex items-baseline justify-between gap-2 text-left"><dt className="min-w-0 leading-tight">{label}</dt><dd className="text-base font-bold whitespace-nowrap tabular-nums">{value}</dd></div>)}</dl></section>); })}</div>
        <p className="mt-3 text-sm text-white/85 text-balance">{fill(t.pointsHow, "", { a: String(POINT), b: String(FAST) })}</p>
        {error && <p role="alert" className="mt-3 font-medium">{why(error, t)}</p>}
        {words.length > 0 && <section className="mt-3 rounded-3xl bg-card p-4 text-left text-ink sm:p-6"><h2 className="px-1 text-lg font-semibold">{t.byQuestion}</h2>
          <table className="mt-1 w-full table-fixed"><thead><tr><th scope="col" className="text-left text-sm font-normal text-soft"><span className="sr-only">{t.theWords}</span></th>{([me, rival] as const).map((who) => <th key={who} scope="col" className="w-20 pb-1 pl-1.5 sm:w-26"><Face person={view.people[who]!} className="mx-auto size-9" /><span className="sr-only">{nameOf(view.people[who]!)}</span></th>)}</tr></thead>
            <tbody className="divide-y divide-line">{words.slice(0, all ? undefined : FEW).map((w) => <tr key={w.i}><th scope="row" className="py-2 pl-1 text-left align-middle font-normal"><b lang="en" className="font-semibold break-words">{w.word}</b><span className="block text-sm leading-tight break-words text-soft">{meaning(w, locale)}</span></th>{cell(w.mine, me, w.i)}{cell(w.theirs, rival, w.i)}</tr>)}</tbody></table>
          {words.length > FEW && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="mx-auto mt-2 block min-h-11 px-4 font-semibold text-blue">{all ? t.seeLess : `${t.seeAll} (${words.length})`}</button>}</section>}
        {gain}
        {words.length > 0 && <section className="mt-3 rounded-3xl bg-card p-5 text-left text-ink sm:p-6">
          {missed.length > 0 && <><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{t.wrongWords}</h2>{left.length > 1 && <button type="button" className="chip min-h-9 text-sm" onClick={() => save(left)}><Icon name="bookmark-simple" className="size-4" />{fill(t.missedSave, left.length)}</button>}</div>
            {!left.length && <p role="status" className="mt-1 text-sm text-good">{fill(t.savedTo, group)}</p>}<ul className="mt-2 divide-y divide-line">{missed.map(line)}</ul></>}
          {good.length > 0 && <details open={!missed.length} className={missed.length ? "mt-3 border-t border-line pt-3" : ""}><summary className="flex min-h-10 items-center gap-2 font-semibold"><Icon name="caret-right" className="chevron size-4 text-blue" />{t.rightWords} ({good.length})</summary><ul className="divide-y divide-line">{good.map(line)}</ul></details>}</section>}
      </div>
      <div className="sticky bottom-0 z-10 -mx-1 bg-linear-to-t from-[#061a4d] from-85% to-transparent px-1 pt-6 pb-[max(.75rem,var(--down))]"><div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => void rematch()} className="btn min-w-0 flex-1 border-white/20 bg-white/15 px-3 hover:bg-white/25"><Icon name="arrows-clockwise" className="size-5" />{t.revenge}</button>
        {!ai && <button type="button" aria-pressed={friend} onClick={() => update((x) => befriend(x, them.user))} className="btn min-w-0 flex-1 border-white/20 bg-white/15 px-3 leading-tight hover:bg-white/25"><Icon name={friend ? "check" : "plus"} className="size-5" />{friend ? t.isFriend : t.addFriend}</button>}
      </div><Link href={view.random || ai ? `/battle?go=random&n=${view.count}&l=${view.level}` : "/battle"} className="btn mt-2 min-h-14 w-full border-sky bg-white text-lg text-deep hover:bg-tint"><Icon name="play" className="size-5" />{t.newGame}</Link></div>
      <Sheet open={card} onClose={() => setCard(false)} title={t.profile} close={t.close}><PersonCard person={them} ago={Math.max(0, view.now - them.seen)} t={t} /></Sheet>
    </>
  );
}
