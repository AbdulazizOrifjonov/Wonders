"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COUNTS, LEVELS, MAX, MAX_USER, MIN, plain, username } from "@/lib/arena";
import type { View } from "@/lib/duel";
import type { Person } from "@/lib/players";
import { standing } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { battle, find, follow, photoOf, useMe } from "@/lib/useMe";
import { useProgress } from "@/lib/useProgress";
import { Avatar } from "./Avatar";
import { Duel } from "./Duel";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { isHere, PersonCard, Rank } from "./PersonCard";
import { UserName, why } from "./UserName";

type Rules = { count: number; level: string };
/** The place where battles begin, or the battle that the address names. */
export function Battle({ t, locale, back }: { t: Ui; locale: string; back: string }) {
  const asked = useAsked(), id = asked?.get("id");
  return id ? <Duel key={id} id={id} join={asked?.get("join") === "1"} t={t} locale={locale} /> : <Lobby t={t} back={back} />;
}

function Lobby({ t, back }: { t: Ui; back: string }) {
  const me = useMe(), p = useProgress(), router = useRouter(), rank = standing(p);
  const [text, setText] = useState(""), [found, setFound] = useState<(Person & { now: number }) | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false), [rules, setRules] = useState<Rules>({ count: 30, level: "mix" });
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => { follow(true); }, []);
  useEffect(() => { if (found) card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [found?.user]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = async (name: string) => {
    const user = username(name); setError(null); if (!user) { setFound(null); return setError(name ? "nobody" : null); } if (user === me.user) { setFound(null); return setError("self"); }
    setBusy(true); const got = await find(user); setBusy(false); if (typeof got === "string") { setFound(null); setError(got); } else setFound(got);
  };
  const call = async (to?: string) => { if (busy) return; setBusy(true); setError(null); const got = await battle<View>("make", { to, ...rules }); if (typeof got === "string") { setBusy(false); return setError(got); } router.push(`/battle?id=${got.id}`); };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title={t.battle} lead={t.battleLead} art="battle" back="/library" backLabel={back} />
      {!me.user ? <section className="tile rise p-5 sm:p-7"><div className="mb-5 flex items-center gap-4"><Avatar photo={me.photo} look={p.look} className="size-18" /><div><h2 className="text-xl font-semibold">{t.userPick}</h2><p className="mt-1 text-soft">{t.userWhy}</p></div></div><UserName t={t} /></section> : <>
        <Link href="/profile" className="tile tap rise flex items-center gap-3 p-4 sm:gap-4"><Avatar photo={me.photo} look={p.look} className="size-14" /><span className="min-w-0 flex-1"><b className="block truncate text-lg font-semibold">@{me.user}</b><Rank level={rank.level} t={t} className="mt-1" /></span><Icon name="caret-right" className="size-5 text-soft" /></Link>
        <form className="rise mt-6" onSubmit={(e) => { e.preventDefault(); void look(text); }}>
          <h2 className="mb-3 text-xl font-semibold">{t.friendFind}</h2>
          <div className="flex gap-2"><label className="flex min-h-13 min-w-0 flex-1 items-center rounded-2xl border-[1.5px] border-line bg-card px-4 text-lg focus-within:border-sky"><span aria-hidden className="text-soft">@</span><input value={text} maxLength={MAX_USER + 1} aria-label={t.friendFind} enterKeyHint="search" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="username" onChange={(e) => { setText(plain(e.target.value)); setError(null); }} className="min-w-0 flex-1 bg-transparent py-2 pl-0.5 placeholder:text-soft/60" /></label>
            <button className="btn px-5" disabled={busy || !text}><Icon name="magnifying-glass" className="size-5" />{t.friendGo}</button></div>
          {error && <p role="alert" className="mt-3 text-bad">{why(error, t)}</p>}
        </form>
        <div ref={card} className="mt-4 scroll-mb-24">{found && <PersonCard key={found.user} person={found} ago={found.now - found.seen} t={t}><Choose rules={rules} set={setRules} t={t} /><button type="button" className="btn mt-5 w-full text-lg" disabled={busy} onClick={() => void call(found.user)}><Icon name="paper-plane-tilt" className="size-5" />{t.callGo}</button>{!isHere(found.now - found.seen) && <p className="mt-3 text-center text-sm text-soft">{t.waitsOff}</p>}</PersonCard>}</div>
        {!found && <section className="tile rise mt-4 p-5 sm:p-6"><p className="mb-5 text-soft">{t.linkWhy}</p><Choose rules={rules} set={setRules} t={t} /><button type="button" className="btn btn-soft mt-5 w-full" disabled={busy} onClick={() => void call()}><Icon name="share" className="size-5" />{t.linkGo}</button></section>}
        <h2 className="mt-9 mb-4 text-xl font-semibold">{t.lastFights}</h2>
        {p.fights.length === 0 ? <p className="tile p-5 text-soft">{t.fightsNone}</p> : <ul className="space-y-3">{p.fights.map((f) => <li key={f.id}><button type="button" onClick={() => { setText(f.user); void look(f.user); }} className="tile tap flex w-full items-center gap-4 p-3 pr-5 text-left"><Avatar photo={photoOf(f)} look={f.look} className="size-13" /><span className="min-w-0 flex-1"><b className="block truncate font-semibold">{f.name || `@${f.user}`}</b>{f.name && <span className="block truncate text-sm text-soft">@{f.user}</span>}</span><span className={`text-xl font-bold tabular-nums ${f.won ? "text-good" : f.mine === f.theirs ? "text-soft" : "text-bad"}`}>{f.mine} : {f.theirs}</span></button></li>)}</ul>}
      </>}
    </div>
  );
}

/** How many words, and which. */
function Choose({ rules, set, t }: { rules: Rules; set: (r: Rules) => void; t: Ui }) {
  return (
    <>
      <fieldset><legend className="mb-2 flex w-full items-baseline justify-between font-medium">{t.howMany}<b className="text-2xl font-bold text-blue tabular-nums">{rules.count}</b></legend>
        <input type="range" aria-label={t.howMany} min={MIN} max={MAX} step={5} value={rules.count} onChange={(e) => set({ ...rules, count: Number(e.target.value) })} className="h-8 w-full accent-fill" />
        <div className="mt-1 grid grid-cols-5 gap-2">{COUNTS.map((n) => <button key={n} type="button" aria-pressed={rules.count === n} onClick={() => set({ ...rules, count: n })} className="chip justify-center px-0">{n}</button>)}</div></fieldset>
      <fieldset className="mt-5"><legend className="mb-2 font-medium">{t.howHard}</legend><div className="flex flex-wrap gap-2">{["mix", ...LEVELS].map((l) => <button key={l} type="button" aria-pressed={rules.level === l} onClick={() => set({ ...rules, level: l })} className="chip justify-center">{l === "mix" ? t.mixed : l}</button>)}</div></fieldset>
    </>
  );
}
