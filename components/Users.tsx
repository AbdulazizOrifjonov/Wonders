"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminText } from "@/content/admin";
import { admin, type Answers } from "@/lib/admin";
import { MAX_USER, plain, username } from "@/lib/arena";
import { written } from "@/lib/day";
import { BOSS } from "@/lib/owner";
import { money } from "@/lib/plans";
import type { Person } from "@/lib/players";
import type { Ui } from "@/lib/ui";
import { find, photoOf } from "@/lib/useMe";
import { Avatar } from "./Avatar";
import { Bone } from "./Bones";
import { Icon } from "./Icon";
import { isHere, PersonCard } from "./PersonCard";
import { Sheet } from "./Sheet";

type Row = Answers["users"]["users"][number];
/** Who is open, and for what: to look at, to get another username, or to be deleted. `person` is null when the server has forgotten the account, undefined while it is on its way. */
type Open = { row: Row; ago: number; what: "look" | "rename" | "remove"; person?: Person | null };
const SHORT = 6, ORDERS = ["seen", "new", "top"] as const;
/** On a computer the list is a table; on a phone the same facts stand under the name. Every order shows the same facts, and the one that it goes by is blue. */
const WIDE = "lg:grid-cols-[3rem_minmax(0,1.35fr)_minmax(0,1.25fr)_4rem_5.5rem_7rem_8rem_5.75rem]";

export const agoText = (ago: number, a: AdminText) => { const m = Math.max(2, Math.round(ago / 60_000)), h = Math.round(m / 60), [text, n] = isHere(ago) ? [a.agoNow, 0] : m < 60 ? [a.agoMin, m] : m < 1_440 ? [a.agoHour, h] : [a.agoDay, Math.round(m / 1_440)]; return text.replace("{n}", String(n)); };

