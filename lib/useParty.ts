"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cleanRule, CROWD, RULE, walk, type Mate, type Rule, type Walk } from "./crowd";
import { api } from "./net";
import type { View } from "./party";
import { playing } from "./useDuel";
import { getMe } from "./useMe";

const SEAT = "wonders.seat", HERE = "wonders.room"; let own = "";
/** A secret number of this phone: the server makes the seat out of it, so nobody else can answer from there. */
function seat(): string { try { own ||= localStorage.getItem(SEAT) ?? ""; } catch { /* private mode: until the page closes */ } if (!/^[0-9a-f]{32}$/.test(own)) { own = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""); try { localStorage.setItem(SEAT, own); } catch { /* private mode */ } } return own; }
/** The room this window sits in: after the page was loaded anew it goes back by itself. */
const sat = (code: string) => { try { return sessionStorage.getItem(HERE) === code; } catch { return false; } }, sit = (code: string | null) => { try { if (code) sessionStorage.setItem(HERE, code); else sessionStorage.removeItem(HERE); } catch { /* private mode */ } };
/** The settings of the last game that was opened here. */
const RULES = "wonders.rule"; export const lastRule = (): Rule => { try { return cleanRule(JSON.parse(localStorage.getItem(RULES) ?? "null")); } catch { return RULE; } }, keepRule = (rule: Rule) => { try { localStorage.setItem(RULES, JSON.stringify(rule)); } catch { /* private mode */ } };
const body = (what: string, more: object) => { const { user, key } = getMe(); return JSON.stringify({ v: CROWD, do: what, seat: seat(), ...((what === "open" || what === "join") && user && { user, key }), ...more }); };
async function ask(what: string, more: object = {}): Promise<View | string> { try { const r = await api("/api/party", { method: "POST", body: body(what, more), cache: "no-store", signal: AbortSignal.timeout(what === "pick" ? 4_000 : 10_000) }), x = await r.json().catch(() => null); return r.ok && x ? x : String(x?.error ?? "net"); } catch { return "net"; } }

/** Rooms that this window has just opened: the first picture is there at once. */
const met = new Map<string, View>(), skew = new Map<string, number>();
export async function openRoom(name: string, look: string): Promise<string | { code: string }> { const got = await ask("open", { name, look, rule: lastRule() }); if (typeof got === "string") return got; met.set(got.code, got); skew.set(got.code, got.now - Date.now()); sit(got.code); return { code: got.code }; }

/** What this phone knows after one more reply; one that was overtaken changes nothing, and what is not sent again stays. */
export function after(last: View | null, got: View): View {
  if (!last) return got; if (got.now < last.now) return { ...last, crew: last.crew ?? got.crew };
  const a = last.round, b = got.round, same = !!a && !!b && a.n === b.n; if (a && (!b || b.n < a.n)) return { ...got, crew: got.crew ?? last.crew, n: Math.max(got.n, last.n), round: a };
  return { ...got, crew: got.crew ?? last.crew, round: !b ? null : !same ? b : { ...b, quiz: b.quiz ?? a.quiz, table: b.table ?? a.table, team: b.team ?? a.team, ...(a.closes.length > b.closes.length && { closes: a.closes, right: a.right, real: a.real, table: a.table }), mine: [...new Map([...a.mine, ...b.mine].map((m) => [m[0], m])).values()] } };
}

