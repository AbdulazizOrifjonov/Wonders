"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminText } from "@/content/admin";
import { admin, enter, useBoss, type Answers } from "@/lib/admin";
import { BOSS, ticketIn } from "@/lib/owner";
import type { Ui } from "@/lib/ui";
import { useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { Base, Desk, DeskBones, Overview, usePart } from "./Desk";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { QrScan } from "./QrScan";
import { Stock } from "./Stock";
import { UserName } from "./UserName";
import { Users } from "./Users";
import { Visitors } from "./Visitors";
import { Write } from "./Write";

type Props = { a: AdminText; t: Ui; locale: "uz" | "ru" | "en" };
const FIELD = "min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 py-3 text-lg focus:border-sky", LIVE = 20_000, WHOLE = 120_000 /* so often everything is read anew, also when nothing seems to have changed: a free database counts its commands */, DAYS = { days: 30 };

export function Admin({ a, t, locale }: Props) {
  const me = useMe(), known = useBoss(), part = usePart(), [state, setState] = useState<Answers["look"] | string | null>(null), [round, setRound] = useState(0), [to, setTo] = useState(""), [beat, setBeat] = useState(0), [named, setNamed] = useState(false), turn = useRef(0), whole = useRef(0);
  const look = useCallback(async () => { const mine = ++turn.current; setState((was) => (typeof was === "string" ? null : was)); const got = await admin("look", DAYS); if (mine === turn.current) { whole.current = Date.now(); setState(got); } }, []);
  const come = useCallback(async (ticket: string) => { const mine = ++turn.current; setState(null); const bad = await enter(ticket); if (mine !== turn.current) return; if (!bad) return void look(); const got = bad === "ticket" ? await admin("look", DAYS) : bad; if (mine === turn.current) setState(typeof got === "string" ? bad : got); }, [look]); // an old code does not shut out a device that is in already
  useEffect(() => {
    const start = () => { const ticket = ticketIn(location.hash); if (!ticket) return false; history.replaceState(null, "", location.pathname); void come(ticket); return true; }; // the camera of the phone has opened the page by itself
    if (!start()) void look(); const onHash = () => void start(); addEventListener("hashchange", onHash); return () => removeEventListener("hashchange", onHash);
  }, [me.user, me.key, look, come]);
  const open = typeof state === "object" && !!state; // not `typeof state` alone: that of null is "object" too, and the panel would never begin to renew itself
  useEffect(() => {
    if (!open) return;
    let before = "", online = -1, busy = false;
    const see = async () => {
      if (document.hidden || busy) return; busy = true; const got = await admin("now"); if (typeof got === "string") { busy = false; return; }
      setState((was) => (was && typeof was === "object" ? { ...was, ...got, days: was.days.map((d, i) => (i === was.days.length - 1 ? { ...d, n: Math.max(d.n, got.today), fresh: got.fresh, games: got.games } : d)) } : was));
      const mark = [got.today, got.fresh, got.games].join(), news = !!before && mark !== before, old = Date.now() - whole.current > WHOLE; if (mark !== before || old || online !== got.online) setBeat((n) => n + 1); before = mark; online = got.online; // somebody has come or gone: the lists show it too. The first question always asks for them: somebody may have come since the panel was opened
      if (news || old) { const mine = turn.current, all = await admin("look", DAYS); if (typeof all !== "string" && mine === turn.current) { whole.current = Date.now(); setState(all); } } busy = false;
    };
    const timer = setInterval(see, LIVE), back = () => void see(); document.addEventListener("visibilitychange", back);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, [open]);
  const desk = (all: Answers["look"] | null, inside: React.ReactNode) => <Desk a={a} t={t} part={part} all={all} onFresh={() => { setRound((n) => n + 1); return look(); }}>{inside}</Desk>;
  const people = (all: Answers["look"], short?: boolean) => <Visitors a={a} locale={locale} round={round} beat={beat} total={all.all} today={all.today} fresh={all.fresh} onAll={() => setNamed(false)} short={short} />;
  const users = (short?: boolean) => <Users a={a} t={t} locale={locale} round={round} beat={beat} onAll={() => setNamed(true)} onChange={look} onWrite={(user) => { setTo(user); location.hash = "news"; }} short={short} />;
  const both = (all: Answers["look"]) => <><div role="group" aria-label={a.users} className="mb-4 grid max-w-xl grid-cols-2 rounded-2xl border-[1.5px] border-line bg-card p-1">{([[false, a.visitors, all.all], [true, a.all, all.users]] as const).map(([v, name, n]) => <button key={name} type="button" aria-pressed={named === v} onClick={() => setNamed(v)} className={`min-h-12 rounded-xl px-2 py-1 leading-tight font-medium text-balance transition-colors max-[22rem]:text-sm ${named === v ? "bg-fill text-white" : "text-soft hover:text-ink"}`}>{name} <span className="tabular-nums">{n}</span></button>)}</div>{named ? users() : people(all)}</>;
  if (typeof state === "object" && state) return desk(state, part === "users" ? both(state) : part === "news" ? <Write a={a} t={t} locale={locale} round={round} first={to} onTaken={() => setTo("")} /> : part === "words" ? <Stock a={a} /> : part === "base" ? <Base all={state} a={a} /> : <Overview all={state} a={a} t={t} locale={locale} lately={<div className="grid grid-cols-1 gap-4">{people(state, true)}{users(true)}</div>} />);
  if (state === null && known) return desk(null, <DeskBones />);
  return <><PageHead title="Admin panel" lead={a.lead} back="/profile" backLabel={a.toApp} />{state === null ? <p role="status" className="text-center text-soft">{a.load}</p> : state === "name" ? <OwnName a={a} onDone={look} />
    : state === "net" || state === "store" || state === "many" ? <Box title={state === "many" ? a.many : a.net}><button type="button" onClick={look} className="btn w-full">{a.again}</button></Box>
      : <Door a={a} t={t} state={state} onTicket={come} onDone={look} />}</>;
}
/** The way in on a device where the owner is not signed in yet: the username and the password, once. Behind it a ticket from the owner's computer, read by the camera. */
function Door({ a, t, state, onTicket, onDone }: { a: AdminText; t: Ui; state: string; onTicket: (ticket: string) => void; onDone: () => void }) {
  const [scan, setScan] = useState(false), old = state === "ticket", lost = state === "lost";
  return (
    <Box title={old ? a.old : a.door} text={old ? a.oldText : lost ? a.lostText : state === "who" ? a.wrongText : a.onlyOwner}>
      {!lost && <UserName t={t} first={BOSS} onDone={onDone} />}
      <details open={old || lost} className={lost ? "" : "mt-5 border-t border-line pt-3"}><summary className="min-h-11 cursor-pointer py-2 font-medium text-blue">{a.byCode}</summary>
      <ol className="mt-3 space-y-3">{[a.step1, a.step2, a.step3].map((s, i) => <li key={s} className="flex gap-3"><b className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-blue">{i + 1}</b><span className="pt-1">{s}</span></li>)}</ol>
      <button type="button" onClick={() => setScan(true)} className="btn btn-soft mt-5 w-full"><Icon name="qr-code" />{a.scan}</button></details>
      {scan && <QrScan t={t} hint={a.scanHint} onText={(text) => { const ticket = ticketIn(text); if (ticket) onTicket(ticket); return !!ticket; }} onClose={() => setScan(false)} />}
    </Box>
  );
}
const Box = ({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) => <section className="tile rise mx-auto max-w-xl p-5 sm:p-7"><h2 className="text-xl font-semibold text-balance">{title}</h2>{text && <p className="mt-2 text-soft text-pretty">{text}</p>}<div className="mt-5">{children}</div></section>;
function OwnName({ a, onDone }: { a: AdminText; onDone: () => void }) {
  const p = useProgress(), [name, setName] = useState(p.name);
  return <Box title={a.name} text={a.nameText}><form onSubmit={(e) => { e.preventDefault(); update((x) => ({ ...x, name: name.trim() })); setTimeout(onDone, 50); }}><label><span className="mb-2 block font-medium">{a.nameLabel}</span><input value={name} maxLength={40} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className={FIELD} /></label><button className="btn mt-4 w-full">{a.check}</button></form></Box>;
}
