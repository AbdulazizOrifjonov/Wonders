"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { active, has, OPEN } from "@/lib/plans";
import { badges, GOALS, MAX_NAME, pickLook, standing, streak, week } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { useBoss } from "@/lib/admin";
import { follow, setMail, useMe } from "@/lib/useMe";
import { useNow } from "@/lib/useNow";
import { update, useProgress } from "@/lib/useProgress";
import { Art, Turning } from "./Art";
import { BotArt } from "./BotArt";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { Install } from "./Install";
import type { Stop } from "./JourneyMap";
import { Person } from "./Live";
import { LIGHT, Looks } from "./Looks";
import { Rank } from "./PersonCard";
import { PostCard } from "./News";
import { PhotoPick } from "./PhotoPick";
import { PocketStuck } from "./Pocket";
import { day } from "./Premium";
import { Ring } from "./Ring";
import { Sheet } from "./Sheet";
import { UpdateCard, UpdateRow } from "./Update";
import { UserName } from "./UserName";
import { Dot } from "./Dot";
import { handle } from "@/lib/first";
import { stageShort } from "@/lib/stageName";
import { useNameDue } from "@/lib/useNameDue";

const DAYS = { uz: ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"], ru: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };

/** The name and the surname are kept as one line: what comes after the first word is the surname. */
function Names({ name, t }: { name: string; t: Ui }) {
  const [both, setBoth] = useState(() => { const [first, ...rest] = name.trim().split(/\s+/); return [first, rest.join(" ")]; });
  const put = (i: number, text: string) => { const next = both.map((x, k) => (k === i ? text : x)); setBoth(next); update((x) => ({ ...x, name: next.map((s) => s.trim()).filter(Boolean).join(" ").slice(0, MAX_NAME) })); };
  return <div className="grid gap-3 sm:grid-cols-2">{[t.yourName, t.yourSurname].map((label, i) => <label key={label}><span className="mb-2 block font-medium">{label}</span><input value={both[i]} maxLength={i ? 24 : 20} autoComplete={i ? "family-name" : "given-name"} onChange={(e) => put(i, e.target.value)} className="min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 text-lg focus:border-sky" /></label>)}</div>;
}

/** Nobody has to give an address. It is sent once it is whole. */
function Mail({ t }: { t: Ui }) {
  const { mail } = useMe(), [text, setText] = useState(mail), [bad, setBad] = useState(false);
  const save = () => { const x = text.trim(), good = !x || /^[^\s@<>"']+@[^\s@<>"']+\.[A-Za-z]{2,}$/.test(x); setBad(!good); if (good) setMail(x.toLowerCase()); };
  const last = useRef(save); last.current = save; useEffect(() => () => last.current(), []); // the window may close without the field being left
  return <label className="mt-4 block"><span className="mb-2 block font-medium">{t.yourMail}</span><input type="email" value={text} maxLength={80} autoComplete="email" aria-invalid={bad} onChange={(e) => { setText(e.target.value); setBad(false); }} onBlur={save} className="min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 text-lg focus:border-sky" /><span className={`mt-2 block text-sm ${bad ? "text-bad" : "text-soft"}`}>{bad ? t.mailBad : t.mailNote}</span></label>;
}

export function Profile({ stops, journey, t, locale }: { stops: Stop[]; journey: string; t: Ui; locale: "uz" | "ru" | "en" }) {
  const p = useProgress(), now = useNow(), days = week(p, now), today = days[6].count, on = active(p.premium, now) ? p.premium : null;
  const known = new Set(p.cards.filter((c) => c.box > 0).map((c) => c.id));
  const [edit, setEdit] = useState(false), awards = badges(p, now), name = p.name.trim(), me = useMe(), boss = useBoss(), rank = standing(p), due = useNameDue();
  const shut = () => { setEdit(false); follow(true); }; // others see the new name at once
  const top = Math.max(p.goal * 1.25, ...days.map((d) => d.count));
  const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;
  const rows: [string, string, string, string?][] = [["/level", "graduation-cap", p.test ? t.levelRow : t.levelTitle, p.test ? stageShort(p.test.level, t) : undefined], ["/journey", "map-trifold", journey], ["/library", "books", t.myWords, String(p.saved.length)], ["/settings", "globe-hemisphere-west", t.language, { uz: "O'zbekcha", ru: "Русский", en: "English" }[locale]]], after: typeof rows = [["/settings", "gear-six", t.systemSettings], ["/install", "download-simple", t.installApp], ["/news", "megaphone", t.news], ["/support", "lifebuoy", t.help], ["/sources", "info", t.sources]];
  const row = ([href, icon, name, value]: (typeof rows)[number]) => <li key={name}><Link href={href} className="tile tap flex min-h-16 items-center gap-4 px-5 text-lg"><Icon name={icon} className="size-7 text-blue" /><span className="flex-1">{name}</span>{value && <span className="text-base text-soft">{value}</span>}<Icon name="caret-right" className="size-5 text-soft" /></Link></li>;
  return (
    <div className="mx-auto max-w-3xl">
      <header className={`text-center ${has(p.premium, now) ? "pt-11 sm:pt-8" : ""}`}>
        <div className="relative mx-auto w-fit">
          <Ring share={today / p.goal} width={4} className="pop mx-auto size-56 sm:size-64"><span className={`block size-48 overflow-hidden rounded-full sm:size-55 ${LIGHT}`}>{me.photo ? <img src={me.photo} alt="" className="pop size-full rounded-full object-cover" /> : edit ? <Art name={p.look} className="size-48 translate-y-[5%] scale-[1.12] sm:size-55" /> : <Person name={p.look} mood="hello" className="top-[1%] -left-[7%] size-[114%]" />}</span></Ring>
          {has(p.premium, now) && <Turning name="crown" className="absolute -top-13 left-1/2 w-24 -translate-x-1/2" />}
          <button type="button" onClick={() => setEdit(true)} aria-label={t.editLook} title={t.editLook} className="round absolute right-1 bottom-3 bg-fill text-white shadow-[0_10px_20px_-8px_#0b2f83cc]"><Icon name="pencil-simple" className="size-5" /></button>
        </div>
        <h1 className="rise mt-4 text-2xl font-bold break-words sm:text-3xl">{name ? t.hello.replace("{n}", name) : t.yourProfile}</h1>
        <button type="button" onClick={() => setEdit(true)} className="mt-1 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-lg text-blue">{me.user ? `@${me.user}` : <><Icon name="plus" className="size-5" /><span className="relative">{t.userPick}{due && <span className="absolute top-0.5 -right-3 size-2.5 rounded-full bg-[#e5253f]" />}</span></>}</button>
        <div className="mx-auto mt-2 max-w-64"><Rank level={rank.level} t={t} /><span className="mt-2.5 block h-2 overflow-hidden rounded-full bg-tint"><span className="grow-x block h-full rounded-full bg-fill dark:bg-sky" style={{ width: `${Math.max(3, ((rank.xp - rank.from) / (rank.to - rank.from)) * 100)}%` }} /></span><span className="mt-1.5 block text-sm text-soft">{t.toNext.replace("{n}", String(rank.to - rank.xp))}</span></div>
        <dl className="mt-5 grid grid-cols-3 divide-x divide-line">{([[t.streakName, streak(p, now), "flame"], [t.goal, null, "target"], [t.learnedWords, known.size, "trophy"]] as const).map(([name, value, art], i) => (
          <div key={name} className="rise flex flex-col-reverse items-center px-1" style={turn(i + 1)}><dt className="text-sm text-soft sm:text-base">{name}</dt><dd className="flex items-center gap-2 text-2xl font-bold sm:text-3xl"><Art name={art} className="hidden size-12 sm:block" />{value === null ? <span><Count to={today} /><span className="text-base font-medium text-soft">/{p.goal}</span></span> : <Count to={value} />}</dd></div>))}</dl>
        <Link href="/practice" className="btn rise mt-6 w-full max-w-md text-lg" style={turn(4)}>{today ? t.goOn : t.go}<Icon name="arrow-right" className="size-5" /></Link>
      </header>

      {boss && <Link href="/admin" className="tile tap rise mt-7 flex items-center gap-4 p-4 pr-5"><span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-tint"><Icon name="shield-check" className="size-8 text-blue" /></span><b className="flex-1 text-xl font-semibold">Admin panel</b><Icon name="caret-right" className="size-5 text-soft" /></Link>}
      {due && <button type="button" onClick={() => setEdit(true)} className="tile tap rise mt-7 flex w-full items-center gap-4 p-4 pr-5 text-left"><span className="relative grid size-13 shrink-0 place-items-center rounded-2xl bg-tint"><Icon name="user-circle" className="size-8 text-blue" /><Dot /></span><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{t.nameDue}</b><span className="mt-0.5 block text-sm text-soft text-pretty">{t.nameDueText}</span></span><Icon name="caret-right" className="size-5 text-soft" /></button>}
      <PostCard t={t} />
      <UpdateCard t={t} locale={locale} />
      <Install t={t} className="mt-7" />
      <PocketStuck t={t} />
      <Link href="/premium" className="shine rise relative mt-7 flex items-center gap-4 overflow-hidden rounded-3xl bg-linear-to-r from-navy to-fill p-6 text-white sm:px-8" style={turn(5)}><span className="flex-1"><b className="block text-xl font-semibold text-balance">{t.premiumTitle}</b><span className="mt-1 flex items-center gap-1 text-white/85">{OPEN ? t.premiumAlready : on ? `${t.premiumIsOn}, ${t.until.replace("{date}", day(on.until))}` : t.heroPremiumGo}<Icon name="caret-right" className="size-4" /></span></span><Art name="crown" className="float -my-5 size-28 sm:size-32" /></Link>

      <div className="later mt-4 grid gap-4 md:grid-cols-2">
        <section className="tile rise p-5 sm:p-6" style={turn(6)}>
          <h2 className="font-semibold">{t.thisWeek}</h2>
          <div className="relative mt-8 h-40 border-b border-line">
            <span className="absolute inset-x-0 border-t-[1.5px] border-dashed border-soft/70" style={{ bottom: `${(p.goal / top) * 100}%` }}><span className="absolute right-0 bottom-0.5 text-xs text-soft">{t.goal}: {p.goal}</span></span>
            <ul className="absolute inset-0 grid grid-cols-7">{days.map((d, i) => (
              <li key={d.at} tabIndex={0} aria-label={`${DAYS[locale][new Date(d.at).getDay()]}: ${d.count} ${t.answers}`} className="group flex flex-col items-center justify-end rounded-lg">
                <span className={`mb-1 text-sm font-semibold transition-opacity ${i === 6 ? "" : "opacity-0 group-hover:opacity-100 group-focus:opacity-100"}`}>{d.count}</span>
                <span className={`grow-y w-6 max-w-[70%] rounded-t-[4px] transition-colors ${i === 6 ? "bg-fill dark:bg-sky" : "bg-[#7fa9ee] group-hover:bg-fill dark:bg-[#3c66b8]"}`} style={{ height: d.count ? `max(4px, ${(d.count / top) * 88}%)` : 0, "--i": i } as React.CSSProperties} /></li>))}</ul>
          </div>
          <ul aria-hidden className="mt-2 grid grid-cols-7 text-center text-xs text-soft sm:text-sm">{days.map((d, i) => <li key={d.at} className={i === 6 ? "font-semibold text-ink" : ""}>{DAYS[locale][new Date(d.at).getDay()]}</li>)}</ul>
          <fieldset className="mt-5"><legend className="mb-2 text-sm text-soft">{t.goal}</legend><div className="flex gap-2">{[...new Set([...GOALS, p.goal])].sort((a, b) => a - b).map((g) => <button key={g} type="button" aria-pressed={p.goal === g} onClick={() => update((x) => ({ ...x, goal: g }))} className="chip flex-1 justify-center px-0">{g}</button>)}</div><Link href="/start" className="mt-3 flex min-h-10 w-fit items-center gap-1.5 font-semibold text-blue"><Icon name="calendar-check" className="size-5" />{p.plan ? t.planEdit : t.planGo}</Link></fieldset>
        </section>
        <section className="tile rise p-5 sm:p-6" style={turn(7)}>
          <h2 className="font-semibold">{t.byLevelLearned}</h2>
          <ul className="mt-5 space-y-4">{stops.map((s, i) => { const n = s.words.filter((w) => known.has(w)).length; return (
            <li key={s.level}><Link href="/journey" className="group block"><span className="mb-1.5 flex items-baseline gap-2"><b className="font-semibold">{s.level}</b><span className="flex-1 truncate text-sm text-soft">{s.place}</span><span className="text-sm"><Count to={n} />/{s.words.length}</span></span>
              <span className="block h-2 overflow-hidden rounded-full bg-tint">{n > 0 && <span className="grow-x block h-full rounded-full bg-fill dark:bg-sky" style={{ width: `${(n / s.words.length) * 100}%`, "--i": i } as React.CSSProperties} />}</span></Link></li>); })}</ul>
        </section>
      </div>

      <section className="tile later mt-4 p-5 sm:p-6">
        <h2 className="flex items-baseline justify-between font-semibold">{t.awards}<span className="text-base font-medium text-soft">{awards.filter((a) => a.done).length}/{awards.length}</span></h2>
        <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4">{awards.map((a, i) => (
          <li key={a.id} className="flex flex-col items-center text-center"><Art name={a.art} className={`size-20 ${a.done ? "pop" : "opacity-45 grayscale"}`} late /><span className={`mt-2 text-sm leading-tight ${a.done ? "font-semibold" : "text-soft"}`}>{t[`badge_${a.id}`]}</span>
            {a.done ? <span className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-good"><Icon name="check" className="size-4" />{t.done}</span> : <span className="mt-1.5 flex w-full max-w-28 items-center gap-2 text-xs text-soft"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-tint">{a.have > 0 && <span className="grow-x block h-full rounded-full bg-fill dark:bg-sky" style={{ width: `${(a.have / a.need) * 100}%`, "--i": i } as React.CSSProperties} />}</span>{a.have}/{a.need}</span>}</li>))}</ul>
      </section>

      <Link href="/tutor" className="tile tap mt-4 flex items-center gap-4 overflow-hidden p-4 pr-5"><BotArt className="-my-2 size-20 shrink-0" /><span className="min-w-0 flex-1"><b className="block text-xl font-semibold">{t.tutor}</b><span className="text-soft">{t.tutorAsk}</span></span><Icon name="caret-right" className="size-5 text-soft" /></Link>
      <ul className="later mt-3 space-y-3">{rows.map(row)}<UpdateRow t={t} locale={locale} />{after.map(row)}</ul>

      <Sheet open={edit} onClose={shut} title={t.editLook} close={t.close} full>
        <PhotoPick t={t} />
        <section className="mt-6"><h3 className="mb-2 font-medium">{me.user ? "Username" : t.userPick}</h3>{edit && <UserName t={t} first={me.user ? undefined : handle(p.name)} />}</section>
        <form className="mt-6" noValidate onSubmit={(e) => { e.preventDefault(); shut(); }}>
          {edit && <Names name={p.name} t={t} />}
          {edit && me.user && <Mail key={me.user} t={t} />}
          {!me.user && <p className="mt-2 text-sm text-soft">{t.nameNote}</p>}
          <fieldset className="mt-5"><legend className="mb-3 font-medium">{t.orLook}</legend>
            {me.photo ? <p className="mb-3 text-sm text-soft">{t.lookHidden}</p> : edit && <div className={`mb-3 overflow-hidden rounded-3xl ${LIGHT}`}><Person name={p.look} mood="hello" className="mt-2 h-44" /></div>}
            <Looks value={p.look} onPick={(l) => update((x) => pickLook(x, l))} group="look" t={t} /></fieldset>
          <button className="btn mt-6 w-full">{t.done}</button>
        </form>
      </Sheet>
    </div>
  );
}
