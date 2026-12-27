"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { useGo } from "@/lib/going";
import { LIMIT, READY, SAYS, worth, type State, type Who } from "@/lib/arena";
import type { Said, View } from "@/lib/duel";
import type { Person } from "@/lib/players";
import { battleLink, send } from "@/lib/share";
import type { Ui } from "@/lib/ui";
import { useDuel, type Duel as Live } from "@/lib/useDuel";
import type { CastId } from "@/lib/cast";
import { BOT, isAi, useBotDuel } from "@/lib/useBotDuel";
import { useMe } from "@/lib/useMe";
import { meaning } from "@/lib/useWords";
import { chime } from "@/lib/voice";
import { Face, fill, seconds } from "./Arena";
import { Art } from "./Art";
import { Bone } from "./Bones";
import { Icon } from "./Icon";
import { isHere, nameOf, PersonCard } from "./PersonCard";
import { Result } from "./Result";
import { UserName, why } from "./UserName";

/** Each answer has a shape and a colour of its own, so the eye finds it before it reads. */
export const TILES = [["#1b5fe6", "M12 3 22 21H2z"], ["#0b7285", "M12 1 23 12 12 23 1 12z"], ["#5a48d6", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20"], ["#0a4a8f", "M3 3h18v18H3z"]] as const;

/** The blue window without the menu, in which a battle takes place. */
export const Shell = ({ children }: { children: React.ReactNode }) => <div className="cover relative z-10 mx-auto -mb-20 flex min-h-[calc(100dvh-2.25rem-var(--up)-var(--down))] max-w-2xl flex-col text-white lg:mb-0 lg:min-h-[calc(100dvh-5rem)]">{children}</div>;
/** One battle from the call to the result. The rules and the time are in lib/arena.ts, the talk with the server in lib/useDuel.ts. */
export const Duel = ({ id, join, ...rest }: { id: string; join: boolean; t: Ui; locale: string }) => <Match duel={useDuel(id, join)} {...rest} />;
/** The same battle against the teacher or one of the ten AI players (lib/useBotDuel.ts). */
export const BotDuel = ({ who, count, level, ...rest }: { who: CastId | null; count: number; level: string; again: () => void; t: Ui; locale: string }) => <Match duel={useBotDuel(count, level, who, { teacher: rest.t.aiTeacher, you: rest.t.you })} {...rest} />;

function Match({ duel, again, t, locale }: { duel: Live; again?: () => void; t: Ui; locale: string }) {
  const { view, s, error, act } = duel, me = useMe(), router = useGo(), [busy, setBusy] = useState(false);
  const shell = (inside: React.ReactNode) => <Shell>{inside}</Shell>;
  if (!view || !s) return shell(error ? <Sorry text={why(error, t)} t={t} old={error === "old"} /> : <div aria-busy className="bones my-auto w-full"><div className="mb-8 flex items-center justify-between gap-4">{[0, 1].map((i) => <span key={i} className={`flex flex-1 flex-col items-center gap-3 ${i ? "order-3" : ""}`}><Bone className="size-20 rounded-full opacity-40" /><Bone className="h-4 w-24 opacity-40" /></span>)}<Art name="battle" className="float order-2 size-24" /></div><Bone className="h-36 rounded-3xl opacity-40" /><div className="mt-4 grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <Bone key={i} className="h-15 rounded-2xl opacity-40" />)}</div></div>);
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
  if (error === "old") return shell(<Sorry text={why(error, t)} t={t} old />);
  if (s.phase === "over") return shell(duel.sure || error ? <Result view={view} s={s} again={again} done={duel.done} t={t} locale={locale} /> : <div role="status" className={`m-auto max-w-sm text-center ${duel.cut ? "net-news" : ""}`}><Art name={duel.cut ? "links" : "trophy"} className="float mx-auto size-36" /><p className="mt-5 text-xl font-semibold text-balance">{duel.cut ? t.netCut : t.counting}</p>{duel.cut && <Link href="/battle" className="btn mt-6 border-white/25 bg-white/15 hover:bg-white/25">{t.battleNew}</Link>}</div>);
  const leave = () => { if (!confirm(t.leaveAsk)) return; void act("leave"); if (duel.cut) router.push("/battle"); }; // nobody hears it then, but whoever is silent loses anyway
  return shell(<>
    {(duel.cut || duel.lost) && <p role="alert" className="net-news rise mb-3 flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-center text-sm font-semibold text-balance text-[#0a1b40] mr-12"><Icon name="no-net" className="size-5 shrink-0 text-[#c22b45]" />{duel.cut ? t.netCut : fill(t.netLost, nameOf(them!))}</p>}
    {s.phase === "lobby" || s.phase === "ready" ? <Start view={view} s={s} duel={duel} t={t} /> : <Play view={view} s={s} duel={duel} t={t} locale={locale} />}
    <button type="button" aria-label={t.close} onClick={leave} className="round fixed top-[calc(.75rem+var(--up))] right-3 z-10 size-10 bg-white/15 text-white hover:bg-white/25"><Icon name="x" className="size-5" /></button>
  </>);
}

const Facts = ({ view, t }: { view: View; t: Ui }) => <>{view.count} {t.wordsCount} · {view.level === "mix" ? t.mixed : view.level}</>;
function Sorry({ text, t, to, old }: { text: string; t: Ui; to?: string; /** this page is of a former version */ old?: boolean }) {
  return <div role="status" className="m-auto max-w-sm text-center"><Art name="battle" className="mx-auto size-36 opacity-80" /><p className="mt-5 text-xl font-semibold text-balance">{text}</p>{old ? <button type="button" onClick={() => location.reload()} className="btn mt-6 border-sky bg-white text-deep hover:bg-tint"><Icon name="arrows-clockwise" className="size-5" />{t.renew}</button> : <Link href="/battle" className="btn mt-6 border-sky bg-white text-deep hover:bg-tint">{t.battleNew}</Link>}{to && <p className="mt-3 text-white/75">@{to}</p>}</div>;
}
/** Somebody in the battle: picture, name, and what stands below. */
function Seat({ person, t, children, wait }: { person: Person | null; t: Ui; children?: React.ReactNode; wait?: boolean }) {
  return <div className="flex min-w-0 flex-1 flex-col items-center text-center"><span className={`relative isolate rounded-full ${wait ? "halo" : ""}`}>{person ? <Face person={person} className="size-26 sm:size-34" /> : <span className="grid size-26 place-items-center rounded-full border-3 border-dashed border-white/50 bg-fill text-5xl font-bold sm:size-34">?</span>}</span>
    <b className="mt-3 w-full truncate text-lg font-semibold sm:text-xl">{person ? nameOf(person) : "?"}</b>{person && <>{person.card.name && person.user && person.user !== BOT && <span className="w-full truncate text-sm text-white/85">@{person.user}</span>}<span className="w-full text-sm text-balance text-white/75">{isAi(person.user) && <span className="block">{t.aiPlayer}</span>}{person.card.rated ? fill(t.wordsN, person.card.words) : !isAi(person.user) && fill(t.levelN, person.card.level)}</span></>}{children}</div>;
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
export function useLeft(until: number, now: () => number, most = 99): number {
  const left = () => Math.min(most, Math.max(0, Math.ceil((until - now()) / 1000))), [n, setN] = useState(left);
  useEffect(() => { setN(left()); const timer = setInterval(() => setN(left()), 100); return () => clearInterval(timer); }, [until]); // eslint-disable-line react-hooks/exhaustive-deps
  return n;
}
function Start({ view, s, duel, t }: { view: View; s: State; duel: Live; t: Ui }) {
  const left = useLeft(s.until, duel.now), ready = s.phase === "ready", [pressed, press] = useState(false);
  return (
    <div className="my-auto text-center">
      <div className="flex items-start justify-center gap-4">{([0, 1] as const).map((who) => <Fragment key={who}>{who === 1 && <Versus />}<div className="relative min-w-0 flex-1"><Seat person={view.people[who]} t={t} /><Heard t={t} said={duel.said[who === view.me ? 0 : 1]} now={duel.now} className="absolute top-0 right-2 size-14" /></div></Fragment>)}</div>
      <div role="status" className="mt-8 flex min-h-44 flex-col items-center justify-start">
        {ready ? left * 1000 > READY - 1000 ? <p className="pop text-3xl font-bold">{t.getReady}</p> : <b key={left} className="pop text-8xl leading-none font-black tabular-nums">{left || 1}</b> : <>
          <p className="text-lg text-white/85"><Facts view={view} t={t} /></p>
          {view.random ? <p className="pop mt-4 text-2xl font-bold">{t.seekFound}</p> : view.me === 0 ? <button type="button" disabled={pressed} onClick={async () => { press(true); if (await duel.act("start")) press(false); }} className="btn mt-4 min-h-14 border-sky bg-white px-10 text-xl text-deep hover:bg-tint">{t.beginGo}<Icon name="arrow-right" className="size-5" /></button> : <p className="mt-4 text-xl font-semibold text-balance">{fill(t.beginHost, nameOf(view.people[0]))}</p>}
          <p className="mt-4 text-white/75">{fill(t.beginSelf, left)}</p></>}
      </div>
      <Says duel={duel} t={t} />
    </div>
  );
}

function Play({ view, s, duel, t, locale }: { view: View; s: State; duel: Live; t: Ui; locale: string }) {
  const { i } = s, me = view.me as Who, ask = view.asks![i], right = view.right[i] ?? -1, shown = s.phase === "shown", { mine, pick } = duel, first = shown ? s.firsts[i] : null, rival = (1 - me) as Who;
  const theirs = view.sides[rival]?.picks.find((p) => p[0] === i), theirName = nameOf(view.people[rival]!), done = useRef(-1), press = useRef(pick); press.current = pick;
  useEffect(() => { if (mine === null || right < 0 || done.current === i) return; done.current = i; chime(mine === right); navigator.vibrate?.(mine === right ? 25 : [30, 50, 30]); }, [mine, right, i]);
  useEffect(() => { const key = (e: KeyboardEvent) => { const n = "1234".indexOf(e.key); if (n >= 0 && e.key.length === 1 && !e.repeat) press.current(n); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  const say = !shown ? (theirs ? fill(t.hasSaid, theirName) : t.findIt) : first === me ? t.youTook : first === null ? t.noneTook : fill(t.tookIt, theirName), own = view.sides[me]!.picks.find((p) => p[0] === i);
  return (
    <>
      <div className="mr-12 flex items-center gap-2 sm:gap-4">{([me, rival] as const).map((who, k) => <div key={who} className={`flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white/10 p-1.5 ${k ? "order-3 flex-row-reverse text-right" : ""}`}><Face person={view.people[who]!} className="size-11 sm:size-13" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium max-[400px]:hidden">{nameOf(view.people[who]!)}</span><b key={s.score[who]} className="pop min-w-8 px-1 text-center text-2xl font-bold tabular-nums">{s.score[who]}</b></div>)}
        <span className="order-2 shrink-0 text-sm font-semibold text-white/85 tabular-nums">{i + 1}/{view.count}</span></div>
      <div aria-hidden className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15"><span key={i} className={`time-left block h-full rounded-full bg-sky ${shown ? "opacity-0" : ""}`} style={{ animationDuration: `${LIMIT}ms`, animationDelay: `${Math.min(0, s.opens - duel.now())}ms` }} /></div>
      <div className="relative my-4 grid min-h-36 flex-1 place-items-center rounded-[2rem] bg-white p-5 text-center text-[#0a1b40] shadow-[0_30px_60px_-30px_#030c26]">
        {duel.said.map((x, k) => <Heard key={k} t={t} said={x} now={duel.now} className={`absolute top-3 size-16 ${k ? "right-3" : "left-3"}`} />)}
        <div key={i} className="pop"><h1 lang="en" className={`font-bold break-words ${ask.word.length > 14 ? "text-3xl sm:text-4xl" : "text-5xl sm:text-6xl"}`}>{ask.word}</h1></div>
        <div className="self-end"><p role="status" className={`text-lg font-semibold ${shown && first === me ? "text-[#0c7a4c]" : "text-[#4d5f88]"}`}>{say}</p>
          <p className="mt-1.5 flex min-h-9 items-center justify-center gap-3">{shown && ([[me, own], [rival, theirs]] as const).map(([who, x]) => <span key={who} className={`pop flex items-center gap-1.5 rounded-full py-0.5 pr-3 pl-0.5 text-sm font-semibold tabular-nums ${first === who ? "bg-[#dfeaff] text-[#1450c4]" : "bg-[#eef2fa] text-[#4d5f88]"}`}><Face person={view.people[who]!} className="size-8" />{x ? seconds(x[3], t, locale) : "–"}{x?.[2] ? <b className="font-bold">+{worth(s.firsts, who, i, true)}</b> : null}</span>)}</p></div></div>
      <div className="grid grid-cols-2 gap-3 pb-2">{ask.options.map((o, k) => {
        const good = right === k, bad = right >= 0 && !good && mine === k, dim = right >= 0 ? !good && !bad : mine !== null && mine !== k, on = ([me, rival] as const).filter((w) => (w === me ? mine : shown ? theirs?.[1] : -1) === k);
        return <button key={`${i}-${k}`} type="button" disabled={mine !== null || shown} aria-pressed={mine === k} onClick={() => pick(k)} style={{ background: good ? "#0c7a4c" : bad ? "#c22b45" : TILES[k][0], "--i": k } as React.CSSProperties} className={`rise relative flex min-h-28 touch-manipulation items-center gap-2.5 rounded-3xl border-b-5 border-black/25 px-3 py-3 text-left text-base leading-tight font-semibold transition-[opacity,transform] duration-200 active:scale-95 sm:gap-4 sm:px-5 sm:text-xl ${dim ? "opacity-35" : ""} ${mine === k ? "outline-4 outline-white" : ""} ${bad ? "shake" : ""}`}>
          {good || bad ? <Icon name={good ? "check" : "x"} className="pop size-7 shrink-0" /> : <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0 fill-white/90"><path d={TILES[k][1]} /></svg>}<span className="min-w-0 flex-1 break-words">{meaning(o, locale)}</span>
          {on.length > 0 && right >= 0 && <span className="absolute -top-3 right-2 flex">{on.map((w) => <Face key={w} person={view.people[w]!} className="pop -ml-2 size-9" />)}</span>}</button>; })}</div>
      <Says duel={duel} t={t} />
    </>
  );
}

/** The signs that can be sent to the other one. */
function Says({ duel, t }: { duel: Live; t: Ui }) {
  const [rest, setRest] = useState(false), send = (n: number) => { if (rest) return; duel.say(n); setRest(true); setTimeout(() => setRest(false), 1_500); };
  return <div role="group" aria-label={t.reactions} className={`mx-auto mt-1 grid w-full max-w-md grid-cols-8 pb-1 transition-opacity ${rest ? "opacity-50" : ""}`}>{SAYS.map(([icon, color], n) => <button key={icon} type="button" aria-label={t.says.split("|")[n]} style={{ color }} aria-disabled={rest} onClick={() => send(n)} className="grid min-h-11 place-items-center rounded-xl transition-transform hover:bg-white/10 active:scale-90"><Icon name={icon} className="size-8" /></button>)}</div>;
}
/** A sign that has just been sent: it is seen for three seconds. */
function Heard({ t, said, now, className }: { t: Ui; said: Said | null; now: () => number; className: string }) {
  const at = said?.[1] ?? 0, [seen, setSeen] = useState(0);
  useEffect(() => { if (!at || now() - at > 6_000) return; setSeen(at); const timer = setTimeout(() => setSeen(0), 3_000); return () => clearTimeout(timer); }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  return seen && said ? <span key={at} role="img" aria-label={t.says.split("|")[said[0]]} className={`pop pointer-events-none z-10 grid place-items-center rounded-full bg-[#0c2a72] shadow-lg ring-2 ring-white/25 ${className}`} style={{ color: SAYS[said[0]][1] }}><Icon name={SAYS[said[0]][0]} className="size-[68%]" /></span> : null;
}
