"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LIMIT, READY, type State, type Who } from "@/lib/arena";
import type { View } from "@/lib/duel";
import type { Person } from "@/lib/players";
import { addGroup, battled, toggleInGroup } from "@/lib/progress";
import { battleLink, send } from "@/lib/share";
import type { Ui } from "@/lib/ui";
import { useDuel, type Duel as Live } from "@/lib/useDuel";
import { battle, follow, photoOf, useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { meaning } from "@/lib/useWords";
import { chime } from "@/lib/voice";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { isHere, nameOf, PersonCard } from "./PersonCard";
import { Speak } from "./Speak";
import { UserName, why } from "./UserName";

const fill = (text: string, n: string | number) => text.replace("{n}", String(n));
/** Each answer has a shape and a colour of its own, so the eye finds it before it reads. */
const TILES = [["#1b5fe6", "M12 3 22 21H2z"], ["#0b7285", "M12 1 23 12 12 23 1 12z"], ["#5a48d6", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20"], ["#0a4a8f", "M3 3h18v18H3z"]] as const;
const SPARK = "M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10";

/** One battle from the call to the result. The rules and the time are in lib/arena.ts, the talk with the server in lib/useDuel.ts. */
export function Duel({ id, join, t, locale }: { id: string; join: boolean; t: Ui; locale: string }) {
  const duel = useDuel(id, join), { view, s, error, act } = duel, me = useMe(), router = useRouter(), [busy, setBusy] = useState(false);
  const shell = (inside: React.ReactNode) => <div className="cover relative z-10 mx-auto -mb-20 flex min-h-[calc(100dvh-2.25rem-var(--up)-var(--down))] max-w-2xl flex-col text-white lg:mb-0 lg:min-h-[calc(100dvh-5rem)]">{inside}</div>;
  if (!view || !s) return shell(error ? <Sorry text={why(error, t)} t={t} /> : <div className="m-auto"><Art name="battle" className="float size-40" /></div>);
  const host = view.people[0], guest = view.people[1];
  if (view.me === null || (view.me === 1 && !view.sides[1])) { // called, or come by a link
    if (s.phase === "refused" || s.phase === "over") return shell(<Sorry text={t.battleGone} t={t} />);
    if (view.sides[1] || (guest && me.user && guest.user !== me.user)) return shell(<Sorry text={t.battleFull} t={t} />);
    const come = async () => { setBusy(true); await act("yes", { full: true }); setBusy(false); };
    return shell(<div className="my-auto text-ink"><p className="mb-4 text-center text-xl font-semibold text-balance text-white">{nameOf(host)} {t.callsYou}</p>
      <PersonCard person={host} ago={view.now - Math.max(host.seen, view.sides[0].joined)} t={t}><p className="mb-4 text-center font-medium"><Facts view={view} t={t} /></p>
        {me.user ? <button type="button" className="btn w-full text-lg" disabled={busy} onClick={() => void come()}>{t.joinGo}<Icon name="arrow-right" className="size-5" /></button> : <><h3 className="font-semibold">{t.userPick}</h3><p className="mb-3 text-sm text-soft">{t.userWhy}</p><UserName t={t} onDone={() => void come()} /></>}</PersonCard>
      {me.user && <button type="button" className="mx-auto mt-4 block min-h-11 px-6 text-white/85" onClick={() => { void act("no"); router.push("/battle"); }}>{t.refuse}</button>}</div>);
  }
  const them = view.people[view.me === 0 ? 1 : 0];
  if (s.phase === "refused") return shell(<Sorry text={view.me === 0 && them && s.gone === null ? fill(t.refusedBy, nameOf(them)) : t.battleGone} t={t} to={them?.user} />);
  if (s.phase === "waiting") return shell(<Waiting view={view} t={t} leave={() => { void act("leave"); router.push("/battle"); }} />);
  if (s.phase === "over") return shell(<Result view={view} s={s} t={t} locale={locale} />);
  return shell(<>
    {s.phase === "lobby" || s.phase === "ready" ? <Start view={view} s={s} duel={duel} t={t} /> : <Play view={view} s={s} duel={duel} t={t} locale={locale} />}
    <button type="button" aria-label={t.close} onClick={() => { if (confirm(t.leaveAsk)) void act("leave"); }} className="round fixed top-[calc(.75rem+var(--up))] right-3 z-10 size-10 bg-white/15 text-white hover:bg-white/25"><Icon name="x" className="size-5" /></button>
  </>);
}

const Facts = ({ view, t }: { view: View; t: Ui }) => <>{view.count} {t.wordsCount} · {view.level === "mix" ? t.mixed : view.level}</>;
function Sorry({ text, t, to }: { text: string; t: Ui; to?: string }) {
  return <div role="status" className="m-auto max-w-sm text-center"><Art name="battle" className="mx-auto size-36 opacity-80" /><p className="mt-5 text-xl font-semibold text-balance">{text}</p><Link href="/battle" className="btn mt-6 border-sky bg-white text-deep hover:bg-tint">{t.battleNew}</Link>{to && <p className="mt-3 text-white/75">@{to}</p>}</div>;
}
/** Somebody in the battle: picture, name, and what stands below. */
function Seat({ person, t, children, wait }: { person: Person | null; t: Ui; children?: React.ReactNode; wait?: boolean }) {
  return <div className="flex min-w-0 flex-1 flex-col items-center text-center"><span className={`relative isolate rounded-full ${wait ? "halo" : ""}`}>{person ? <Avatar photo={photoOf(person)} look={person.card.look} className="size-26 sm:size-34" /> : <span className="grid size-26 place-items-center rounded-full border-3 border-dashed border-white/50 bg-fill text-5xl font-bold sm:size-34">?</span>}</span>
    <b className="mt-3 w-full truncate text-lg font-semibold sm:text-xl">{person ? nameOf(person) : "?"}</b>{person && <>{person.card.name && <span className="w-full truncate text-sm text-white/85">@{person.user}</span>}<span className="w-full truncate text-sm text-white/75">{fill(t.levelN, person.card.level)}</span></>}{children}</div>;
}
function Waiting({ view, t, leave }: { view: View; t: Ui; leave: () => void }) {
  const [copied, setCopied] = useState(false), them = view.people[1], rang = !!view.friend?.rang, here = !!them && isHere(view.now - Math.max(them.seen, view.friend?.seen ?? 0));
  return (
    <div className="my-auto text-center">
      <div className="flex items-start justify-center gap-4"><Seat person={view.people[0]} t={t} /><Versus /><Seat person={them} t={t} wait /></div>
      <h1 role="status" className="mt-8 text-xl font-semibold text-balance">{them ? fill(t.waitsFor, nameOf(them)) : t.waitsAny}</h1><p className="mt-1 text-white/80"><Facts view={view} t={t} /></p>
      {them && <p className="mx-auto mt-3 max-w-sm text-white/85">{rang ? t.waitsOn : here ? t.waitsSent : t.waitsOff}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">{!rang && <button type="button" className="btn border-sky bg-white text-deep hover:bg-tint" onClick={async () => setCopied(await send(t.linkText, battleLink(view.id)))}><Icon name={copied ? "check" : "share"} className="size-5" />{copied ? t.copied : t.linkGo}</button>}<button type="button" className="min-h-12 rounded-2xl px-6 font-semibold text-white/85 hover:bg-white/10" onClick={leave}>{t.callBack}</button></div>
    </div>
  );
}
const Versus = () => <Art name="battle" className="pop mt-4 size-20 sm:size-28" />;

/** Whole seconds until a moment, the server's clock. */
function useLeft(until: number, now: () => number, most = 99): number {
  const left = () => Math.min(most, Math.max(0, Math.ceil((until - now()) / 1000))), [n, setN] = useState(left);
  useEffect(() => { setN(left()); const timer = setInterval(() => setN(left()), 100); return () => clearInterval(timer); }, [until]); // eslint-disable-line react-hooks/exhaustive-deps
  return n;
}
function Start({ view, s, duel, t }: { view: View; s: State; duel: Live; t: Ui }) {
  const left = useLeft(s.until, duel.now), ready = s.phase === "ready", [pressed, press] = useState(false);
  return (
    <div className="my-auto text-center">
      <div className="flex items-start justify-center gap-4"><Seat person={view.people[0]} t={t} /><Versus /><Seat person={view.people[1]} t={t} /></div>
      <div role="status" className="mt-8 flex min-h-44 flex-col items-center justify-start">
        {ready ? left * 1000 > READY - 1000 ? <p className="pop text-3xl font-bold">{t.getReady}</p> : <b key={left} className="pop text-8xl leading-none font-black tabular-nums">{left || 1}</b> : <>
          <p className="text-lg text-white/85"><Facts view={view} t={t} /></p>
          {view.me === 0 ? <button type="button" disabled={pressed} onClick={async () => { press(true); if (await duel.act("start")) press(false); }} className="btn mt-4 min-h-14 border-sky bg-white px-10 text-xl text-deep hover:bg-tint">{t.beginGo}<Icon name="arrow-right" className="size-5" /></button> : <p className="mt-4 text-xl font-semibold text-balance">{fill(t.beginHost, nameOf(view.people[0]))}</p>}
          <p className="mt-4 text-white/75">{fill(t.beginSelf, left)}</p></>}
      </div>
    </div>
  );
}

function Play({ view, s, duel, t, locale }: { view: View; s: State; duel: Live; t: Ui; locale: string }) {
  const { i } = s, me = view.me as Who, ask = view.asks![i], right = view.right[i] ?? -1, shown = s.phase === "shown", { mine, pick } = duel, first = shown ? s.firsts[i] : null, rival = (1 - me) as Who;
  const theirs = view.sides[rival]?.picks.find((p) => p[0] === i), theirName = nameOf(view.people[rival]!), done = useRef(-1), press = useRef(pick); press.current = pick;
  useEffect(() => { if (mine === null || right < 0 || done.current === i) return; done.current = i; chime(mine === right); navigator.vibrate?.(mine === right ? 25 : [30, 50, 30]); }, [mine, right, i]);
  useEffect(() => { const key = (e: KeyboardEvent) => { const n = "1234".indexOf(e.key); if (n >= 0 && e.key.length === 1 && !e.repeat) press.current(n); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  const say = !shown ? (theirs ? fill(t.hasSaid, theirName) : t.findIt) : first === me ? t.youTook : first === null ? t.noneTook : fill(t.tookIt, theirName);
  return (
    <>
      <div className="mr-12 flex items-center gap-2 sm:gap-4">{([me, rival] as const).map((who, k) => <div key={who} className={`flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white/10 p-1.5 ${k ? "order-3 flex-row-reverse text-right" : ""}`}><Avatar photo={photoOf(view.people[who]!)} look={view.people[who]!.card.look} className="size-11 sm:size-13" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium max-[400px]:hidden">{nameOf(view.people[who]!)}</span><b key={s.score[who]} className="pop min-w-8 px-1 text-center text-2xl font-bold tabular-nums">{s.score[who]}</b></div>)}
        <span className="order-2 shrink-0 text-sm font-semibold text-white/85 tabular-nums">{i + 1}/{view.count}</span></div>
      <div aria-hidden className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15"><span key={i} className={`time-left block h-full rounded-full bg-sky ${shown ? "opacity-0" : ""}`} style={{ animationDuration: `${LIMIT}ms`, animationDelay: `${Math.min(0, s.opens - duel.now())}ms` }} /></div>
      <div className="my-4 grid min-h-36 flex-1 place-items-center rounded-[2rem] bg-white p-5 text-center text-[#0a1b40] shadow-[0_30px_60px_-30px_#030c26]">
        <div key={i} className="pop"><h1 lang="en" className={`font-bold break-words ${ask.word.length > 14 ? "text-3xl sm:text-4xl" : "text-5xl sm:text-6xl"}`}>{ask.word}</h1></div>
        <p role="status" className={`flex min-h-8 items-center gap-2 self-end text-lg font-semibold ${shown && first === me ? "text-[#0c7a4c]" : "text-[#4d5f88]"}`}>{shown && first !== null && <Avatar photo={photoOf(view.people[first]!)} look={view.people[first]!.card.look} className="pop size-8" />}{say}</p></div>
      <div className="grid grid-cols-2 gap-3 pb-2">{ask.options.map((o, k) => {
        const good = right === k, bad = right >= 0 && !good && mine === k, dim = right >= 0 ? !good && !bad : mine !== null && mine !== k, on = ([me, rival] as const).filter((w) => (w === me ? mine : shown ? theirs?.[1] : -1) === k);
        return <button key={`${i}-${k}`} type="button" disabled={mine !== null || shown} aria-pressed={mine === k} onClick={() => pick(k)} style={{ background: good ? "#0c7a4c" : bad ? "#c22b45" : TILES[k][0], "--i": k } as React.CSSProperties} className={`rise relative flex min-h-28 touch-manipulation items-center gap-2.5 rounded-3xl border-b-5 border-black/25 px-3 py-3 text-left text-base leading-tight font-semibold transition-[opacity,transform] duration-200 active:scale-95 sm:gap-4 sm:px-5 sm:text-xl ${dim ? "opacity-35" : ""} ${mine === k ? "outline-4 outline-white" : ""} ${bad ? "shake" : ""}`}>
          {good || bad ? <Icon name={good ? "check" : "x"} className="pop size-7 shrink-0" /> : <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0 fill-white/90"><path d={TILES[k][1]} /></svg>}<span className="min-w-0 flex-1 break-words">{meaning(o, locale)}</span>
          {on.length > 0 && right >= 0 && <span className="absolute -top-3 right-2 flex">{on.map((w) => <Avatar key={w} photo={photoOf(view.people[w]!)} look={view.people[w]!.card.look} className="pop -ml-2 size-9" />)}</span>}</button>; })}</div>
    </>
  );
}

function Result({ view, s, t, locale }: { view: View; s: State; t: Ui; locale: string }) {
  const me = view.me as Who, rival = (1 - me) as Who, them = view.people[rival]!, won = s.winner === me, router = useRouter(), p = useProgress(), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const played = view.asks?.slice(0, s.firsts.length) ?? [], known = played.every((_, i) => view.right[i] >= 0), group = t.battle;
  const words = known ? played.map((a, i) => ({ word: a.word, ...a.options[view.right[i]], right: !!view.sides[me]!.picks.find((x) => x[0] === i)?.[2], first: s.firsts[i] })) : [], missed = words.filter((w) => !w.right), saved = p.groups.find((g) => g.name === group), left = missed.filter((w) => !saved?.words.some((x) => x.word === w.word));
  useEffect(() => { if (!known) return; update((x) => battled(x, { id: view.id, user: them.user, name: nameOf(them), look: them.card.look, photo: them.photo, mine: s.score[me], theirs: s.score[rival], won, at: Date.now() }, words.map(({ word, right }) => ({ word, right })))); follow(true); }, [known, view.id]); // eslint-disable-line react-hooks/exhaustive-deps -- a battle that is over does not change
  const again = async () => { setBusy(true); const got = await battle<View>("make", { to: them.user, count: view.count, level: view.level }); if (typeof got === "string") { setBusy(false); return setError(got); } router.push(`/battle?id=${got.id}`); };
  return (
    <div className="my-auto pb-4 text-center">
      <div className="relative mx-auto w-fit">{won && Array.from({ length: 14 }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className={`burst size-7 ${i % 2 ? "fill-sky" : "fill-white"}`} style={{ "--a": `${i * 26}deg` } as React.CSSProperties}><path d={SPARK} /></svg>)}<Art name={won ? "trophy" : "battle"} className="pop size-40 sm:size-48" /></div>
      <h1 role="status" className="rise mt-2 text-3xl font-bold text-balance sm:text-4xl">{s.winner === null ? t.even : won ? t.youWon : fill(t.youLost, nameOf(them))}</h1>
      {s.gone !== null && <p className="mt-2 text-white/85">{s.gone === me ? t.youGone : fill(t.hasGone, nameOf(them))}</p>}
      <div className="rise mt-6 flex items-center justify-center gap-3" style={{ "--i": 3 } as React.CSSProperties}>{([me, rival] as const).map((who, k) => <div key={who} className={`flex-1 rounded-3xl p-4 ${s.winner === who ? "bg-white/20 outline-2 outline-white/60" : "bg-white/10"} ${k ? "order-3" : ""}`}><Avatar photo={photoOf(view.people[who]!)} look={view.people[who]!.card.look} className="mx-auto size-16" /><b className="mt-2 block truncate font-semibold">{nameOf(view.people[who]!)}</b><Count to={s.score[who]} className="block text-5xl font-bold" /><span className="text-sm text-white/80"><Icon name="check" className="mr-1 inline size-4" />{s.right[who]}/{s.firsts.length}</span></div>)}</div>
      <div className="mt-6 flex flex-wrap justify-center gap-3"><button type="button" className="btn border-sky bg-white text-deep hover:bg-tint" disabled={busy} onClick={() => void again()}><Icon name="arrows-clockwise" className="size-5" />{t.rematch}</button><Link href="/battle" className="btn border-white/25 bg-white/15 hover:bg-white/25">{t.close}</Link></div>
      {error && <p role="alert" className="mt-3 font-medium">{why(error, t)}</p>}
      {words.length > 0 && <section className="mt-8 rounded-3xl bg-card p-4 text-left text-ink sm:p-6">
        <h2 className="text-lg font-semibold">{t.theWords}</h2>
        {missed.length > 0 && <button type="button" className="chip mt-3" disabled={!left.length} onClick={() => update((x) => left.reduce((q, w) => toggleInGroup(q, group, { word: w.word, uz: w.uz, ru: w.ru }), addGroup(x, group)))}><Icon name={left.length ? "bookmark-simple" : "check"} className="size-5" />{left.length ? fill(t.missedSave, left.length) : fill(t.savedTo, group)}</button>}
        <ul className="mt-3 divide-y divide-line">{words.map((w, i) => <li key={i} className="flex items-center gap-3 py-2.5"><Icon name={w.right ? "check" : "x"} className={`size-5 shrink-0 ${w.right ? "text-good" : "text-bad"}`} /><span className="min-w-0 flex-1"><b lang="en" className="font-semibold">{w.word}</b><span className="block text-sm text-soft">{meaning(w, locale)}</span></span>{w.first !== null && <Avatar photo={photoOf(view.people[w.first]!)} look={view.people[w.first]!.card.look} className="size-8" />}<Speak text={w.word} label={t.listen2} /></li>)}</ul></section>}
    </div>
  );
}
