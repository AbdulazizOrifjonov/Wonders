"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminText } from "@/content/admin";
import { admin, enter, type Answers } from "@/lib/admin";
import { written } from "@/lib/day";
import { openable } from "@/lib/heic";
import type { News } from "@/lib/news";
import { BOSS, PICTURE, TEXT, ticketIn, TITLE } from "@/lib/owner";
import type { Person } from "@/lib/players";
import type { Ui } from "@/lib/ui";
import { find, photoOf, useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { Avatar } from "./Avatar";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { NewsItem } from "./News";
import { isHere, PersonCard, seenText } from "./PersonCard";
import { QrScan } from "./QrScan";
import { Sheet } from "./Sheet";
import { UserName } from "./UserName";

type Props = { a: AdminText; t: Ui; locale: "uz" | "ru" | "en" };
const FIELD = "min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 py-3 text-lg focus:border-sky", LIVE = 15_000, SHORT = 6;

export function Admin({ a, t, locale }: Props) {
  const me = useMe(), [state, setState] = useState<Answers["look"] | string | null>(null), [tab, setTab] = useState<"stats" | "users" | "news">("stats"), turn = useRef(0);
  const look = useCallback(async () => { const mine = ++turn.current; setState((was) => (typeof was === "string" ? null : was)); const got = await admin("look"); if (mine === turn.current) setState(got); }, []);
  const come = useCallback(async (ticket: string) => { const mine = ++turn.current; setState(null); const bad = await enter(ticket); if (mine !== turn.current) return; if (!bad) return void look(); const got = bad === "ticket" ? await admin("look") : bad; if (mine === turn.current) setState(typeof got === "string" ? bad : got); }, [look]); // an old code does not shut out a device that is in already
  useEffect(() => {
    const start = () => { const ticket = ticketIn(location.hash); if (!ticket) return false; history.replaceState(null, "", location.pathname); void come(ticket); return true; }; // the camera of the phone has opened the page by itself
    if (!start()) void look(); const onHash = () => void start(); addEventListener("hashchange", onHash); return () => removeEventListener("hashchange", onHash);
  }, [me.user, me.key, look, come]);
  useEffect(() => {
    if (typeof state !== "object" || !state) return;
    const timer = setInterval(async () => { if (document.hidden) return; const got = await admin("now"); if (typeof got !== "string") setState((was) => (was && typeof was === "object" ? { ...was, ...got, days: was.days.map((d, i) => (i === 13 ? { ...d, n: Math.max(d.n, got.today) } : d)) } : was)); }, LIVE);
    return () => clearInterval(timer);
  }, [typeof state]);
  if (state === null) return <p role="status" className="text-center text-soft">{a.load}</p>;
  if (state === "name") return <OwnName a={a} onDone={look} />;
  if (state === "net" || state === "store" || state === "many") return <Box title={state === "many" ? a.many : a.net}><button type="button" onClick={look} className="btn w-full">{a.again}</button></Box>;
  if (typeof state === "string") return <Door a={a} t={t} state={state} boss={me.user === BOSS} onTicket={come} onDone={look} />;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div role="tablist" className="no-bar flex gap-2 overflow-x-auto">{([["stats", a.stats, "gauge"], ["users", a.users, "users"], ["news", a.newsTab, "megaphone"]] as const).map(([id, name, icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`chip shrink-0 ${tab === id ? "bg-fill text-white" : ""}`}><Icon name={icon} className="size-5" />{name}</button>)}</div>
      {tab === "stats" ? <><Numbers all={state} a={a} onFresh={look} onUsers={() => setTab("users")} /><Users a={a} t={t} locale={locale} short onAll={() => setTab("users")} /><Days all={state} a={a} locale={locale} /></> : tab === "users" ? <Users a={a} t={t} locale={locale} /> : <Write a={a} t={t} locale={locale} />}
    </div>
  );
}
/** The way in: a ticket from the owner's computer, read by the camera; the password too, when one is set in Vercel. */
function Door({ a, t, state, boss, onTicket, onDone }: { a: AdminText; t: Ui; state: string; boss: boolean; onTicket: (ticket: string) => void; onDone: () => void }) {
  const [scan, setScan] = useState(false), old = state === "ticket";
  return (
    <Box title={old ? a.old : a.door} text={old ? a.oldText : a.onlyOwner}>
      <ol className="space-y-3">{[a.step1, a.step2, a.step3].map((s, i) => <li key={s} className="flex gap-3"><b className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-blue">{i + 1}</b><span className="pt-1">{s}</span></li>)}</ol>
      <button type="button" onClick={() => setScan(true)} className="btn mt-5 w-full"><Icon name="qr-code" />{a.scan}</button>
      {boss && state === "who" ? <details className="mt-5 border-t border-line pt-4"><summary className="min-h-11 cursor-pointer py-2 font-medium text-blue">{a.byWord}</summary><p className="mb-4 text-soft">{a.wrongText}</p><UserName t={t} first={BOSS} onDone={onDone} /></details> : !boss && <Link href="/profile" className="btn btn-soft mt-3 w-full">{a.toProfile}</Link>}
      {scan && <QrScan t={t} hint={a.scanHint} onText={(text) => { const ticket = ticketIn(text); if (ticket) onTicket(ticket); return !!ticket; }} onClose={() => setScan(false)} />}
    </Box>
  );
}
const Box = ({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) => <section className="tile rise mx-auto max-w-xl p-5 sm:p-7"><h2 className="text-xl font-semibold text-balance">{title}</h2>{text && <p className="mt-2 text-soft text-pretty">{text}</p>}<div className="mt-5">{children}</div></section>;
function OwnName({ a, onDone }: { a: AdminText; onDone: () => void }) {
  const p = useProgress(), [name, setName] = useState(p.name);
  return <Box title={a.name} text={a.nameText}><form onSubmit={(e) => { e.preventDefault(); update((x) => ({ ...x, name: name.trim() })); setTimeout(onDone, 50); }}><label><span className="mb-2 block font-medium">{a.nameLabel}</span><input value={name} maxLength={40} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className={FIELD} /></label><button className="btn mt-4 w-full">{a.check}</button></form></Box>;
}

function Numbers({ all, a, onFresh, onUsers }: { all: Answers["look"]; a: AdminText; onFresh: () => void; onUsers: () => void }) {
  const n = ([[a.today, all.today], [a.week, all.week], [a.month, all.month], [a.devices, all.all], [a.fresh, all.fresh], [a.joined, all.joined], [a.games, all.games], [a.gamesAll, all.gamesAll]] as const);
  return (
    <>
      {!all.lasting && <p className="tile flex gap-3 p-4 text-pretty"><Icon name="warning-circle" className="size-6 shrink-0 text-blue" />{a.forget}</p>}
      <section className="tile rise p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4"><div aria-live="polite"><h2 className="flex items-center gap-2 font-medium text-soft"><span aria-hidden className={`size-3 rounded-full ${all.online ? "animate-pulse bg-good motion-reduce:animate-none" : "bg-line"}`} />{a.online}</h2><p className="mt-1 text-6xl font-bold tabular-nums"><Count to={all.online} /></p><p className="mt-1 text-sm text-soft">{a.live}</p></div>
          <button type="button" onClick={onFresh} aria-label={a.again} title={a.again} className="round"><Icon name="arrows-clockwise" className="size-5" /></button></div>
        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-5 sm:grid-cols-4">{n.map(([name, value]) => <div key={name} className="flex flex-col-reverse justify-end"><dt className="text-sm text-soft">{name}</dt><dd className="text-3xl font-bold tabular-nums"><Count to={value} /></dd></div>)}</dl>
        <button type="button" onClick={onUsers} className="tap mt-6 flex w-full items-center gap-3 rounded-2xl bg-tint p-4 text-left"><Icon name="users" className="size-7 text-blue" /><span className="flex-1 font-semibold">{a.named}</span><b className="text-2xl tabular-nums"><Count to={all.users} /></b><Icon name="caret-right" className="size-5 text-soft" /></button>
        <p className="mt-4 text-sm text-soft text-pretty">{a.counted}</p>
      </section>
    </>
  );
}
function Days({ all, a, locale }: { all: Answers["look"]; a: AdminText; locale: Props["locale"] }) {
  const top = Math.max(1, ...all.days.map((d) => d.n)), best = all.days.findIndex((d) => d.n === top), day = (d: string, long = false) => (long ? written(new Date(`${d}T12:00`).getTime(), locale) : String(+d.slice(8)));
  return (
      <section className="tile rise p-5 sm:p-7" style={{ "--i": 2 } as React.CSSProperties}>
        <h2 className="text-xl font-semibold">{a.chart}</h2><p className="text-sm text-soft">{a.chartNote}</p>
        <ul className="mt-6 grid h-44 grid-cols-[repeat(14,minmax(0,1fr))] border-b border-line">{all.days.map((d, i) => (
          <li key={d.day} tabIndex={0} aria-label={`${day(d.day, true)}: ${d.n}`} className="group relative flex flex-col items-center justify-end rounded-lg">
            <span aria-hidden className="pointer-events-none absolute -top-7 z-10 hidden rounded-lg bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-card group-hover:block group-focus:block">{day(d.day, true)}: {d.n}</span>
            <span aria-hidden className={`mb-1 text-xs font-semibold tabular-nums ${d.n && (i === 13 || i === best) ? "" : "opacity-0"}`}>{d.n}</span>
            <span aria-hidden className={`grow-y w-full max-w-6 min-w-1.5 rounded-t-[4px] ${i === 13 ? "bg-fill dark:bg-sky" : "bg-[#7fa9ee] group-hover:bg-fill dark:bg-[#3c66b8]"}`} style={{ height: d.n ? `max(4px, ${(d.n / top) * 84}%)` : 0, width: "calc(100% - 4px)", "--i": i } as React.CSSProperties} /></li>))}</ul>
        <ul aria-hidden className="mt-2 grid grid-cols-[repeat(14,minmax(0,1fr))] text-center text-xs text-soft tabular-nums">{all.days.map((d, i) => <li key={d.day} className={i === 13 ? "font-semibold text-ink" : ""}>{day(d.day)}</li>)}</ul>
      </section>
  );
}

/** Everybody with a username; `short`: those who were here last. */
function Users({ a, t, locale, short, onAll }: Props & { short?: boolean; onAll?: () => void }) {
  const [ask, setAsk] = useState(""), [by, setBy] = useState<"seen" | "new" | "top">("seen"), [got, setGot] = useState<Answers["users"] | string | null>(null), [who, setWho] = useState<{ person: Person; ago: number; since: number; mail?: string } | null>(null), turn = useRef(0);
  const load = useCallback(async (find: string, from = 0) => { const mine = ++turn.current, next = await admin("users", { find, from, by }); if (mine !== turn.current) return; setGot((was) => (from && typeof next === "object" && was && typeof was === "object" ? { ...next, users: [...was.users, ...next.users.filter((u) => !was.users.some((x) => x.user === u.user))] } : next)); }, [by]);
  useEffect(() => { const timer = setTimeout(() => void load(ask), ask ? 350 : 0); return () => clearTimeout(timer); }, [ask, load]);
  const open = async (u: Answers["users"]["users"][number]) => { const p = await find(u.user); if (typeof p !== "string") setWho({ person: p, ago: p.now - p.seen, since: u.since, mail: u.mail }); };
  return (
    <section className="tile rise p-5 sm:p-7" style={{ "--i": 1 } as React.CSSProperties}>
      <h2 className="flex items-baseline justify-between gap-3 text-xl font-semibold">{short ? a.lately : a.users}{got && typeof got === "object" && <span className="text-base font-medium text-soft tabular-nums">{got.all}</span>}</h2>
      {!short && <><label className="mt-4 flex min-h-13 items-center gap-3 rounded-2xl border-[1.5px] border-line bg-paper px-4 focus-within:border-sky"><Icon name="magnifying-glass" className="size-5 shrink-0 text-blue" /><input type="search" value={ask} maxLength={60} aria-label={a.find} placeholder={a.find} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setAsk(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-lg placeholder:text-soft/70" /></label>
        <div role="group" aria-label={a.order} className="no-bar mt-3 flex gap-2 overflow-x-auto">{([["seen", a.bySeen], ["new", a.byNew], ["top", a.byTop]] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={by === id} onClick={() => setBy(id)} className={`chip shrink-0 ${by === id ? "bg-fill text-white" : ""}`}>{name}</button>)}</div></>}
      {!got ? <p role="status" className="mt-5 text-soft">{a.load}</p> : typeof got === "string" ? <p role="alert" className="mt-5 text-bad">{a.net}</p> : !got.users.length ? <p className="mt-5 text-soft">{ask ? a.nobody : a.nobodyYet}</p> : (
        <ul className="mt-3 divide-y divide-line">{(short ? got.users.slice(0, SHORT) : got.users).map((u) => { const ago = got.now - u.seen; return (
          <li key={u.user}><button type="button" onClick={() => void open(u)} className="flex w-full items-center gap-3.5 rounded-2xl py-3 text-left hover:bg-tint/60 sm:px-2"><Avatar photo={photoOf(u)} look={u.look} here={isHere(ago)} className="size-13" />
            <span className="min-w-0 flex-1"><b className="block truncate font-semibold">@{u.user}</b><span className="block truncate text-sm text-soft">{u.name || a.noName}{u.mail && `, ${u.mail}`}</span></span>
            <span className="shrink-0 text-right text-sm"><span className={`block ${isHere(ago) ? "font-medium text-good" : "text-soft"}`}>{seenText(ago, t)}</span><span className="block text-soft">{by === "new" ? a.since.replace("{d}", written(u.since, locale)) : a.level.replace("{n}", String(u.level))}</span></span></button></li>); })}</ul>)}
      {short ? got && typeof got === "object" && got.all > SHORT && <button type="button" onClick={onAll} className="btn btn-soft mt-4 w-full">{a.everybody}</button> : got && typeof got === "object" && got.users.length < got.all && <button type="button" onClick={() => void load(ask, got.users.length)} className="btn btn-soft mt-4 w-full">{a.more}</button>}
      <Sheet open={!!who} onClose={() => setWho(null)} title={a.card} close={t.close}>{who && <><PersonCard person={who.person} ago={who.ago} t={t} /><p className="mt-4 flex items-center gap-2 break-all"><Icon name="envelope" className="size-5 shrink-0 text-blue" />{who.mail || <span className="text-soft">{a.noMail}</span>}</p><p className="mt-2 flex items-center gap-2"><Icon name="calendar-check" className="size-5 shrink-0 text-blue" />{a.since.replace("{d}", written(who.since, locale, true))}</p></>}</Sheet>
    </section>
  );
}

/** At most 1280 points wide, and as good as fits into one piece of news. */
async function shrunk(file: Blob): Promise<string | null> {
  const good = await openable(file); if (!good) return null; const url = URL.createObjectURL(good), img = new Image(); img.src = url;
  try { await img.decode(); let wide = Math.min(1280, img.naturalWidth); const c = document.createElement("canvas"), g = c.getContext("2d")!;
    for (const q of [0.84, 0.74, 0.64, 0.6, 0.55, 0.5]) { c.width = wide; c.height = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * wide)); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height); const data = c.toDataURL("image/jpeg", q); if (data.length <= PICTURE) return data; if (q < 0.7) wide = Math.round(wide * 0.75); }
    return null; } catch { return null; } finally { URL.revokeObjectURL(url); }
}
function Write({ a, t, locale }: Props) {
  const [all, setAll] = useState<News[] | null>(null), [title, setTitle] = useState(""), [text, setText] = useState(""), [link, setLink] = useState(""), [photo, setPhoto] = useState<string | null>(null), [note, setNote] = useState<{ bad: boolean; text: string } | null>(null), [busy, setBusy] = useState(false), [sure, setSure] = useState(""), file = useRef<HTMLInputElement>(null);
  useEffect(() => { void admin("list").then((x) => { if (typeof x !== "string") setAll(x.news); }); }, []);
  const why = (e: string) => ({ title: a.badTitle, link: a.badLink, photo: a.photoBad })[e] ?? a.net;
  const publish = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return; if (!title.trim()) return setNote({ bad: true, text: a.badTitle }); setBusy(true); setNote(null);
    const got = await admin("news", { title, text, link: link.trim(), photo }); setBusy(false); if (typeof got === "string") return setNote({ bad: true, text: why(got) });
    setAll(got.news); setTitle(""); setText(""); setLink(""); setPhoto(null); setNote({ bad: false, text: a.out });
  };
  const take = async (f?: File) => { if (!f) return; setBusy(true); const data = await shrunk(f); setBusy(false); if (data) { setPhoto(data); setNote(null); } else setNote({ bad: true, text: a.photoBad }); };
  const drop = async (id: string) => { setSure(""); const got = await admin("drop", { id }); if (typeof got === "string") setNote({ bad: true, text: why(got) }); else setAll(got.news); };
  return (
    <>
      <section className="tile rise p-5 sm:p-7" >
        <h2 className="text-xl font-semibold">{a.add}</h2>
        <form onSubmit={publish} noValidate className="mt-4 space-y-4">
          <label className="block"><span className="mb-2 block font-medium">{a.title}</span><input value={title} maxLength={TITLE} onChange={(e) => setTitle(e.target.value)} className={FIELD} /></label>
          <label className="block"><span className="mb-2 block font-medium">{a.text}</span><textarea value={text} maxLength={TEXT} rows={5} onChange={(e) => setText(e.target.value)} className={`${FIELD} resize-y`} /></label>
          <label className="block"><span className="mb-2 block font-medium">{a.link}</span><input value={link} maxLength={400} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setLink(e.target.value)} className={FIELD} /><span className="mt-2 block text-sm text-soft">{a.linkNote}</span></label>
          {photo && <img src={photo} alt="" className="max-h-72 w-full rounded-2xl object-cover" />}
          <div className="flex flex-wrap gap-3"><button type="button" onClick={() => file.current?.click()} className="chip"><Icon name="image-square" className="size-5" />{a.photo}</button>{photo && <button type="button" onClick={() => setPhoto(null)} className="chip text-bad"><Icon name="trash" className="size-5" />{a.photoDrop}</button>}<input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} /></div>
          <button disabled={busy} className="btn w-full"><Icon name="megaphone" className="size-5" />{a.publish}</button>
          {note && <p role={note.bad ? "alert" : "status"} className={note.bad ? "text-bad" : "text-good"}>{note.text}</p>}
        </form>
      </section>
      <section><h2 className="mt-8 mb-4 text-xl font-semibold">{a.news}</h2>
        {!all ? <p role="status" className="text-soft">{a.load}</p> : !all.length ? <p className="text-soft">{a.none}</p> : <ul className="space-y-4">{all.map((n) => <li key={n.id}><NewsItem n={n} t={t} locale={locale}><div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">{sure === n.id ? <><span className="font-medium">{a.sure}</span><button type="button" onClick={() => void drop(n.id)} className="chip text-bad"><Icon name="trash" className="size-5" />{a.drop}</button><button type="button" onClick={() => setSure("")} className="chip">{a.keep}</button></> : <button type="button" onClick={() => setSure(n.id)} className="chip text-bad"><Icon name="trash" className="size-5" />{a.drop}</button>}</div></NewsItem></li>)}</ul>}
      </section>
    </>
  );
}
