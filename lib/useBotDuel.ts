"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { FOUND, press, SAYS, state, WAIT, type Pick, type Side } from "./arena";
import { CAST, castOf, castPerson, type CastId } from "./cast";
import { teacherChoice } from "./choice";
import type { Said, View } from "./duel";
import type { Person } from "./players";
import { cardOf } from "./progress";
import { mind, plan, type Mind } from "./rival";
import { playing, type Duel } from "./useDuel";
import { battle, useMe } from "./useMe";
import { useProgress } from "./useProgress";

export const BOT = "wonders.bot"; // the teacher: no username may hold this one (lib/arena.ts)
/** Whether this one is led by the phone: the teacher or one of lib/cast.ts. */
export const isAi = (user: string) => user === BOT || !!castOf(user);
type Game = { id: string; asks: NonNullable<View["asks"]>; right: number[]; people: [Person, Person]; sides: [Side, Side]; /** how strong the other one is, and what it does with each word: the answer, and after how many milliseconds */ mind: Mind; plan: [option: number, wait: number][] };
const some = (from: number, to: number) => from + Math.random() * (to - from);

/** A battle with the teacher, or with `who` of lib/cast.ts. Everything happens on this phone, by the same rules as between two people (lib/arena.ts); how strong the
    other one is depends on the learner (lib/rival.ts), and the page says openly that it is an AI player. */
export function useBotDuel(count: number, level: string, who: CastId | null, names: { teacher: string; you: string }): Duel {
  const p = useProgress(), me = useMe(), [game, setGame] = useState<Game | null>(null), [error, setError] = useState<string | null>(null), [, again] = useState(0), [said, setSaid] = useState<[Said | null, Said | null]>([null, null]);
  const live = useRef<Game | null>(null), since = useRef({ i: -1, at: 0 }), now = useCallback(() => Date.now(), []), show = () => again((n) => n + 1);
  const load = useCallback(async () => {
    setError(null); let got: { asks: Game["asks"]; right: number[] } | string = "net"; for (let n = 0; n < 3 && got === "net"; n++) got = await battle("bot", { count, level }); if (typeof got === "string") return setError(got);
    const card = cardOf(p, Date.now()), at = Date.now();
    live.current = { id: `bot-${at.toString(36)}`, ...got, sides: [{ joined: at, ...(!who && { start: at }), picks: [] }, { joined: who ? at - WAIT + FOUND : at, picks: [] }], mind: mind(p.arena, level, who ? CAST[who].quick : 1), plan: [],
      people: [{ user: me.user ?? "", photo: me.v, seen: at, card: { ...card, name: card.name || (me.user ? "" : names.you) } }, who ? castPerson(who, card, at) : { user: BOT, photo: 0, seen: at, card: { ...card, name: names.teacher, look: teacherChoice(), frame: "", rated: 0 } }] };
    setGame(live.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the battle is made once
  useEffect(() => { void load(); }, [load]);
  const s = game && state(count, game.sides[0], game.sides[1], now()), phase = s?.phase, i = s?.i ?? 0, until = s?.until ?? 0, own = game?.sides[0].picks.find((x) => x[0] === i);
  /** Writes an answer down; the same rule decides for both whether it still counts. */
  const put = useCallback((who: 0 | 1, word: number, option: number, took: number): Pick | null => {
    const g = live.current!, got = press(count, g.sides, who, word, option, option === g.right[word], took, Date.now()); if (!got) return null;
    const sides = g.sides.map((x, k) => (k === who ? { ...x, picks: [...x.picks, got] } : x)) as Game["sides"]; live.current = { ...g, sides }; setGame(live.current); return got;
  }, [count]);
  useEffect(() => { if (!until) return; const t = setTimeout(show, Math.max(16, until - now() + 8)); return () => clearTimeout(t); }, [until, phase, i, game, now]);
  useEffect(() => { if (phase === "ask" && since.current.i !== i) since.current = { i, at: performance.now() }; }, [phase, i]);
  const answered = !!game?.sides[1].picks.some((x) => x[0] === i), hurry = !!own;
  useEffect(() => { // when the learner has answered, it is already settled who was quicker: then nobody has to wait for long
    if (phase !== "ask" || answered) return; const g = live.current!, r = g.right[i];
    if (!g.plan[i]) { const it = plan(g.mind, count, i, g.sides, state(count, g.sides[0], g.sides[1], now()).firsts); g.plan[i] = [it.right ? r : (r + 1 + Math.floor(Math.random() * 3)) % 4, it.wait]; }
    const [option, wait] = g.plan[i], gone = performance.now() - since.current.at, left = hurry ? Math.min(wait - gone, some(450, 1_900)) : wait - gone;
    const t = setTimeout(() => { put(1, i, option, performance.now() - since.current.at); }, Math.max(60, left)); return () => clearTimeout(t);
  }, [phase, i, answered, hurry, put, count, now]);
  const on = phase === "ready" || phase === "ask" || phase === "shown"; useEffect(() => { playing.on = on; return () => { playing.on = false; }; }, [on]);
  const over = phase === "over", known = (n: number) => over || n < i || (n === i && (phase === "shown" || !!own));
  const view: View | null = game && { id: game.id, now: now(), me: 0, ...(who && { random: true }), count, level, people: game.people, asks: game.asks, memo: "", right: game.right.map((r, n) => (known(n) ? r : -1)), sides: [game.sides[0], { ...game.sides[1], picks: game.sides[1].picks.map((x) => (known(x[0]) ? x : [x[0], -1, x[2], x[3], x[4]])) }] };
  return {
    view, s, error, mine: own ? own[1] : null, now, said, cut: false, lost: false, sure: true, done: true,
    act: async (what) => { const g = live.current; if (what === "leave" && g) { live.current = { ...g, sides: [{ ...g.sides[0], left: Date.now() }, g.sides[1]] }; setGame(live.current); } else if (!g) await load(); return null; },
    pick: (option) => { if (phase === "ask" && !own) put(0, i, option, Math.round(performance.now() - since.current.at)); },
    say: (n) => { setSaid((x) => [[n, Date.now()], x[1]]); setTimeout(() => setSaid((x) => [x[0], [n === 0 ? 0 : n === SAYS.length - 1 ? n : Math.floor(Math.random() * 4), Date.now()]]), some(700, 1_600)); },
  };
}
