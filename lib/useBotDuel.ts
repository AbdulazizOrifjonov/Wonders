"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { press, SAYS, state, type Pick, type Side } from "./arena";
import type { Said, View } from "./duel";
import type { Person } from "./players";
import { cardOf } from "./progress";
import { chance } from "./stars";
import { playing, type Duel } from "./useDuel";
import { battle, useMe } from "./useMe";
import { useProgress } from "./useProgress";

export const BOT = "wonders.bot"; // no username may hold this one: it is kept for the robot (lib/arena.ts)
type Game = { id: string; asks: NonNullable<View["asks"]>; right: number[]; people: [Person, Person]; sides: [Side, Side]; /** what the robot will do with each word: the answer, and after how many milliseconds */ plan: [option: number, wait: number][] };
const some = (from: number, to: number) => from + Math.random() * (to - from);

/** A battle with the robot. Everything happens on this phone, by the same rules as between two people (lib/arena.ts); the robot is about as strong as the
    learner is, and its name and its picture say openly what it is. */
export function useBotDuel(count: number, level: string, names: { bot: string; you: string }): Duel {
  const p = useProgress(), me = useMe(), [game, setGame] = useState<Game | null>(null), [error, setError] = useState<string | null>(null), [, again] = useState(0), [said, setSaid] = useState<[Said | null, Said | null]>([null, null]);
  const live = useRef<Game | null>(null), since = useRef({ i: -1, at: 0 }), now = useCallback(() => Date.now(), []), show = () => again((n) => n + 1);
  const load = useCallback(async () => {
    setError(null); let got: { asks: Game["asks"]; right: number[] } | string = "net"; for (let n = 0; n < 3 && got === "net"; n++) got = await battle("bot", { count, level }); if (typeof got === "string") return setError(got);
    const card = cardOf(p, Date.now()), at = Date.now(), known = chance(p.arena.words, level), strong = Math.min(0.92, Math.max(0.4, known + some(-0.12, 0.08))), right = got.right;
    live.current = { id: `bot-${at.toString(36)}`, ...got, sides: [{ joined: at, start: at, picks: [] }, { joined: at, picks: [] }],
      people: [{ user: me.user ?? "", photo: me.v, seen: at, card: { ...card, name: card.name || (me.user ? "" : names.you) } }, { user: BOT, photo: 0, seen: at, card: { ...card, name: names.bot, look: "robot", frame: "", rated: 0 } }],
      plan: right.map((r) => (Math.random() < strong ? [r, some(1_700, 5_200 - strong * 1_800)] : [(r + 1 + Math.floor(Math.random() * 3)) % 4, some(2_600, 6_500)])) };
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
  const robotDone = !!game?.sides[1].picks.some((x) => x[0] === i), hurry = !!own?.[2];
  useEffect(() => { // it hurries when the learner has already found the word
    if (phase !== "ask" || robotDone) return; const [option, wait] = live.current!.plan[i], gone = performance.now() - since.current.at, left = hurry ? Math.min(wait - gone, some(250, 950)) : wait - gone;
    const t = setTimeout(() => { put(1, i, option, performance.now() - since.current.at); }, Math.max(60, left)); return () => clearTimeout(t);
  }, [phase, i, robotDone, hurry, put]);
  const on = phase === "ready" || phase === "ask" || phase === "shown"; useEffect(() => { playing.on = on; return () => { playing.on = false; }; }, [on]);
  const over = phase === "over", known = (n: number) => over || n < i || (n === i && (phase === "shown" || !!own));
  const view: View | null = game && { id: game.id, now: now(), me: 0, count, level, people: game.people, asks: game.asks, memo: "", right: game.right.map((r, n) => (known(n) ? r : -1)), sides: [game.sides[0], { ...game.sides[1], picks: game.sides[1].picks.map((x) => (known(x[0]) ? x : [x[0], -1, x[2], x[3], x[4]])) }] };
  return {
    view, s, error, mine: own ? own[1] : null, now, said,
    act: async (what) => { const g = live.current; if (what === "leave" && g) { live.current = { ...g, sides: [{ ...g.sides[0], left: Date.now() }, g.sides[1]] }; setGame(live.current); } else if (!g) await load(); return null; },
    pick: (option) => { if (phase === "ask" && !own) put(0, i, option, Math.round(performance.now() - since.current.at)); },
    say: (n) => { setSaid((x) => [[n, Date.now()], x[1]]); setTimeout(() => setSaid((x) => [x[0], [n === 0 ? 0 : n === SAYS.length - 1 ? n : Math.floor(Math.random() * 4), Date.now()]]), some(700, 1_600)); },
  };
}
