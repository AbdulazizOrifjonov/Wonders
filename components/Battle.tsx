"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useGo } from "@/lib/going";
import { cleanCount, cleanLevel, MAX_USER, plain, username } from "@/lib/arena";
import { isCast, type CastId } from "@/lib/cast";
import { cleanCode } from "@/lib/crowd";
import type { View } from "@/lib/duel";
import type { Person } from "@/lib/players";
import { befriend } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { battle, find, follow, useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { Rules, turn } from "./Arena";
import { Avatar } from "./Avatar";
import { BattleHome } from "./BattleHome";
import { BotDuel, Duel } from "./Duel";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { PartyDoor, PartyRoom } from "./Party";
import { isHere, PersonCard } from "./PersonCard";
import { Seek } from "./Seek";
import { UserName, why } from "./UserName";

/** The place where battles begin, or what the address names: a battle, the search for an opponent, a friend, a group, the teacher or one of the ten AI players. */
export function Battle({ t, locale, back }: { t: Ui; locale: string; back: string }) {
  const asked = useAsked(), { arena } = useProgress(), id = asked?.get("id"), go = asked?.get("go"), room = cleanCode(asked?.get("room")), [run, again] = useState(0);
  const count = cleanCount(asked?.get("n") ?? arena.count), level = cleanLevel(asked?.get("l") ?? arena.level);
  if (id) return <Duel key={id} id={id} join={asked?.get("join") === "1"} t={t} locale={locale} />;
  if (room) return <PartyRoom key={room} code={room} t={t} locale={locale} />;
  if (go === "party" || asked?.has("room")) return <PartyDoor t={t} back={back} />;
  if (go === "bot") return <BotDuel key={`${asked?.get("who")}-${run}`} who={isCast(asked?.get("who")) ? asked!.get("who") as CastId : null} count={count} level={level} again={() => again(run + 1)} t={t} locale={locale} />;
  if (go === "random") return <Seek count={count} level={level} t={t} />;
  return go === "friend" ? <Friend key={asked?.get("to")} first={asked?.get("to") ?? null} t={t} back={back} /> : <BattleHome t={t} />;
}

/** Calls somebody by username, or sends a link. */
function Friend({ first, t, back }: { first: string | null; t: Ui; back: string }) {
  const me = useMe(), p = useProgress(), router = useGo();
  const [text, setText] = useState(first ?? ""), [found, setFound] = useState<(Person & { now: number }) | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false), card = useRef<HTMLDivElement>(null);
  useEffect(() => { follow(true); }, []);
  useEffect(() => { if (found) card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [found?.user]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = async (name: string) => {
    const user = username(name); setError(null); if (!user) { setFound(null); return setError(name ? "nobody" : null); } if (user === me.user) { setFound(null); return setError("self"); }
    setBusy(true); const got = await find(user); setBusy(false); if (typeof got === "string") { setFound(null); setError(got); } else setFound(got);
  };
  useEffect(() => { if (first && me.user) void look(first); }, [first, !!me.user]); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the page opens
  const call = async (to?: string) => { if (busy) return; setBusy(true); setError(null); const got = await battle<View>("make", { to, count: p.arena.count, level: p.arena.level }); if (typeof got === "string") { setBusy(false); return setError(got); } router.push(`/battle?id=${got.id}`); };
  const mine = !!found && p.friends.includes(found.user);
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title={t.modeFriend} lead={t.battleLead} art="battle" back="/battle" backLabel={back} />
      {!me.user ? <section className="tile rise p-5 sm:p-7"><div className="mb-5 flex items-center gap-4"><Avatar photo={me.photo} look={p.look} frame={p.arena.frame} className="size-18" /><div><h2 className="text-xl font-semibold">{t.userPick}</h2><p className="mt-1 text-soft">{t.userWhy}</p></div></div><UserName t={t} /></section> : <>
        <form className="rise" onSubmit={(e) => { e.preventDefault(); void look(text); }}>
          <h2 className="mb-3 text-xl font-semibold">{t.friendFind}</h2>
          <div className="flex gap-2"><label className="flex min-h-13 min-w-0 flex-1 items-center rounded-2xl border-[1.5px] border-line bg-card px-4 text-lg focus-within:border-sky"><span aria-hidden className="text-soft">@</span><input value={text} maxLength={MAX_USER + 1} aria-label={t.friendFind} enterKeyHint="search" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="username" onChange={(e) => { setText(plain(e.target.value)); setError(null); }} className="min-w-0 flex-1 bg-transparent py-2 pl-0.5 placeholder:text-soft/60" /></label>
            <button className="btn px-5" disabled={busy || !text}><Icon name="magnifying-glass" className="size-5" />{t.friendGo}</button></div>
          {error && <p role="alert" className="mt-3 text-bad">{why(error, t)}</p>}
          {!found && p.friends.length > 0 && <div className="no-bar mt-3 flex gap-2 overflow-x-auto pb-1">{p.friends.slice(0, 12).map((f, i) => <button key={f} type="button" onClick={() => { setText(f); void look(f); }} className="chip rise shrink-0" style={turn(i)}>@{f}</button>)}</div>}
        </form>
        <div ref={card} className="mt-4 scroll-mb-24">{found && <PersonCard key={found.user} person={found} ago={found.now - found.seen} t={t}>
          <button type="button" aria-pressed={mine} onClick={() => update((x) => befriend(x, found.user))} className="chip mb-5"><Icon name={mine ? "check" : "plus"} className="size-5" />{mine ? t.isFriend : t.addFriend}</button>
          <Rules t={t} /><button type="button" className="btn mt-5 w-full text-lg" disabled={busy} onClick={() => void call(found.user)}><Icon name="paper-plane-tilt" className="size-5" />{t.callGo}</button>{!isHere(found.now - found.seen) && <p className="mt-3 text-center text-sm text-soft">{t.waitsOff}</p>}</PersonCard>}</div>
        {!found && <section className="tile rise mt-4 p-5 sm:p-6"><p className="mb-5 text-soft">{t.linkWhy}</p><Rules t={t} /><button type="button" className="btn btn-soft mt-5 w-full" disabled={busy} onClick={() => void call()}><Icon name="share" className="size-5" />{t.linkGo}</button></section>}
        <Link href="/profile" className="mx-auto mt-6 flex min-h-11 w-fit items-center gap-2 text-soft hover:text-ink"><Avatar photo={me.photo} look={p.look} className="size-8" />@{me.user}</Link>
      </>}
    </div>
  );
}
