"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LOST, state, type State } from "./arena";
import type { Said, View } from "./duel";
import { newer } from "./newer";
import { battle, setDuel } from "./useMe";

/** True while a battle is being played: then nobody is asked about calls. */
export const playing = { on: false };
/** How often the server is asked while waiting, before the start, before and after the own answer. Between the answers the phone works the picture out by itself (lib/arena.ts). */
const EVERY = { waiting: 1_800, refused: 0, lobby: 1_100, ready: 1_500, ask: 900, answered: 450, shown: 900, over: 0 };

/** Battles that another page has just been told about: the first picture is there at once. */
export const met = new Map<string, View>();
const skew = new Map<string, number>();
export function meet(v: View) { met.set(v.id, v); skew.set(v.id, v.now - Date.now()); }

export type Duel = { view: View | null; s: State | null; error: string | null; /** the answer that was pressed on the current word */ mine: number | null; /** the time of the server */ now: () => number; act: (what: string, more?: object) => Promise<string | null>; pick: (option: number) => void; /** sends a little picture (lib/arena.ts, SAYS) */ say: (n: number) => void; /** the last ones of the learner and of the other one */ said: [mine: Said | null, theirs: Said | null];
  /** nothing comes from the server: this phone is offline */ cut: boolean; /** nothing is heard of the other one */ lost: boolean; /** the server has confirmed the end */ sure: boolean; /** and nothing more can come */ done: boolean };
