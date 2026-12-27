"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useGo } from "@/lib/going";
import { ahead, broken, daily, FIRST, mend, MEND, row, SURE, SURE_PRIZE, sure, tasks, thisWeek, type TaskId } from "@/lib/stars";
import type { Ranking } from "@/lib/players";
import type { Ui } from "@/lib/ui";
import { follow, ranking, useMe } from "@/lib/useMe";
import { useNow } from "@/lib/useNow";
import { update, useProgress } from "@/lib/useProgress";
import { Bar, fill, Gift, levelName, Rules, StarPill, Take, turn } from "./Arena";
import { Art, type Picture } from "./Art";
import { Avatar } from "./Avatar";
import { BotArt, Round } from "./BotArt";
import { Count } from "./Count";
import { Fights } from "./Fights";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

const TASK_ART: Record<TaskId, Picture> = { three: "battle", run: "flame", five: "trophy", right: "target", real: "person", long: "book" };

/** The front page of Word Battle: how many words the learner knows, what is left to do today, and one button that begins a game. */
export function BattleHome({ t }: { t: Ui }) {
  const me = useMe(), p = useProgress(), now = useNow(), a = p.arena, router = useGo(), [sheet, setSheet] = useState<"play" | "size" | null>(null), [all, setAll] = useState(false), [rank, setRank] = useState<Ranking | null>(null);
  useEffect(() => { follow(true); let gone = false; void ranking().then((r) => { if (!gone && typeof r !== "string") setRank(r); }); return () => { gone = true; }; }, [me.user]);
  const next = ahead(a.words), prize = daily(a, now), test = sure(a, now), run = row(a, now), days = thisWeek(a, now), names = t.weekDays.split(","), list = tasks(a, now), lost = broken(a, now), name = p.name.trim() || (me.user ? `@${me.user}` : t.you);
  const go = (href: string) => { setSheet(null); router.push(href); };
  const modes: [string, React.ReactNode, string, string][] = [["/battle?go=random", <Art key="a" name="globe" className="size-16" />, t.modeRandom, t.modeRandomText], ["/battle?go=friend", <Round key="b" name="personDoppi" className="size-16" />, t.modeFriend, t.modeFriendText], ["/battle?go=party", <span key="d" className="grid size-16 shrink-0 place-items-center rounded-full bg-tint text-blue"><Icon name="users" className="size-9" /></span>, t.party, t.partyText], ["/battle?go=bot", <BotArt key="c" className="size-16" />, t.modeBot, t.modeBotText]];
  const tiles: [string, Picture, React.ReactNode, string][] = [["top", "trophy", rank?.place ? <>#<Count to={rank.place} /></> : "–", t.ranking], ["friends", "links", <Count key="f" to={p.friends.length} />, t.friends], ["games", "battle", <Count key="g" to={p.games} />, t.games]];
  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-5 flex items-center justify-between gap-3"><h1 className="rise text-2xl font-bold sm:text-3xl">{t.battle}</h1><StarPill label={t.stars} /></header>

      <section className="rise relative overflow-hidden rounded-[2rem] bg-linear-to-br from-[#2f7bf5] via-[#1450c4] to-[#0a2f86] p-5 text-white shadow-[0_24px_50px_-28px_#061a4d] sm:p-7">
        <div className="flex items-center gap-4"><Avatar photo={me.photo} look={p.look} frame={a.frame} className="size-20 sm:size-24" />
          <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 pr-12 text-white/85"><span className="truncate">{name}</span>{test.state === "done" && <span title={t.sureDone} className="grid size-5 shrink-0 place-items-center rounded-full bg-sky text-navy"><Icon name="check" className="size-3.5" /></span>}</p>
            <p className="text-3xl leading-tight font-bold sm:text-4xl">{a.rated ? <Count to={a.words} /> : fill("{n}", FIRST)}</p><p className="text-white/85">{t.sizeTitle}</p>
            <p className="mt-1 text-sm text-white/85">{a.rated ? levelName(a.words, t) : fill(t.sizeFrom, FIRST)}</p></div>
          <button type="button" aria-label={t.sizeWhat} title={t.sizeWhat} onClick={() => setSheet("size")} className="round absolute top-4 right-4 bg-white/15 text-white hover:bg-white/25 sm:top-6 sm:right-6"><Icon name="info" className="size-5" /></button></div>
        {a.rated > 0 && next.to !== null && <div className="mt-4"><Bar share={next.share} light /><p className="mt-1.5 text-sm text-white/85">{fill(t.toLevel, next.to - a.words, { level: levelNameShort(next.to) })}</p></div>}
        {test.state !== "done" && <div className="mt-4 rounded-2xl bg-white/12 p-4"><p className="font-medium text-balance">{test.state === "ready" ? t.sureDone : a.rated ? fill(t.sureLeft, SURE - a.rated) : t.sureTask}</p>
          {test.state === "ready" ? <Take id="sure" stars={SURE_PRIZE} label={t.takeIt} className="mt-3 border-sky bg-white text-deep hover:bg-tint" /> : <><div className="mt-3 flex items-center gap-3"><Bar share={a.rated / SURE} light className="h-2.5 flex-1" /><b className="text-sm font-semibold tabular-nums">{a.rated}/{SURE}</b></div><p className="mt-2 flex items-center gap-1.5 text-sm text-white/85"><Art name="star" className="size-5" />{fill(t.sureGift, SURE_PRIZE)}</p></>}</div>}
        {!me.user && <Link href="/battle?go=friend" className="mt-4 flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"><Icon name="plus" className="size-5" />{t.userPick}</Link>}
      </section>

      <Link href="/battle?go=party" className="tile tap rise mt-4 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 p-4 sm:flex sm:p-5" style={turn(1)}><span aria-hidden className="flex shrink-0">{(["personGirl", "personDoppi", "personScarf"] as const).map((x, i) => <Round key={x} name={x} className={`size-14 sm:size-15 ${i ? "-ml-5 sm:-ml-6" : ""}`} />)}</span><span className="order-last col-span-2 min-w-0 sm:order-none sm:flex-1"><b className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xl leading-tight font-bold">{t.party}<span className="rounded-full bg-fill px-2.5 py-0.5 text-xs font-bold text-white">{t.isNew}</span></b><span className="mt-1 block leading-snug text-soft text-pretty">{t.partyText}</span></span><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint text-blue"><Icon name="qr-code" className="size-7" /></span></Link>

      <section className="tile rise mt-4 p-5 sm:p-6" style={turn(1)}>
        <div className="flex items-center gap-3"><Art name="flame" className="size-14 shrink-0" /><div className="min-w-0 flex-1"><h2 className="text-lg font-semibold">{run ? fill(t.rowN, run) : t.rowStart}</h2><p className="text-soft text-pretty">{prize.state === "ready" ? t.rowReady : prize.state === "done" ? t.rowDone : fill(t.rowToday, prize.stars)}</p></div></div>
        <ol className="mt-4 grid grid-cols-7 gap-1 text-center">{days.map((d, i) => <li key={d.day} aria-label={`${names[i]}: ${d.done ? t.done : "–"}`} className={`rounded-2xl py-2 ${d.today ? "bg-tint" : ""}`}><Art name="flame" className={`mx-auto size-8 ${d.done ? "pop" : "opacity-35 grayscale dark:opacity-55 dark:brightness-[2.4]"}`} /><span className={`text-xs sm:text-sm ${d.today ? "font-semibold text-blue" : "text-soft"}`}>{names[i]}</span></li>)}</ol>
        {prize.state === "ready" && <Take id="day" stars={prize.stars} label={t.takeIt} className="mt-4 w-full" />}
        {lost > 0 && a.stars >= MEND && <button type="button" onClick={() => update((x) => ({ ...x, arena: mend(x.arena, Date.now()) }))} className="btn btn-soft mt-3 w-full text-sm"><Icon name="arrows-clockwise" className="size-5" />{fill(t.rowMend, MEND)}</button>}
      </section>

      <ul className="mt-4 grid grid-cols-3 gap-3">{tiles.map(([tab, art, value, label], i) => <li key={tab} className="rise" style={turn(i + 2)}><Link href={`/battle/people?tab=${tab}`} className="tile tap flex flex-col items-center px-2 pt-3 pb-3.5 text-center"><Art name={art} className="size-13" /><b className="mt-1 text-xl font-bold tabular-nums">{value}</b><span className="text-sm text-soft">{label}</span></Link></li>)}</ul>

      <section className="mt-7"><div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-semibold">{t.tasksToday}</h2><button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="min-h-10 px-2 font-semibold text-blue">{all ? t.seeLess : t.seeAll}</button></div>
        <ul className="tile divide-y divide-line px-4 sm:px-5">{list.slice(0, all ? undefined : 3).map((x) => <li key={x.id} className="flex min-h-20 items-center gap-3 py-3"><Art name={TASK_ART[x.id]} className="size-12 shrink-0" />
          <div className="min-w-0 flex-1"><p className="leading-snug font-medium">{t[`task_${x.id}`]}</p><div className="mt-2 flex items-center gap-2"><Bar share={x.have / x.need} className="h-2 flex-1" /><span className="text-sm text-soft tabular-nums">{x.have}/{x.need}</span></div></div>
          {x.state === "ready" ? <Take id={x.id} stars={x.stars} label={t.takeIt} /> : x.state === "done" ? <span className="flex items-center gap-1 text-sm font-semibold text-good"><Icon name="check" className="size-5" />{t.taken}</span> : <Gift n={x.stars} />}</li>)}</ul></section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">{([["/battle/stars", "crown", t.shopTitle, t.shopText], ["/premium", "star", t.perksTitle, t.perksText]] as const).map(([href, art, title, text]) => <Link key={href} href={href} className="tile tap flex items-center gap-3 p-4"><Art name={art} className="size-16 shrink-0" late /><span className="min-w-0 flex-1"><b className="block font-semibold">{title}</b><span className="block text-sm text-soft text-pretty">{text}</span></span><Icon name="caret-right" className="size-5 text-soft" /></Link>)}</div>

      {p.fights.length > 0 && <section className="mt-7"><div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-semibold">{t.lastFights}</h2><Link href="/battle/people?tab=games" className="flex min-h-10 items-center px-2 font-semibold text-blue">{t.seeAll}</Link></div><Fights list={p.fights.slice(0, 3)} t={t} /></section>}

      <div className="shade sticky bottom-[calc(4.9rem+var(--down))] z-20 mt-6 lg:bottom-6"><button type="button" onClick={() => setSheet("play")} className="btn shine relative min-h-15 w-full overflow-hidden text-xl shadow-[0_18px_36px_-16px_#0b2f83]"><Icon name="play" className="size-6" />{t.playNow}</button></div>

      <Sheet open={sheet === "play"} onClose={() => setSheet(null)} title={t.playHow} close={t.close}>
        <ul className="space-y-3">{modes.map(([href, art, title, text], i) => <li key={href}><button type="button" onClick={() => go(href)} className={`tap flex w-full items-center gap-4 rounded-3xl border-[1.5px] border-b-5 p-3 pr-4 text-left ${i ? "border-line bg-card" : "border-deep bg-fill text-white"}`}>{art}<span className="min-w-0 flex-1"><b className="block text-lg font-semibold">{title}</b><span className={`block text-sm ${i ? "text-soft" : "text-white/85"}`}>{text}</span></span><Icon name="caret-right" className="size-5" /></button></li>)}</ul>
        <div className="mt-6"><Rules t={t} /></div>
      </Sheet>
      <Sheet open={sheet === "size"} onClose={() => setSheet(null)} title={t.sizeWhat} close={t.close}><Art name="target" className="mx-auto mb-4 size-32" /><div className="space-y-3 text-pretty">{[t.sizeWhat1, t.sizeWhat2, t.sizeWhat3].map((x) => <p key={x}>{x}</p>)}</div></Sheet>
    </div>
  );
}
const levelNameShort = (words: number) => ({ 500: "A1", 1500: "A2", 3000: "B1", 5000: "B2", 8000: "C1", 10000: "C2" })[words] ?? "";