/** Everybody with a username; `short`: those who were here last. `round` grows when the panel is to be read anew, `beat` when somebody has come or gone, `onChange` tells it that somebody was deleted or got another name, `onWrite` that the owner wants to write to somebody. */
export function Users({ a, t, locale, short, round, beat, onAll, onChange, onWrite }: { a: AdminText; t: Ui; locale: "uz" | "ru" | "en"; short?: boolean; round: number; beat: number; onAll?: () => void; onChange: () => void; onWrite: (user: string) => void }) {
  const [ask, setAsk] = useState(""), [by, setBy] = useState<(typeof ORDERS)[number]>("seen"), [got, setGot] = useState<Answers["users"] | string | null>(null), [who, setWho] = useState<Open | null>(null), [note, setNote] = useState(""), turn = useRef(0), list = got && typeof got === "object" ? got : null;
  const load = useCallback(async (find: string, from = 0) => { const mine = ++turn.current, next = await admin("users", { find, from, by }); if (mine !== turn.current) return; setGot((was) => (from && typeof next === "object" && was && typeof was === "object" ? { ...next, users: [...was.users, ...next.users.filter((u) => !was.users.some((x) => x.user === u.user))] } : next)); }, [by]);
  useEffect(() => { const timer = setTimeout(() => void load(ask), ask ? 350 : 0); return () => clearTimeout(timer); }, [ask, load, round]);
  useEffect(() => { if (!beat) return; const mine = turn.current; void admin("users", { find: ask, by }).then((next) => { if (mine === turn.current && typeof next === "object") setGot((was) => (was && typeof was === "object" && was.users.length > next.users.length && next.users.length < next.all ? { ...next, users: [...next.users, ...was.users.filter((u) => !next.users.some((x) => x.user === u.user))] } : next)); }); }, [beat]); // in silence: whatever is being looked for or opened stays
  const open = (row: Row, now: number, what: Open["what"]) => { setNote(""); setWho({ row, ago: now - row.seen, what }); if (what === "look") void find(row.user).then((p) => setWho((was) => (was?.row.user === row.user ? { ...was, person: typeof p === "string" ? null : p } : was))); };
  const done = (text: string, change: (all: Row[]) => Row[]) => { setWho(null); setNote(text); setGot((was) => { if (!was || typeof was !== "object") return was; const users = change(was.users); return { ...was, users, all: was.all - was.users.length + users.length }; }); onChange(); };
  const names = { seen: a.bySeen, new: a.byNew, top: a.byTop }, tabs = { seen: a.tabSeen, new: a.tabNew, top: a.tabTop }, lit = (id: (typeof ORDERS)[number]) => (by === id && !short ? "font-semibold text-blue" : "");
  return (
    <section className="tile p-4 sm:p-6">
      <h2 className="flex items-baseline justify-between gap-3 text-lg font-semibold">{a.all}{list && <span className="text-base font-medium text-soft tabular-nums">{money(list.all)}</span>}</h2>
      {!short && <div className="mt-4 gap-3 lg:flex lg:items-center">
        <label className="flex min-h-13 flex-1 items-center gap-3 rounded-2xl border-[1.5px] border-line bg-paper px-4 focus-within:border-sky"><Icon name="magnifying-glass" className="size-5 shrink-0 text-blue" /><input type="search" value={ask} maxLength={60} aria-label={a.find} placeholder={a.find} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setAsk(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 sm:text-lg placeholder:text-soft/70 max-[22rem]:placeholder:text-sm" /></label>
        <div role="group" aria-label={a.order} className="mt-3 grid grid-cols-3 rounded-2xl border-[1.5px] border-line bg-card p-1 lg:mt-0">{ORDERS.map((id) => <button key={id} type="button" aria-pressed={by === id} aria-label={names[id]} title={names[id]} onClick={() => setBy(id)} className={`min-h-10 rounded-xl px-1 text-[.95rem] font-medium transition-colors max-[22rem]:text-sm sm:px-4 ${by === id ? "bg-fill text-white" : "text-soft hover:text-ink"}`}>{tabs[id]}</button>)}</div></div>}
      {note && <p role="status" className="mt-4 flex items-center gap-2 font-medium text-good"><Icon name="check" className="size-5 shrink-0" /><span className="min-w-0 break-words">{note}</span></p>}
      {!short && <div aria-hidden className={`mt-6 hidden items-end gap-x-4 border-b border-line px-2 pb-2 text-sm text-soft lg:grid ${WIDE}`}><span className="col-span-2">{a.card}</span><span>{a.mail}</span><span>{a.levelName}</span><span className={lit("top")}>{a.points}</span><span className={lit("new")}>{a.joinedOn}</span><span className={lit("seen")}>{a.bySeen}</span></div>}
      {!got ? <div aria-busy className="bones mt-5 space-y-5">{[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-4"><Bone className="size-12 shrink-0 rounded-full" /><span className="flex-1 space-y-2.5"><Bone className="h-4 w-2/5" /><Bone className="h-3 w-3/5" /></span></div>)}</div>
        : !list ? <p role="alert" className="mt-5 text-bad">{a.net}</p> : !list.users.length ? <p className="mt-5 text-soft">{ask ? a.nobody : a.nobodyYet}</p> : (
          <ul className="mt-2 divide-y divide-line">{(short ? list.users.slice(0, SHORT) : list.users).map((u) => { const ago = list.now - u.seen, facts = [[a.levelName, String(u.level), ""], [a.points, money(u.xp ?? 0), lit("top")], [a.joinedOn, written(u.since, locale), lit("new")]]; return (
            <li key={u.user} className="group relative"><button type="button" aria-label={`@${u.user}`} onClick={() => open(u, list.now, "look")} className="absolute inset-0 rounded-2xl transition-colors hover:bg-tint/60" />
              <div className={`pointer-events-none relative grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-3 py-3.5 ${short ? "sm:px-2" : `sm:px-2 lg:gap-x-4 lg:py-3 ${WIDE}`}`}><Avatar photo={photoOf(u)} look={u.look} here={isHere(ago)} className="size-12" />
                <span className="min-w-0"><b className="block truncate font-semibold">@{u.user}</b><span className="block truncate text-sm text-soft">{u.name || a.noName}</span></span>
                {!short && <span className="hidden truncate text-sm text-soft lg:block">{u.mail || a.noMail}</span>}
                <span className={`flex items-center gap-1 text-right text-sm whitespace-nowrap ${short ? "" : "lg:order-1 lg:text-left"} ${isHere(ago) ? "font-medium text-good" : lit("seen") || "text-soft"}`}>{agoText(ago, a)}<Icon name="caret-right" className={`size-4 text-soft ${short ? "" : "lg:hidden"}`} /></span>
                <dl className={`col-span-full grid grid-cols-[1fr_1.1fr_1.5fr] gap-x-3 ${short ? "" : "lg:contents"}`}>{facts.map(([name, value, now]) => <div key={name} className="min-w-0"><dt className={`text-xs text-soft ${short ? "" : "lg:sr-only"}`}>{name}</dt><dd className={`truncate text-sm font-medium tabular-nums lg:text-base ${short ? "lg:text-sm" : "lg:font-normal"} ${now}`}>{value}</dd></div>)}</dl>
                {!short && <span className="pointer-events-auto hidden justify-end gap-1.5 lg:order-2 lg:flex">{u.user !== BOSS && <><button type="button" aria-label={`${a.rename}: @${u.user}`} title={a.rename} onClick={() => open(u, list.now, "rename")} className="round size-10"><Icon name="pencil-simple" className="size-5" /></button><button type="button" aria-label={`${a.remove}: @${u.user}`} title={a.remove} onClick={() => open(u, list.now, "remove")} className="round size-10 text-bad"><Icon name="trash" className="size-5" /></button></>}</span>}
              </div></li>); })}</ul>)}
      {short ? list && list.all > SHORT && <a href="#users" onClick={onAll} className="btn btn-soft mt-4 w-full">{a.everybody}</a> : list && list.users.length < list.all && <button type="button" onClick={() => void load(ask, list.users.length)} className="btn btn-soft mt-4 w-full">{a.more}</button>}
      <Sheet open={!!who} onClose={() => setWho(null)} title={who?.what === "rename" ? a.rename : who?.what === "remove" ? a.remove : a.card} close={t.close}>{who && (who.what === "look" ? <Look who={who} a={a} t={t} locale={locale} onWhat={(what) => setWho({ ...who, what })} onWrite={() => { setWho(null); onWrite(who.row.user); }} />
        : who.what === "rename" ? <Rename key={who.row.user} row={who.row} a={a} t={t} onBack={() => setWho(null)} onDone={(to) => done(a.renamed.replace("{a}", who.row.user).replace("{b}", to), (all) => all.map((u) => (u.user === who.row.user ? { ...u, user: to } : u)))} />
          : <Remove key={who.row.user} row={who.row} a={a} onBack={() => setWho(null)} onDone={() => done(a.removed.replace("{u}", who.row.user), (all) => all.filter((u) => u.user !== who.row.user))} />)}</Sheet>
    </section>
  );
}
/** What went wrong, in words. */
const why = (e: string, a: AdminText, t: Ui) => ({ name: t.userRule, taken: a.nameTaken, own: a.ownNote, nobody: a.sleeping })[e] ?? a.net;
const Head = ({ row, a }: { row: Row; a: AdminText }) => <div className="flex items-center gap-4"><Avatar photo={photoOf(row)} look={row.look} className="size-14" /><span className="min-w-0"><b className="block truncate text-lg font-semibold">@{row.user}</b><span className="block truncate text-soft">{row.name || a.noName}</span></span></div>;

function Look({ who: { row, ago, person }, a, t, locale, onWhat, onWrite }: { who: Open; a: AdminText; t: Ui; locale: "uz" | "ru" | "en"; onWhat: (what: "rename" | "remove") => void; onWrite: () => void }) {
  return (
    <>
      {person ? <PersonCard person={person} ago={ago} t={t} /> : person === null ? <><Head row={row} a={a} /><p className="mt-4 text-soft text-pretty">{a.sleeping}</p></> : <div aria-busy className="bones"><Bone className="h-88 rounded-3xl" /></div>}
      <p className="mt-4 flex items-center gap-2 break-all"><Icon name="envelope" className="size-5 shrink-0 text-blue" />{row.mail || <span className="text-soft">{a.noMail}</span>}</p><p className="mt-2 flex items-center gap-2"><Icon name="calendar-check" className="size-5 shrink-0 text-blue" />{a.since.replace("{d}", written(row.since, locale, true))}</p>
      <button type="button" onClick={onWrite} className="btn mt-6 w-full"><Icon name="envelope" className="size-5" />{a.writeTo}</button>
      {row.user === BOSS ? <p className="mt-5 border-t border-line pt-4 text-soft text-pretty">{a.ownNote}</p> : <div className="mt-3 grid gap-3 sm:grid-cols-2">{person !== null && <button type="button" onClick={() => onWhat("rename")} className="btn btn-soft"><Icon name="pencil-simple" className="size-5" />{a.rename}</button>}<button type="button" onClick={() => onWhat("remove")} className="btn btn-soft text-bad"><Icon name="trash" className="size-5" />{a.remove}</button></div>}
    </>
  );
}
function Rename({ row, a, t, onBack, onDone }: { row: Row; a: AdminText; t: Ui; onBack: () => void; onDone: (to: string) => void }) {
  const [text, setText] = useState(row.user), [bad, setBad] = useState(""), [busy, setBusy] = useState(false), id = "new-username";
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (busy) return; const to = username(text); if (!to) return setBad("name"); setBusy(true); const got = await admin("rename", { user: row.user, to }); setBusy(false); if (typeof got === "string") setBad(got); else onDone(got.user); };
  return (
    <form onSubmit={save} noValidate><Head row={row} a={a} />
      <label htmlFor={id} className="mt-6 mb-2 block font-medium">{a.newName}</label>
      <div className="flex min-h-13 items-center rounded-2xl border-[1.5px] border-line bg-paper px-4 text-lg focus-within:border-sky"><span aria-hidden className="text-soft">@</span><input id={id} value={text} maxLength={MAX_USER + 1} autoFocus aria-invalid={!!bad} aria-describedby={`${id}-note`} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} onChange={(e) => { setText(plain(e.target.value)); setBad(""); }} className="min-w-0 flex-1 bg-transparent py-2 pl-0.5" /></div>
      <p id={`${id}-note`} role={bad ? "alert" : undefined} className={`mt-2 text-sm text-pretty ${bad ? "text-bad" : "text-soft"}`}>{bad ? why(bad, a, t) : a.renameNote}</p>
      <div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={onBack} className="btn btn-soft">{a.back}</button><button disabled={busy || !text || text === row.user} className="btn">{a.save}</button></div>
    </form>
  );
}
function Remove({ row, a, onBack, onDone }: { row: Row; a: AdminText; onBack: () => void; onDone: () => void }) {
  const [bad, setBad] = useState(false), [busy, setBusy] = useState(false);
  const go = async () => { if (busy) return; setBusy(true); const got = await admin("remove", { user: row.user }); setBusy(false); if (typeof got === "string" && got !== "nobody") setBad(true); else onDone(); }; // whoever is not there any more is deleted
  return (
    <><Head row={row} a={a} />
      <p className="mt-5 text-lg font-semibold break-words">{a.removeAsk.replace("{u}", row.user)}</p><p className="mt-1.5 text-soft text-pretty">{a.removeNote}</p>
      {bad && <p role="alert" className="mt-3 text-bad">{a.net}</p>}
      <div className="mt-6 grid grid-cols-2 gap-3"><button type="button" onClick={onBack} className="btn btn-soft">{a.keep}</button><button type="button" disabled={busy} onClick={() => void go()} className="btn border-[#8c1c30]! bg-[#c22b45]! hover:bg-[#d13552]!"><Icon name="trash" className="size-5" />{a.drop}</button></div>
    </>
  );
}