/** Without a word from the server for so long, the learner is told. */
const SILENCE = 4_000;
export function useDuel(id: string, /** the call was accepted already */ join = false): Duel {
  const [first] = useState(() => met.get(id) ?? null), [view, setView] = useState<View | null>(first), [mySay, setMySay] = useState<Said | null>(null), [error, setError] = useState<string | null>(null), [, again] = useState(0), [press, setPress] = useState<{ i: number; option: number } | null>(null), [cut, setCut] = useState(false), [done, setDone] = useState(false), heard = useRef(0), asking = useRef(0);
  const off = useRef({ by: first ? (skew.get(id) ?? 0) : 0, trip: first ? 5_000 : Infinity }), since = useRef({ i: -1, at: 0 }), last = useRef<View | null>(first);
  const now = useCallback(() => Date.now() + off.current.by, []);
  const act = useCallback(async (what: string, more: object = {}) => {
    let from = 0, got: View | string = "gone", to = 0;
    for (let n = 0; n < 4 && got === "gone"; n++) { // a battle made this very second may not be seen everywhere yet
      if (n) await new Promise((r) => setTimeout(r, 300 + n * 300));
      from = Date.now(); got = await battle<View>(what, { id, full: !last.current?.asks, memo: last.current?.memo, ...more }); to = Date.now();
    }
    if (typeof got === "string") { if (got !== "net" && got !== "store") setError(got); else if (Date.now() - heard.current > SILENCE) setCut(true); if (got === "gone") setDuel(null); return got; }
    heard.current = Date.now(); setCut(false);
    if (to - from < off.current.trip * 1.5) off.current = { by: got.now - (from + to) / 2, trip: Math.min(off.current.trip, to - from) }; // the quickest answer knows the time best
    last.current = newer(last.current, got); setView(last.current); setError(null); return null;
  }, [id]);
  /** The usual question. Without a connection the questions wait for their answer, so no more than three are on the way. */
  const look = useCallback(async (more?: object) => { if (asking.current > 2) return; asking.current++; await act("look", more); asking.current--; }, [act]);
  const s = view && state(view.count, view.sides[0], view.sides[1], now()), sure = !!view && !!s && s.phase === "over" && state(view.count, view.sides[0], view.sides[1], view.now).phase === "over", phase = s?.phase, i = s?.i ?? 0, until = s?.until ?? 0;
  const own = view && view.me !== null ? view.sides[view.me]?.picks.find((p) => p[0] === i) : undefined, mine = press?.i === i ? press.option : own ? own[1] : null;
  const answered = phase === "ask" && mine !== null, known = !!view && (view.right[i] ?? -1) >= 0;
  useEffect(() => { heard.current = Date.now(); void act(join ? "yes" : "look"); }, [act, join]);
  useEffect(() => { if (!until) return; const t = setTimeout(() => again((n) => n + 1), Math.max(16, until - now() + 8)); return () => clearTimeout(t); }, [until, phase, i, view, now]);
  useEffect(() => { if (phase === "ask" && since.current.i !== i) since.current = { i, at: performance.now() }; }, [phase, i]);
  const since0 = phase === "waiting" && view ? now() - view.sides[0].joined : 0; // a call that nobody answers is asked about less and less
  const wait = !phase ? 1_200 : since0 > 900_000 ? 0 : since0 > 180_000 ? 6_000 : phase === "over" && !sure ? 1_000 : EVERY[answered ? "answered" : phase];
  useEffect(() => {
    if (phase === "shown" && !known) void look(); // the right answer is told only now
    if (!wait || error) return;
    const timer = setInterval(() => { if (document.hidden) return; if (Date.now() - heard.current > Math.max(SILENCE, wait * 2.5)) setCut(true); void look(); }, wait), seen = () => { if (!document.hidden) { heard.current = Date.now(); void look(); } }, off = () => setCut(true);
    document.addEventListener("visibilitychange", seen); addEventListener("online", seen); addEventListener("offline", off); return () => { clearInterval(timer); document.removeEventListener("visibilitychange", seen); removeEventListener("online", seen); removeEventListener("offline", off); };
  }, [wait, phase, known, look, error]);
  // The end that this phone has worked out counts only when the server says the same: without a connection the phone knows neither its own last answers nor those of the other one.
  useEffect(() => { if (phase === "over") void look({ full: true }); }, [phase, look]);
  useEffect(() => { if (!sure) return; const one = setTimeout(() => void look({ full: true }).then(() => setDone(true)), 1_200), two = setTimeout(() => void look({ full: true }), 3_500); return () => { clearTimeout(one); clearTimeout(two); }; }, [sure, look]);
  const on = phase === "ready" || phase === "ask" || phase === "shown", me = view?.me ?? null;
  useEffect(() => { if (me === null) return; playing.on = on || phase === "lobby"; if (on) setDuel(id); else if (phase === "over" || phase === "refused") setDuel(null); return () => { playing.on = false; }; }, [on, phase, id, me]);
  // A call that nobody has answered ends with its page.
  const waits = useRef(false); useEffect(() => { waits.current = phase === "waiting" && me === 0; }, [phase, me]);
  useEffect(() => { let here = true; const t = setTimeout(() => { here = false; }, 400); return () => { clearTimeout(t); if (!here && waits.current) void battle("leave", { id }); }; }, [id]);
  const pick = (option: number) => {
    if (phase !== "ask" || mine !== null) return; setPress({ i, option }); const took = Math.round(performance.now() - since.current.at);
    const kept = () => { const v = last.current; return !!v && v.me !== null && !!v.sides[v.me]?.picks.some((p) => p[0] === i); };
    const open = () => { const v = last.current, x = v && state(v.count, v.sides[0], v.sides[1], now()); return x?.phase === "ask" && x.i === i; };
    const send = async () => { const error = await act("pick", { word: i, option, took }); if ((error === "net" || error === "store" || !error) && !kept() && open()) setTimeout(() => void send(), 350); }; void send(); // until the server has it or the word is over
  };
  const say = (n: number) => { setMySay([n, now()]); void battle("say", { id, n }); };
  const lost = (on || (phase === "over" && !sure)) && !cut && !!view?.last && now() - view.last > LOST;
  return { view, s, error, mine, now, act, pick, say, said: [mySay, view?.said ?? null], cut, lost, sure, done };
}