export type Party = { view: View | null; w: Walk | null; error: string | null; /** the option that was pressed on this question */ mine: number | null; now: () => number; cut: boolean; join: (name?: string) => Promise<string | null>; /** it goes back to its seat by itself */ coming: boolean; /** why it could not */ refused: string | null; act: (what: "rule" | "begin" | "side", more?: object) => Promise<string | null>; pick: (option: number) => void; leave: () => void; people: Map<string, Mate> };
const SILENCE = 5_000;
export function useParty(code: string, /** how a guest is called and looks; a username brings its own */ guest: { name: string; look: string }): Party {
  const [first] = useState(() => met.get(code) ?? null), [view, setView] = useState<View | null>(first), [error, setError] = useState<string | null>(null), [cut, setCut] = useState(false), [coming, setComing] = useState(() => !first && sat(code)), [refused, setRefused] = useState<string | null>(null), [press, setPress] = useState<{ n: number; i: number; option: number } | null>(null), [, again] = useState(0);
  const last = useRef<View | null>(first), off = useRef({ by: first ? skew.get(code) ?? 0 : 0, trip: first ? 5_000 : Infinity }), heard = useRef(0), asking = useRef(0), since = useRef({ at: 0, id: "" }), away = useRef(0), sitting = useRef(!!first), card = useRef(guest); card.current = guest;
  const now = useCallback(() => Date.now() + off.current.by, []);
  const say = useCallback(async (what: string, more: object = {}): Promise<string | null> => {
    const from = Date.now(), v = last.current, got = await ask(what, { code, round: v?.round?.quiz ? v.round.n : 0, stamp: v?.stamp, seen: v?.round?.closes.length, ...more }), to = Date.now();
    if (typeof got === "string") { if (got === "net" || got === "store") { if (Date.now() - heard.current > SILENCE) setCut(true); } else if (what === "look") setError(got); return got; }
    heard.current = to; setCut(false); if (to - from < off.current.trip * 1.5) off.current = { by: got.now - (from + to) / 2, trip: Math.min(off.current.trip, to - from) }; // the quickest answer knows the time best
    last.current = after(last.current, got); setView(last.current); setError(null); return null;
  }, [code]);
  const look = useCallback(async () => { if (asking.current > 2) return; asking.current++; await say("look"); asking.current--; }, [say]);
  const join = useCallback(async (name = card.current.name) => { const bad = await say("join", { name, look: card.current.look, full: true }); if (!bad) { sit(code); sitting.current = true; } else if (bad !== "net" && bad !== "store") sit(null); away.current = 0; setRefused(bad); setComing(false); return bad; }, [say, code]);

  const d = view?.round, w = d?.quiz ? walk(d.at, d.quiz.map((q) => q.sort), (i) => d.closes[i] ?? Infinity, now()) : null, phase = w?.phase, i = w?.i ?? 0, until = w?.until ?? 0, key = `${d?.n}:${i}`;
  const mine = press && press.n === d?.n && press.i === i ? press.option : d?.mine.find((m) => m[0] === i)?.[1] ?? null, told = phase !== "shown" || (d?.right.length ?? 0) > i, here = !!view?.here;
  useEffect(() => { heard.current = Date.now(); void look(); }, [look]);
  useEffect(() => { if (!until) return; const t = setTimeout(() => again((n) => n + 1), Math.max(16, until - now() + 8)); return () => clearTimeout(t); }, [until, phase, i, view, now]);
  useEffect(() => { if (phase === "ask" && since.current.id !== key) since.current = { id: key, at: performance.now() }; }, [phase, key]);
  // How often the server is asked: the bigger the crowd, the calmer.
  const big = 1 + (view?.crew?.length ?? 0) / 40, wait = !view ? 1_500 : phase === "ask" ? (mine === null ? 1_900 : 1_000) * big : phase === "shown" ? (told ? 2_500 : 500) : phase === "ready" ? 2_500 : 1_900 * big;
  useEffect(() => { if (phase === "shown" || phase === "over") void look(); }, [phase, i, look]);
  useEffect(() => {
    if (error) return; const timer = setInterval(() => { if (document.hidden) return; if (Date.now() - heard.current > Math.max(SILENCE, wait * 2.5)) setCut(true); void look(); }, wait), seen = () => { if (!document.hidden) { heard.current = Date.now(); void look(); } }, gone = () => setCut(true);
    document.addEventListener("visibilitychange", seen); addEventListener("online", seen); addEventListener("offline", gone); return () => { clearInterval(timer); document.removeEventListener("visibilitychange", seen); removeEventListener("online", seen); removeEventListener("offline", gone); };
  }, [wait, look, error]);
  // The list of a room is written by many at once, so an entry can get lost. Whoever sat there and is missing twice in a row sits down again.
  useEffect(() => { if (!view) return; if (view.here) { away.current = 0; sitting.current = true; return; } if (sat(code) && ++away.current >= (sitting.current ? 2 : 1)) { away.current = -3; void join(); } }, [view, code, join]);
  useEffect(() => { playing.on = here; return () => { playing.on = false; }; }, [here]);
  useEffect(() => { // the screen stays on while one sits in a room
    if (!here) return; let lock: WakeLockSentinel | undefined, over = false; const hold = async () => { if (document.hidden) return; try { const l = await navigator.wakeLock?.request("screen"); if (over) void l?.release(); else lock = l; } catch { /* the phone saves its battery */ } };
    void hold(); document.addEventListener("visibilitychange", hold); return () => { over = true; document.removeEventListener("visibilitychange", hold); void lock?.release().catch(() => {}); };
  }, [here]);
  const leave = useCallback(() => { sit(null); met.delete(code); void fetch("/api/party", { method: "POST", body: body("leave", { code }), keepalive: true }).catch(() => {}); }, [code]);
  useEffect(() => { const bye = () => { if (last.current?.here) void fetch("/api/party", { method: "POST", body: body("leave", { code }), keepalive: true }).catch(() => {}); }; addEventListener("pagehide", bye); return () => removeEventListener("pagehide", bye); }, [code]);
  // Another page of the site: the seat is free again. The first half second does not count, there React tries the page twice.
  useEffect(() => { let young = true; const t = setTimeout(() => { young = false; }, 400); return () => { clearTimeout(t); if (!young && last.current?.here && sat(code)) leave(); }; }, [code, leave]);

  const pick = (option: number) => {
    if (phase !== "ask" || mine !== null || !d || !here || d.shows === view?.me) return; const n = d.n; setPress({ n, i, option }); const took = Math.round(performance.now() - since.current.at);
    const kept = () => !!last.current?.round?.mine.some((m) => m[0] === i), open = () => { const r = last.current?.round, x = r?.quiz && r.n === n && walk(r.at, r.quiz.map((q) => q.sort), (k) => r.closes[k] ?? Infinity, now()); return !!x && x.phase === "ask" && x.i === i; };
    const send = async () => { await say("pick", { n, i, option, took }); if (!kept() && open()) setTimeout(() => void send(), 350); }; void send(); // until the server has it or the question is over
  };
  return { view, w, error, mine, now, cut, join, coming, refused, act: say, pick, leave, people: new Map(view?.crew?.map((m) => [m.id, m])) };
}
