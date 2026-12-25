import type { Card, Person } from "./players.ts";

/** Ten players led by the phone itself. They step in when nobody else is there to play, everywhere marked as AI players (see t.aiPlayer), and they are in no ranking.
    Their usernames have forms that username() in lib/arena.ts refuses, so none of them ever takes a name away from a person. `quick`: how fast each of them
    answers beside the learner; `days`, `won`: what stands in the profile. */
export const CAST = {
  jasur: { name: "Jasur", user: "jasur__07", quick: 0.92, days: 21, won: 0.55 }, sardor: { name: "Sardor", user: "_sardor_s", quick: 1.06, days: 9, won: 0.48 }, temur: { name: "Temur", user: "temur__uz", quick: 0.97, days: 34, won: 0.51 },
  bekzod: { name: "Bekzod", user: "_bek.zod", quick: 1.1, days: 5, won: 0.44 }, islom: { name: "Islom", user: "islom__ingliz", quick: 1, days: 16, won: 0.5 }, malika: { name: "Malika", user: "malika__m", quick: 0.95, days: 40, won: 0.57 },
  nilufar: { name: "Nilufar", user: "_nilu.far", quick: 1.04, days: 12, won: 0.49 }, zilola: { name: "Zilola", user: "zilola__xon", quick: 0.9, days: 27, won: 0.58 }, shahnoza: { name: "Shahnoza", user: "_shahnoza_", quick: 1.08, days: 7, won: 0.46 }, kamola: { name: "Kamola", user: "kamola__k", quick: 1.01, days: 18, won: 0.52 },
} as const;
export type CastId = keyof typeof CAST;
export const CAST_IDS = Object.keys(CAST) as CastId[];
export const isCast = (id: unknown): id is CastId => typeof id === "string" && Object.hasOwn(CAST, id);
/** Whose username it is. */
export const castOf = (user: string): CastId | null => CAST_IDS.find((id) => CAST[id].user === user) ?? null;

/** Somebody the learner has not met in the last games. */
export function someone(met: string[], random = Math.random): CastId { const fresh = CAST_IDS.filter((id) => !met.slice(0, 5).includes(CAST[id].user)); return fresh[Math.floor(random() * fresh.length)]; }
/** The profile of one of them: about as far as the learner is, so that the two fit together. The same learner sees the same numbers. */
export function castPerson(id: CastId, learner: Pick<Card, "words" | "level">, now: number): Person {
  const c = CAST[id], n = CAST_IDS.indexOf(id), games = c.days * 4 + n * 3, words = Math.max(300, Math.round((learner.words * (0.88 + ((n * 7) % 10) * 0.027)) / 10) * 10), level = Math.max(2, learner.level + (n % 4) - 1);
  return { user: c.user, photo: 0, seen: now, card: { name: c.name, look: id, level, xp: level * 90, streak: 1 + (n % 6), learned: Math.round(words / 14), answers: games * 11, days: c.days, games, won: Math.round(games * c.won), week: Array.from({ length: 7 }, (_, d) => ((n * 5 + d * 7) % 9) * 6), badges: ["first", "words", "answers", ...(c.days > 14 ? ["week"] : [])], words, rated: games, frame: "" } };
}
