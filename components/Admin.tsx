"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminText } from "@/content/admin";
import { admin, type Answers } from "@/lib/admin";
import { written } from "@/lib/day";
import { openable } from "@/lib/heic";
import type { News } from "@/lib/news";
import { BOSS, PICTURE, TEXT, TITLE } from "@/lib/owner";
import type { Person } from "@/lib/players";
import type { Ui } from "@/lib/ui";
import { find, photoOf, useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { Avatar } from "./Avatar";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { NewsItem } from "./News";
import { isHere, PersonCard, seenText } from "./PersonCard";
import { Sheet } from "./Sheet";
import { UserName } from "./UserName";

type Props = { a: AdminText; t: Ui; locale: "uz" | "ru" | "en" };
const FIELD = "min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 py-3 text-lg focus:border-sky", LIVE = 15_000;

export function Admin({ a, t, locale }: Props) {
  const me = useMe(), [awake, wake] = useState(false), [state, setState] = useState<Answers["look"] | string | null>(null);
  const look = useCallback(() => { setState((was) => (typeof was === "string" ? null : was)); void admin("look").then(setState); }, []);
  useEffect(() => wake(true), []);
  useEffect(() => { if (me.user === BOSS) look(); }, [me.user, me.key, look]);
  useEffect(() => {
    if (typeof state !== "object" || !state) return;
    const timer = setInterval(async () => { if (document.hidden) return; const got = await admin("now"); if (typeof got !== "string") setState((was) => (was && typeof was === "object" ? { ...was, ...got, days: was.days.map((d, i) => (i === 13 ? { ...d, n: Math.max(d.n, got.today) } : d)) } : was)); }, LIVE);
    return () => clearInterval(timer);
  }, [typeof state]);
  if (!awake) return null; // the first drawing knows nothing of this device
  if (me.user !== BOSS || state === "who") return me.user === BOSS ? <Box title={a.wrong} text={a.wrongText}><UserName t={t} first={BOSS} onDone={look} /></Box> : <Box title={a.onlyOwner}><Link href="/profile" className="btn w-full">{a.toProfile}</Link></Box>;
  if (state === null) return <p role="status" className="text-center text-soft">{a.load}</p>;
  if (state === "setup") return <Box title={a.setup} text={a.setupWhy}><ol className="space-y-3">{[a.step1, a.step2, a.step3, a.step4].map((s, i) => <li key={s} className="flex gap-3"><b className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-blue">{i + 1}</b><span className="pt-1">{s}</span></li>)}</ol><button type="button" onClick={look} className="btn mt-5 w-full">{a.again}</button></Box>;
  if (state === "name") return <OwnName a={a} onDone={look} />;
  if (typeof state === "string") return <Box title={state === "many" ? a.many : a.net}><button type="button" onClick={look} className="btn w-full">{a.again}</button></Box>;
  return <div className="mx-auto max-w-4xl space-y-4"><Numbers all={state} a={a} locale={locale} onFresh={look} /><Users a={a} t={t} locale={locale} /><Write a={a} t={t} locale={locale} /></div>;
}
const Box = ({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) => <section className="tile rise mx-auto max-w-xl p-5 sm:p-7"><h2 className="text-xl font-semibold text-balance">{title}</h2>{text && <p className="mt-2 text-soft text-pretty">{text}</p>}<div className="mt-5">{children}</div></section>;
function OwnName({ a, onDone }: { a: AdminText; onDone: () => void }) {
  const p = useProgress(), [name, setName] = useState(p.name);
  return <Box title={a.name} text={a.nameText}><form onSubmit={(e) => { e.preventDefault(); update((x) => ({ ...x, name: name.trim() })); setTimeout(onDone, 50); }}><label><span className="mb-2 block font-medium">{a.nameLabel}</span><input value={name} maxLength={40} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className={FIELD} /></label><button className="btn mt-4 w-full">{a.check}</button></form></Box>;
}

function Numbers({ all, a, locale, onFresh }: { all: Answers["look"]; a: AdminText; locale: Props["locale"]; onFresh: () => void }) {
  const top = Math.max(1, ...all.days.map((d) => d.n)), best = all.days.findIndex((d) => d.n === top), day = (d: string, long = false) => (long ? written(new Date(`${d}T12:00`).getTime(), locale) : String(+d.slice(8)));
  return (
    <>
      {!all.lasting && <p className="tile flex gap-3 p-4 text-pretty"><Icon name="warning-circle" className="size-6 shrink-0 text-blue" />{a.forget}</p>}
      <section className="tile rise p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4"><div aria-live="polite"><h2 className="flex items-center gap-2 font-medium text-soft"><span aria-hidden className={`size-3 rounded-full ${all.online ? "animate-pulse bg-good motion-reduce:animate-none" : "bg-line"}`} />{a.online}</h2><p className="mt-1 text-6xl font-bold tabular-nums"><Count to={all.online} /></p><p className="mt-1 text-sm text-soft">{a.live}</p></div>
          <button type="button" onClick={onFresh} aria-label={a.again} title={a.again} className="round"><Icon name="arrows-clockwise" className="size-5" /></button></div>
        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-5 sm:grid-cols-4">{([[a.today, all.today], [a.week, all.week], [a.devices, all.all], [a.named, all.users]] as const).map(([name, n]) => <div key={name} className="flex flex-col-reverse"><dt className="text-sm text-soft">{name}</dt><dd className="text-3xl font-bold tabular-nums"><Count to={n} /></dd></div>)}</dl>
      </section>
      <section className="tile rise p-5 sm:p-7" style={{ "--i": 1 } as React.CSSProperties}>
        <h2 className="text-xl font-semibold">{a.chart}</h2><p className="text-sm text-soft">{a.chartNote}</p>
        <ul className="mt-6 grid h-44 grid-cols-[repeat(14,minmax(0,1fr))] border-b border-line">{all.days.map((d, i) => (
          <li key={d.day} tabIndex={0} aria-label={`${day(d.day, true)}: ${d.n}`} className="group relative flex flex-col items-center justify-end rounded-lg">
            <span aria-hidden className="pointer-events-none absolute -top-7 z-10 hidden rounded-lg bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-card group-hover:block group-focus:block">{day(d.day, true)}: {d.n}</span>
            <span aria-hidden className={`mb-1 text-xs font-semibold tabular-nums ${d.n && (i === 13 || i === best) ? "" : "opacity-0"}`}>{d.n}</span>
            <span aria-hidden className={`grow-y w-full max-w-6 min-w-1.5 rounded-t-[4px] ${i === 13 ? "bg-fill dark:bg-sky" : "bg-[#7fa9ee] group-hover:bg-fill dark:bg-[#3c66b8]"}`} style={{ height: d.n ? `max(4px, ${(d.n / top) * 84}%)` : 0, width: "calc(100% - 4px)", "--i": i } as React.CSSProperties} /></li>))}</ul>
        <ul aria-hidden className="mt-2 grid grid-cols-[repeat(14,minmax(0,1fr))] text-center text-xs text-soft tabular-nums">{all.days.map((d, i) => <li key={d.day} className={i === 13 ? "font-semibold text-ink" : ""}>{day(d.day)}</li>)}</ul>
      </section>
    </>
  );
}

function Users({ a, t, locale }: Props) {
  const [ask, setAsk] = useState(""), [got, setGot] = useState<Answers["users"] | string | null>(null), [who, setWho] = useState<{ person: Person; ago: number; since: number; mail?: string } | null>(null), turn = useRef(0);
  const load = useCallback(async (find: string, from = 0) => { const mine = ++turn.current, next = await admin("users", { find, from }); if (mine !== turn.current) return; setGot((was) => (from && typeof next === "object" && was && typeof was === "object" ? { ...next, users: [...was.users, ...next.users.filter((u) => !was.users.some((x) => x.user === u.user))] } : next)); }, []);
  useEffect(() => { const timer = setTimeout(() => void load(ask), ask ? 350 : 0); return () => clearTimeout(timer); }, [ask, load]);
  const open = async (u: Answers["users"]["users"][number]) => { const p = await find(u.user); if (typeof p !== "string") setWho({ person: p, ago: p.now - p.seen, since: u.since, mail: u.mail }); };
  return (
    <section className="tile rise p-5 sm:p-7" style={{ "--i": 2 } as React.CSSProperties}>
      <h2 className="flex items-baseline justify-between gap-3 text-xl font-semibold">{a.users}{got && typeof got === "object" && <span className="text-base font-medium text-soft tabular-nums">{got.all}</span>}</h2>
      <label className="mt-4 flex min-h-13 items-center gap-3 rounded-2xl border-[1.5px] border-line bg-paper px-4 focus-within:border-sky"><Icon name="magnifying-glass" className="size-5 shrink-0 text-blue" /><input type="search" value={ask} maxLength={60} aria-label={a.find} placeholder={a.find} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setAsk(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-lg placeholder:text-soft/70" /></label>
      {!got ? <p role="status" className="mt-5 text-soft">{a.load}</p> : typeof got === "string" ? <p role="alert" className="mt-5 text-bad">{a.net}</p> : !got.users.length ? <p className="mt-5 text-soft">{a.nobody}</p> : (
        <ul className="mt-3 divide-y divide-line">{got.users.map((u) => { const ago = got.now - u.seen; return (
          <li key={u.user}><button type="button" onClick={() => void open(u)} className="flex w-full items-center gap-3.5 rounded-2xl py-3 text-left hover:bg-tint/60 sm:px-2"><Avatar photo={photoOf(u)} look={u.look} here={isHere(ago)} className="size-13" />
            <span className="min-w-0 flex-1"><b className={`block truncate font-semibold ${u.name ? "" : "text-soft"}`}>{u.name || a.noName}</b><span className="block truncate text-sm text-soft">@{u.user}{u.mail && `, ${u.mail}`}</span></span>
            <span className="shrink-0 text-right text-sm"><span className={`block ${isHere(ago) ? "font-medium text-good" : "text-soft"}`}>{seenText(ago, t)}</span><span className="hidden text-soft sm:block">{a.since.replace("{d}", written(u.since, locale, true))}</span></span></button></li>); })}</ul>)}
      {got && typeof got === "object" && got.users.length < got.all && <button type="button" onClick={() => void load(ask, got.users.length)} className="btn btn-soft mt-4 w-full">{a.more}</button>}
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
      <section className="tile rise p-5 sm:p-7" style={{ "--i": 3 } as React.CSSProperties}>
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
