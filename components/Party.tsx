"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LEVELS } from "@/lib/arena";
import { cleanCode, cleanName, COUNTS, KINDS, LEAST, LIMITS, NAME, placeOf, roomIn, SHOWN, teamTable, TEAMS, type Line, type Mate, type Rule } from "@/lib/crowd";
import { useGo } from "@/lib/going";
import type { Card } from "@/lib/players";
import { addGroup, battled, toggleInGroup } from "@/lib/progress";
import { roomLink, send } from "@/lib/share";
import type { Ui } from "@/lib/ui";
import { follow, useMe } from "@/lib/useMe";
import { keepRule, openRoom, useParty, type Party } from "@/lib/useParty";
import { update, useProgress } from "@/lib/useProgress";
import { meaning } from "@/lib/useWords";
import { chime } from "@/lib/voice";
import { Face, fill, turn } from "./Arena";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { Bone } from "./Bones";
import { Count } from "./Count";
import { Shell, TILES, useLeft } from "./Duel";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { Qr } from "./Qr";
import { QrScan } from "./QrScan";
import { Sheet } from "./Sheet";
import { Speak } from "./Speak";
import { why } from "./UserName";

const trouble = (e: string, t: Ui) => ({ room: t.partyNoRoom, full: t.partyFull, out: t.partyOut, noname: t.partyNoName, few: t.partyFew, host: t.partyHostOnly })[e] ?? why(e, t);
const FIELD = "min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 text-lg text-ink focus:border-sky", WHITE = "btn border-sky bg-white text-deep hover:bg-tint", GLASS = "btn border-white/20 bg-white/15 hover:bg-white/25";
/** A team has a colour, and its name says the same. */
const TEAM = ["#1b5fe6", "#0c7a4c", "#6a48d6", "#b3500b"], teamName = (k: number, t: Ui) => t[`team_${k}` as "team_0"];
const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;
const TeamPill = ({ k, t, className = "" }: { k: number; t: Ui; className?: string }) => <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold text-white ring-1 ring-white/40 ${className}`} style={{ background: TEAM[k] }}>{teamName(k, t)}</span>;

/** The way into the group game: somebody opens a room, or comes into one with its number or its QR code. */
export function PartyDoor({ t, back }: { t: Ui; back: string }) {
  const me = useMe(), p = useProgress(), router = useGo(), [code, setCode] = useState(""), [name, setName] = useState(""), [scan, setScan] = useState(false), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false), named = !!me.user || !!p.name.trim();
  const come = (x: string) => router.push(`/battle?room=${x}`);
  const open = async () => {
    const own = p.name.trim() || cleanName(name); if (!me.user && !own) return setError("noname"); if (!named) update((x) => ({ ...x, name: own }));
    setBusy(true); setError(null); const got = await openRoom(own, p.look); if (typeof got === "string") { setBusy(false); return setError(got); } come(got.code);
  };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title={t.party} lead={t.partyLead} art="battle" back="/battle" backLabel={back} />
      <section className="tile rise p-5 sm:p-6"><h2 className="text-xl font-semibold">{t.partyJoin}</h2>
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); const x = cleanCode(code); if (x) come(x); else setError("room"); }}>
          <label><span className="sr-only">{t.partyCode}</span><input value={code} inputMode="numeric" autoComplete="off" enterKeyHint="go" placeholder="000 000" aria-label={t.partyCode} onChange={(e) => { const x = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(x.length > 3 ? spaced(x) : x); setError(null); }} className={`${FIELD} min-h-16 text-center text-4xl font-bold tracking-[.12em] tabular-nums placeholder:font-semibold placeholder:text-soft/35`} /></label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2"><button className="btn text-lg" disabled={!cleanCode(code)}>{t.partyEnter}<Icon name="arrow-right" className="size-5" /></button><button type="button" onClick={() => setScan(true)} className="btn btn-soft"><Icon name="qr-code" />{t.partyScan}</button></div></form></section>
      <section className="tile rise mt-4 p-5 sm:p-6" style={turn(1)}><div className="flex items-center gap-4"><span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-tint text-blue"><Icon name="users" className="size-9" /></span><div><h2 className="text-xl font-semibold">{t.partyOpen}</h2><p className="mt-0.5 text-soft text-pretty">{t.partyOpenText}</p></div></div>
        {!named && <label className="mt-4 block"><span className="mb-2 block font-medium">{t.partyName}</span><input value={name} maxLength={NAME} autoComplete="given-name" onChange={(e) => { setName(e.target.value); setError(null); }} className={FIELD} /></label>}
        <button type="button" disabled={busy} onClick={() => void open()} className="btn mt-4 w-full text-lg"><Icon name="plus" className="size-5" />{t.partyOpen}</button></section>
      {error && <p role="alert" className="mt-4 text-center font-medium text-bad">{trouble(error, t)}</p>}
      {scan && <QrScan t={t} hint={t.scanHint} onText={(text) => { const x = roomIn(text); if (x) come(x); return !!x; }} onClose={() => setScan(false)} />}
    </div>
  );
}

/** One room, from the door to the result and to the next round. The rules are in lib/crowd.ts, the talk with the server in lib/useParty.ts. */
export function PartyRoom({ code, t, locale }: { code: string; t: Ui; locale: string }) {
  const p = useProgress(), router = useGo(), party = useParty(code, { name: p.name.trim(), look: p.look }), { view, w, error, cut } = party, d = view?.round, [read, setRead] = useState(0), on = !!w && w.phase !== "over", result = w?.phase === "over" && d!.n > read, stage = !view?.here ? "door" : on ? `play ${w!.i}` : result ? "end" : "lobby";
  useEffect(() => { scrollTo(0, 0); }, [stage]); // all of this is one page to the browser, so it would stay where the last screen was scrolled to
  if (error && !(view?.here && error === "net")) return <Shell><div role="status" className="m-auto max-w-sm text-center"><Art name="battle" className="mx-auto size-36 opacity-80" /><p className="mt-5 text-xl font-semibold text-balance">{trouble(error, t)}</p>{error === "old" ? <button type="button" onClick={() => location.reload()} className={`${WHITE} mt-6`}><Icon name="arrows-clockwise" className="size-5" />{t.renew}</button> : <Link href="/battle?go=party" className={`${WHITE} mt-6`}>{t.party}</Link>}</div></Shell>;
  if (!view || (!view.here && party.coming)) return <Shell><div aria-busy className="bones my-auto w-full"><Bone className="mx-auto h-64 w-64 rounded-3xl opacity-40" /><Bone className="mx-auto mt-6 h-12 w-56 rounded-2xl opacity-40" /><div className="mt-8 grid grid-cols-4 gap-3">{[0, 1, 2, 3].map((i) => <Bone key={i} className="mx-auto size-16 rounded-full opacity-40" />)}</div>{cut && <p role="alert" className="mt-6 text-center font-semibold">{t.noNet}</p>}</div></Shell>;
  if (!view.here) return <Shell><Come party={party} t={t} /></Shell>;
  const quit = () => { if (on && !confirm(t.partyExit)) return; party.leave(); router.push("/battle"); };
  return (
    <Shell>
      {cut && <p role="alert" className="net-news rise mr-12 mb-3 flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-center text-sm font-semibold text-balance text-[#0a1b40]"><Icon name="no-net" className="size-5 shrink-0 text-[#c22b45]" />{t.netCut}</p>}
      {on ? w!.phase === "ready" ? <Ready key={d!.n} party={party} t={t} /> : <Play key={d!.n} party={party} t={t} locale={locale} /> : result ? <Final key={d!.n} party={party} t={t} locale={locale} onBack={() => setRead(d!.n)} /> : <Lobby party={party} t={t} />}
      <button type="button" aria-label={t.partyQuit} title={t.partyQuit} onClick={quit} className="round fixed top-[calc(.75rem+var(--up))] right-3 z-20 size-10 bg-white/15 text-white hover:bg-white/25"><Icon name="x" className="size-5" /></button>
    </Shell>
  );
}

/** Somebody of the room as components/Arena.tsx draws people. A guest has no username, so no picture of their own. */
function Head({ mate, mine, className }: { mate: Mate | undefined; mine?: boolean; className: string }) {
  const me = useMe(); return mate ? <Face person={{ user: mine ? me.user ?? "" : mate.user ?? " ", photo: mate.photo, card: { look: mate.look, frame: mate.frame ?? "" } as Card }} className={className} /> : <span className={`rounded-full bg-white/20 ${className}`} />;
}
const Kinds = ({ rule, t }: { rule: Rule; t: Ui }) => <>{[t[`kind_${rule.kind}`], fill(t.partyCount, rule.count), rule.level === "mix" ? `${t.howHard}: ${t.mixed}` : rule.level, rule.teams ? fill(t.partyTeamsN, rule.teams) : t.partySolo].map((x) => <span key={x} className="rounded-full bg-white/15 px-3 py-1 text-sm font-medium">{x}</span>)}</>;

function Come({ party, t }: { party: Party; t: Ui }) {
  const me = useMe(), p = useProgress(), view = party.view!, all = [...party.people.values()].filter((m) => !m.left), [name, setName] = useState(p.name), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), says = error ?? party.refused;
  const go = async (e: React.FormEvent) => { e.preventDefault(); const own = cleanName(name); if (!me.user && !own) return setError("noname"); if (!me.user && !p.name.trim()) update((x) => ({ ...x, name: own })); setBusy(true); setError(await party.join(own)); setBusy(false); };
  return (
    <form onSubmit={go} className="my-auto rounded-[2rem] bg-card p-6 text-center text-ink sm:p-8">
      <div className="flex justify-center">{all.slice(0, 5).map((m, i) => <span key={m.id} className={i ? "-ml-4" : ""}><Head mate={m} className="size-16" /></span>)}</div>
      <h1 className="mt-4 text-2xl font-bold text-balance">{fill(t.partyCalls, "", { name: party.people.get(view.host)?.name ?? "?" })}</h1><p className="mt-1 text-soft">{fill(t.partyIn, all.length)} · {spaced(view.code)}</p>
      {me.user ? <p className="mt-5 flex items-center justify-center gap-2 font-medium"><Avatar photo={me.photo} look={p.look} className="size-9" />@{me.user}</p> : <label className="mt-5 block text-left"><span className="mb-2 block font-medium">{t.partyName}</span><input value={name} maxLength={NAME} autoComplete="given-name" onChange={(e) => { setName(e.target.value); setError(null); }} className={FIELD} /><span className="mt-2 block text-sm text-soft">{t.partyNameText}</span></label>}
      {says && <p role="alert" className="mt-4 font-medium text-bad">{trouble(says, t)}</p>}
      <button disabled={busy} className="btn mt-5 w-full text-lg">{t.partyJoin}<Icon name="arrow-right" className="size-5" /></button>
    </form>
  );
}

function Lobby({ party, t }: { party: Party; t: Ui }) {
  const view = party.view!, { rule, code } = view, host = view.host === view.me, all = [...party.people.values()].filter((m) => !m.left).sort((a, b) => a.joined - b.joined), [copied, setCopied] = useState(false), [edit, setEdit] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), link = roomLink(code), known = useRef(all.length);
  useEffect(() => { if (all.length > known.current) chime(true); known.current = all.length; }, [all.length]);
  useEffect(() => { if (all.length >= LEAST) setError(null); }, [all.length]);
  const act = async (what: "rule" | "begin" | "side", more?: object) => { setBusy(true); const bad = await party.act(what, more); setBusy(false); setError(bad); };
  const seat = (m: Mate) => (
    <li key={m.id} className="pop flex min-w-0 flex-col items-center text-center"><span className="relative"><Head mate={m} mine={m.id === view.me} className="size-16" />
      {m.id === view.host && <span title={t.partyHost} className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full bg-white text-[#1450c4]"><Icon name="sparkle" className="size-4" /></span>}
      {host && m.id !== view.me && <button type="button" aria-label={fill(t.partyRemove, "", { name: m.name })} title={fill(t.partyRemove, "", { name: m.name })} onClick={() => { if (confirm(fill(t.partyRemove, "", { name: m.name }))) void act("rule", { out: m.id }); }} className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-[#0a2f86] ring-2 ring-white/40"><Icon name="x" className="size-4" /></button>}</span>
      <span className={`mt-1.5 w-full truncate text-sm ${m.id === view.me ? "font-bold" : "font-medium"}`}>{m.name}</span></li>
  );
  const shows = rule.plays ? null : view.host, mine = party.people.get(view.me)?.team;
  return (
    <>
      <h1 className="mr-12 text-2xl font-bold">{t.party}</h1>
      <section className="rise mt-3 flex flex-col items-center rounded-[2rem] bg-white p-4 sm:p-6 text-center text-[#0a1b40]"><Qr text={link} label={`${t.partyCode}: ${code}`} className="w-full max-w-48 sm:max-w-64" />
        <p className="mt-2 text-5xl font-bold tracking-[.08em] tabular-nums sm:text-6xl">{spaced(code)}</p><p className="mt-2 max-w-sm text-sm text-[#4d5f88] text-balance">{t.partyShow}</p>
        <button type="button" onClick={async () => setCopied(await send(fill(t.partyShareText, code), link))} className="btn mt-3"><Icon name={copied ? "check" : "share"} className="size-5" />{copied ? t.copied : t.partyShare}</button></section>
      <section className="rise mt-4" style={turn(1)}><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{t.partyRules}</h2>{host && <button type="button" onClick={() => setEdit(true)} className="btn min-h-10 border-white/20 bg-white/15 px-4 hover:bg-white/25"><Icon name="gear-six" className="size-5" />{t.partyEdit}</button>}</div><p className="mt-3 flex flex-wrap gap-2"><Kinds rule={rule} t={t} /></p></section>
      <section className="rise mt-4 pb-4" style={turn(2)}><h2 className="flex items-baseline justify-between text-lg font-semibold">{t.partyPlayers}<span className="tabular-nums">{all.length}</span></h2>
        {rule.teams ? <div className="mt-3 grid gap-3 sm:grid-cols-2">{Array.from({ length: rule.teams }, (_, k) => { const in0 = all.filter((m) => m.team === k); return <div key={k} className="rounded-3xl bg-white/10 p-4"><div className="flex min-h-10 items-center justify-between gap-2"><TeamPill k={k} t={t} className="text-base" />{mine !== undefined && mine !== k ? <button type="button" disabled={busy} onClick={() => void act("side", { team: k })} className="min-h-10 rounded-xl px-2 text-sm font-semibold underline underline-offset-4">{t.partyMove}</button> : <span className="tabular-nums">{in0.length}</span>}</div><ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4">{in0.map(seat)}</ul></div>; })}{shows && party.people.get(shows) && <ul className="grid grid-cols-3">{seat(party.people.get(shows)!)}</ul>}</div>
          : <ul className="mt-4 grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-5">{all.map(seat)}</ul>}
        {all.length < LEAST && <p className="mt-4 text-white/85">{t.partyAlone}</p>}</section>
      <div className="sticky bottom-0 z-10 -mx-1 mt-auto bg-linear-to-t from-[#061a4d] from-85% to-transparent px-1 pt-6 pb-[max(.75rem,var(--down))] text-center">{error && <p role="alert" className="mb-3 font-semibold">{trouble(error, t)}</p>}
        {host ? <button type="button" disabled={busy} onClick={() => void act("begin")} className={`${WHITE} min-h-15 w-full text-xl`}><Icon name="play" />{t.beginGo}</button> : <p role="status" className="py-3 text-lg font-semibold text-balance">{fill(t.partyWait, "", { name: party.people.get(view.host)?.name ?? "?" })}</p>}</div>
      {host && <Sheet open={edit} onClose={() => setEdit(false)} title={t.partyRules} close={t.close}><Settings party={party} t={t} /><button type="button" onClick={() => setEdit(false)} className="btn mt-6 w-full">{t.ready}</button></Sheet>}
    </>
  );
}

/** What will be played: only the host sees it. */
function Settings({ party, t }: { party: Party; t: Ui }) {
  const [mine, setMine] = useState<Rule | null>(null), rule = mine ?? party.view!.rule, turnNo = useRef(0);
  const set = async (more: Partial<Rule>) => { const next = { ...rule, ...more }, me = ++turnNo.current; setMine(next); keepRule(next); await party.act("rule", { rule: next }); if (me === turnNo.current) setMine(null); };
  const row = <T extends string | number>(title: string, list: readonly T[], now: T, name: (x: T) => string, put: (x: T) => Partial<Rule>) => <fieldset className="mt-5"><legend className="mb-2 font-medium">{title}</legend><div className="flex flex-wrap gap-2">{list.map((x) => <button key={x} type="button" aria-pressed={now === x} onClick={() => void set(put(x))} className="chip min-w-14 justify-center">{name(x)}</button>)}</div></fieldset>;
  return (
    <>
      <fieldset><legend className="mb-2 font-medium">{t.partyKind}</legend><div className="space-y-2">{KINDS.map((k) => <button key={k} type="button" aria-pressed={rule.kind === k} onClick={() => void set({ kind: k })} className={`flex w-full items-center gap-3 rounded-2xl border-[1.5px] p-3 text-left ${rule.kind === k ? "border-fill bg-tint" : "border-line"}`}><span className={`grid size-11 shrink-0 place-items-center rounded-xl text-blue ${rule.kind === k ? "bg-card" : "bg-tint"}`}><Icon name={k === "mix" ? "cards-three" : k === "find" ? "list-numbers" : "check"} className="size-6" /></span><span className="min-w-0 flex-1"><b className="block font-semibold">{t[`kind_${k}`]}</b><span className="block text-sm text-soft">{t[`kindText_${k}`]}</span></span>{rule.kind === k && <Icon name="check" className="size-5 text-blue" />}</button>)}</div></fieldset>
      {row(t.partyHowMany, COUNTS, rule.count as (typeof COUNTS)[number], String, (count) => ({ count }))}
      {row(t.howHard, ["mix", ...LEVELS], rule.level, (l) => (l === "mix" ? t.mixed : l), (level) => ({ level }))}
      {row(t.partyTeams, TEAMS, rule.teams as (typeof TEAMS)[number], (n) => (n ? fill(t.partyTeamsN, n) : t.partySolo), (teams) => ({ teams }))}
      {rule.teams > 0 && <p className="mt-2 text-sm text-soft">{t.partyAverage}</p>}
      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] border-line p-4"><input type="checkbox" checked={rule.plays} onChange={(e) => void set({ plays: e.target.checked })} className="mt-1 size-5 accent-fill" /><span><b className="block font-semibold">{t.partyPlays}</b><span className="block text-sm text-soft text-pretty">{t.partyPlaysText}</span></span></label>
    </>
  );
}

function Ready({ party, t }: { party: Party; t: Ui }) {
  const view = party.view!, d = view.round!, left = useLeft(d.at, party.now), team = d.team?.[view.me];
  return (
    <div className="my-auto text-center"><Art name="battle" className="float mx-auto size-32" /><h1 className="mt-4 text-2xl font-bold text-balance">{t[`kind_${d.rule.kind}`]}</h1><p className="mt-1 text-white/85">{t[`kindText_${d.rule.kind}`]}</p>{d.rule.teams > 0 && team !== undefined && <p className="mt-4"><TeamPill k={team} t={t} className="px-4 py-1 text-lg" /></p>}
      <div role="status" className="mt-6 grid min-h-32 place-items-center">{left > 3 ? <p className="pop text-3xl font-bold">{t.getReady}</p> : <b key={left} className="pop text-8xl leading-none font-black tabular-nums">{left || 1}</b>}</div></div>
  );
}

/** One line of the table: place, picture, name, what the last question brought, points. */
function Row({ line, place, party, t, light }: { line: Line; place: number; party: Party; t: Ui; light?: boolean }) {
  const { view, people } = party, me = line.id === view!.me, team = view!.round!.team?.[line.id], m = people.get(line.id);
  return <li className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${me ? (light ? "bg-tint" : "bg-white text-[#0a1b40]") : light ? "" : "bg-white/10"}`}><b className="w-6 text-center tabular-nums">{place}</b><Head mate={m} mine={me} className="size-10" /><span className="min-w-0 flex-1"><b className="block truncate leading-tight font-semibold">{m?.name ?? "?"}</b>{(team !== undefined || line.run > 2) && <span className="mt-0.5 flex items-center gap-1.5 text-xs">{team !== undefined && <TeamPill k={team} t={t} className="px-2 py-0 text-xs" />}{line.run > 2 && <span className="flex items-center gap-0.5"><Icon name="fire" className="size-3.5" />{fill(t.partyRow, line.run)}</span>}</span>}</span>
    {!light && <span className="text-sm font-semibold tabular-nums opacity-85">{line.last ? `+${line.last}` : "0"}</span>}<b className="min-w-12 text-right text-lg font-bold tabular-nums">{line.points}</b></li>;
}
function TeamBars({ lines, party, t }: { lines: Line[]; party: Party; t: Ui }) {
  const d = party.view!.round!, all = teamTable(lines, d.team ?? {}, d.rule.teams), top = Math.max(1, all[0]?.points ?? 1);
  return <ul className="space-y-2">{all.map((x) => <li key={x.team} className="flex items-center gap-3"><TeamPill k={x.team} t={t} className="w-24 justify-center" /><span className="h-4 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15"><span className="grow-x block h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(3, (x.points / top) * 100)}%`, background: TEAM[x.team], boxShadow: "inset 0 0 0 1.5px #fff5" }} /></span><b className="w-12 text-right text-lg font-bold tabular-nums">{x.points}</b></li>)}</ul>;
}

const LOOK = 1_700; // milliseconds: the right answer alone, then the table comes
function Play({ party, t, locale }: { party: Party; t: Ui; locale: string }) {
  const { view: v, w: at, mine, pick, now } = party, view = v!, d = view.round!, w = at!, i = w.i, q = d.quiz![i], shown = w.phase === "shown", right = d.right.length > i ? d.right[i] : -1, real = d.real[i], shows = d.shows === view.me, lines = d.table ?? [], own = lines.find((l) => l.id === view.me), truth = q.sort === "truth";
  const left = useLeft(w.opens + LIMITS[q.sort], now), late = !shown && !left, [list, setList] = useState(false), done = useRef(-1), press = useRef(pick), told = shown && lines.length > 0 && d.closes.length > i; press.current = pick;
  useEffect(() => { if (!shown) return setList(false); const timer = setTimeout(() => setList(true), Math.max(0, w.until - SHOWN + LOOK - now())); return () => clearTimeout(timer); }, [shown, i]); // eslint-disable-line react-hooks/exhaustive-deps -- once for every question
  useEffect(() => { if (mine === null || right < 0 || done.current === i) return; done.current = i; chime(mine === right); navigator.vibrate?.(mine === right ? 25 : [30, 50, 30]); }, [mine, right, i]);
  useEffect(() => { const key = (e: KeyboardEvent) => { const n = (truth ? "12" : "1234").indexOf(e.key); if (n >= 0 && e.key.length === 1 && !e.repeat) press.current(n); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [truth]);
  const options = truth ? [t.truthYes, t.truthNo] : q.options.map((o) => meaning(o, locale)), shut = mine !== null || shown || late || shows;
  const say = right >= 0 ? (shows ? meaning(real, locale) : mine === null ? t.partyLate : mine === right ? `${t.partyRight}${told && own?.last ? ` +${own.last}` : ""}` : t.partyMiss) : late ? t.partyTime : mine !== null ? t.partyTaken : truth ? t.truthAsk : t.findIt;
  const best = lines.slice(0, 5), place = own ? placeOf(lines, own.points) : 0;
  return (
    <>
      <div className="mr-12 flex min-h-11 items-center gap-3"><span className="rounded-full bg-white/15 px-3 py-1 font-semibold tabular-nums">{i + 1}/{d.quiz!.length}</span>{shows ? <span className="flex-1 text-center font-semibold tabular-nums">{t.partyCode}: {spaced(view.code)}</span> : <><span className="flex-1" />{place > 0 && w.closes.length > 0 && <span className="text-white/85">{fill(t.partyPlace, place)}</span>}<b key={own?.points ?? 0} className="pop text-2xl font-bold tabular-nums">{own?.points ?? 0}</b><span className="-ml-2 text-sm text-white/85">{t.points}</span></>}</div>
      <div className="mt-3 flex items-center gap-3"><div aria-hidden className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15"><span key={`${d.n}-${i}`} className={`time-left block h-full rounded-full bg-sky ${shown ? "opacity-0" : ""}`} style={{ animationDuration: `${LIMITS[q.sort]}ms`, animationDelay: `${Math.min(0, w.opens - now())}ms` }} /></div><b className={`w-7 text-right text-lg tabular-nums ${shown ? "opacity-0" : ""}`}>{left}</b></div>
      <div className={`relative my-4 grid min-h-40 place-items-center rounded-[2rem] bg-white p-5 text-center text-[#0a1b40] shadow-[0_30px_60px_-30px_#030c26] ${list && told ? "" : "flex-1"}`}>
        <div key={i} className="pop w-full"><h1 lang="en" className={`font-bold break-words ${q.word.length > 14 || (list && told) ? "text-3xl sm:text-4xl" : "text-5xl sm:text-6xl"}`}>{q.word}</h1>
          {truth && <p className={`mt-3 text-2xl font-semibold break-words sm:text-3xl ${right === 1 ? "text-[#c22b45] line-through decoration-2" : "text-[#1450c4]"}`}>{meaning(q.options[0], locale)}</p>}
          {right >= 0 && real && (truth ? right === 1 : list) && <p className="pop mt-2 text-2xl font-semibold break-words text-[#0c7a4c]">{meaning(real, locale)}</p>}</div>
        <div className="self-end"><p role="status" className={`text-lg font-semibold ${right >= 0 && !shows ? (mine === right ? "text-[#0c7a4c]" : "text-[#c22b45]") : "text-[#4d5f88]"}`}>{say}</p>{!shown && d.of > 0 && <p className="mt-0.5 text-sm text-[#4d5f88] tabular-nums">{fill(t.partySaid, d.of, { a: String(d.said) })}</p>}</div></div>
      {list && told ? <section aria-label={t.partyTable} className="rise pb-4">{d.rule.teams > 0 && <div className="mb-4"><TeamBars lines={lines} party={party} t={t} /></div>}<ol className="space-y-1.5">{best.map((l) => <Row key={l.id} line={l} place={placeOf(lines, l.points)} party={party} t={t} />)}{own && !best.includes(own) && <Row line={own} place={place} party={party} t={t} />}</ol></section>
        : <div className="grid grid-cols-2 gap-3 pb-4">{options.map((o, k) => {
          const good = right === k, bad = right >= 0 && !good && mine === k, dim = right >= 0 ? !good && !bad : mine !== null && mine !== k, ground = truth ? ["#0c7a4c", "#c22b45"][k] : good ? "#0c7a4c" : bad ? "#c22b45" : TILES[k][0];
          return <button key={`${i}-${k}`} type="button" disabled={shut} aria-pressed={mine === k} onClick={() => pick(k)} style={{ background: ground, "--i": k } as React.CSSProperties} className={`rise relative flex min-h-28 touch-manipulation items-center gap-2.5 rounded-3xl border-b-5 border-black/25 px-3 py-3 text-left leading-tight font-semibold transition-[opacity,transform] duration-200 active:scale-95 sm:gap-4 sm:px-5 ${truth ? "flex-col justify-center text-center text-xl sm:text-2xl" : "text-base sm:text-xl"} ${dim || (late && mine !== k) ? "opacity-35" : ""} ${mine === k || (truth && good) ? "outline-4 outline-white" : ""} ${bad ? "shake" : ""}`}>
            {truth ? <Icon name={k ? "x" : "check"} className="size-10 shrink-0" /> : good || bad ? <Icon name={good ? "check" : "x"} className="pop size-7 shrink-0" /> : <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0 fill-white/90"><path d={TILES[k][1]} /></svg>}<span className={truth ? "" : "min-w-0 flex-1 break-words"}>{o}</span></button>; })}</div>}
    </>
  );
}

const SPARK = "M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10", FEW = 10;
/** The round is over: who won, the whole table, what it brought, and the words worth another look. */
function Final({ party, t, locale, onBack }: { party: Party; t: Ui; locale: string; onBack: () => void }) {
  const view = party.view!, d = view.round!, p = useProgress(), lines = d.table ?? [], me = lines.find((l) => l.id === view.me), solo = !d.rule.teams, teams = solo ? [] : teamTable(lines, d.team ?? {}, d.rule.teams).filter((x) => x.size), team = d.team?.[view.me], ours = teams.find((x) => x.team === team), place = me ? placeOf(lines, me.points) : 0, host = view.host === view.me;
  const [sure, setSure] = useState(false), [all, setAll] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), id = `${view.code}-${d.n}-${d.at}`, ready = d.right.length === d.quiz!.length;
  const won = solo ? !!me?.points && place === 1 : !!ours?.points && placeOf(teams, ours.points) === 1, answers = new Map(d.mine.map((m) => [m[0], m])), from = Math.min(...answers.keys()); // whoever came later is asked only from their first answer on
  const words = me && ready ? d.quiz!.flatMap((q, i) => (i < from ? [] : [{ word: q.word, ...d.real[i], sort: q.sort, right: answers.get(i)?.[1] === d.right[i], took: answers.get(i)?.[2] }])) : [], missed = words.filter((x) => !x.right), group = t.battle, kept = new Set(p.groups.find((g) => g.name === group)?.words.map((x) => x.word)), left = missed.filter((x) => !kept.has(x.word)), fight = p.fights.find((f) => f.id === id);
  useEffect(() => { const timer = setTimeout(() => setSure(true), 1_600); return () => clearTimeout(timer); }, []); // the last answers of all may still be on their way
  useEffect(() => {
    if (!sure || !ready || !me || !words.length) return; const others = solo ? lines.filter((l) => l.id !== me.id) : teams.filter((x) => x.team !== team);
    update((x) => battled(x, { id, user: "", name: t.party, look: p.look, photo: 0, mine: solo ? me.points : ours?.points ?? 0, theirs: Math.max(0, ...others.map((o) => o.points)), won, at: Date.now(), how: "party" }, words, d.rule.level)); follow(true);
  }, [sure, ready, id]); // eslint-disable-line react-hooks/exhaustive-deps -- a round that is over does not change
  const save = (list: typeof words) => update((x) => list.reduce((q, y) => toggleInGroup(q, group, { word: y.word, uz: y.uz, ru: y.ru }), addGroup(x, group)));
  const again = async () => { setBusy(true); const bad = await party.act("begin"); setBusy(false); setError(bad); };
  const title = !solo && teams[0]?.points ? fill(t.partyTeamWon, "", { name: teamName(teams[0].team, t) }) : solo && won ? t.youWon : place ? fill(t.partyPlace, place) : t.partyEnd, podium = [lines[1], lines[0], lines[2]];
  return (
    <>
      <div className="my-auto pt-2 pb-6 text-center">
        <div className="relative mx-auto w-fit">{won && Array.from({ length: 14 }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className={`burst size-7 ${i % 2 ? "fill-sky" : "fill-white"}`} style={{ "--a": `${i * 26}deg` } as React.CSSProperties}><path d={SPARK} /></svg>)}<Art name={won || !me ? "trophy" : "battle"} className="pop size-28 sm:size-36" /></div>
        <h1 role="status" className="rise mt-2 text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
        {!solo && <section className="mt-5 rounded-3xl bg-card p-5 text-left text-ink"><TeamBars lines={lines} party={party} t={t} /><p className="mt-3 text-sm text-soft">{t.partyAverage}</p></section>}
        <ol aria-hidden className="mx-auto mt-6 grid max-w-md grid-cols-3 items-end gap-2">{podium.map((l, k) => l ? <li key={l.id} className="rise flex min-w-0 flex-col items-center" style={turn([2, 3, 1][k])}><Head mate={party.people.get(l.id)} mine={l.id === view.me} className={k === 1 ? "size-20" : "size-16"} /><span className="mt-1.5 w-full truncate font-semibold">{party.people.get(l.id)?.name}</span><span className={`mt-1.5 grid w-full place-items-center rounded-t-2xl ${k === 1 ? "h-28 bg-white text-[#0a1b40]" : k ? "h-16 bg-white/15" : "h-20 bg-white/20"}`}><span><b className="block text-2xl leading-tight font-bold">{[2, 1, 3][k]}</b><span className="block text-sm font-semibold tabular-nums">{l.points}</span></span></span></li> : <li key={k} />)}</ol>
        <section className="rounded-3xl bg-card p-4 text-left text-ink sm:p-6"><h2 className="px-1 text-lg font-semibold">{t.partyTable}</h2><ol className="mt-2 space-y-1">{lines.slice(0, all ? undefined : FEW).map((l) => <Row key={l.id} line={{ ...l, run: 0 }} place={placeOf(lines, l.points)} party={party} t={t} light />)}</ol>{lines.length > FEW && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="mx-auto mt-2 block min-h-11 px-4 font-semibold text-blue">{all ? t.seeLess : `${t.seeAll} (${lines.length})`}</button>}</section>
        {fight && <div className="mt-3 grid grid-cols-2 gap-3">{([["target", `${fight.right}/${fight.count}`, t.foundOf], ["star", `+${fight.stars ?? 0}`, t.starsGot]] as const).map(([art, n, label]) => <div key={art} className="rise flex items-center gap-2.5 rounded-3xl bg-white/12 p-3 text-left"><Art name={art} className="size-12 shrink-0" /><p className="min-w-0"><b className="block text-2xl leading-tight font-bold tabular-nums">{n}</b><span className="block text-sm leading-tight text-white/85">{label}</span></p></div>)}</div>}
        {missed.length > 0 && <section className="mt-3 rounded-3xl bg-card p-5 text-left text-ink sm:p-6"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{t.wrongWords}</h2>{left.length > 1 && <button type="button" className="chip min-h-9 text-sm" onClick={() => save(left)}><Icon name="bookmark-simple" className="size-4" />{fill(t.missedSave, left.length)}</button>}</div>{!left.length && <p role="status" className="mt-1 text-sm text-good">{fill(t.savedTo, group)}</p>}
          <ul className="mt-2 divide-y divide-line">{missed.map((x) => <li key={x.word} className="flex items-center gap-2 py-2.5"><Speak text={x.word} label={t.listen2} /><span className="min-w-0 flex-1 pl-1"><b lang="en" className="font-semibold break-words">{x.word}</b><span className="block text-sm text-soft">{meaning(x, locale)}</span></span><button type="button" aria-pressed={kept.has(x.word)} aria-label={`${kept.has(x.word) ? t.saved : t.save}: ${x.word}`} onClick={() => save([x])} className={`round ${kept.has(x.word) ? "bg-fill text-white" : ""}`}><Icon name={kept.has(x.word) ? "check" : "plus"} className="size-5" /></button></li>)}</ul></section>}
      </div>
      <div className="sticky bottom-0 z-10 -mx-1 bg-linear-to-t from-[#061a4d] from-85% to-transparent px-1 pt-6 pb-[max(.75rem,var(--down))] text-center">{error && <p role="alert" className="mb-3 font-semibold">{trouble(error, t)}</p>}
        {host ? <div className="grid grid-cols-2 gap-2"><button type="button" onClick={onBack} className={`${GLASS} px-3`}>{t.partyBack}</button><button type="button" disabled={busy} onClick={() => void again()} className={`${WHITE} px-3`}><Icon name="play" className="size-5" />{t.partyAgain}</button></div> : <button type="button" onClick={onBack} className={`${WHITE} min-h-14 w-full text-lg`}>{t.partyBack}</button>}</div>
    </>
  );
}
