// What the teachers with a human face feel, as numbers from -1 to 1. Nothing here knows how a face is drawn (lib/face.ts), so tests can read it.
import type { Mood } from "./mood.ts";

/** `inner` lifts the inner ends of the brows (worry), `knit` brings them together, `odd` lifts only one; `lid` lowers the lids, `big` opens the eyes; `roll` is in radians. */
export const REST_FACE = { smile: 0.72, open: 0, round: 0, brow: 0, inner: 0, knit: 0, odd: 0, lid: 0, big: 0, cheeks: 0.2, wink: 0, lookX: 0, lookY: 0, yaw: 0, pitch: 0, roll: 0, hop: 0 };
export type Look = typeof REST_FACE;
const look = (x: Partial<Look>): Look => ({ ...REST_FACE, ...x });
/** A feeling `age` seconds after it came: the mouth closes to a smile and the brows sink, as with people; what is thought about or felt sorry for stays. */
export function softened(x: Look, age: number): Look {
  const t = Math.max(0, Math.min(1, (age - 1.6) / 2)), s = t * t * (3 - 2 * t); if (!s || x.smile < 0.6) return x;
  return { ...x, open: x.open * (1 - s), round: x.round * (1 - s), smile: x.smile - Math.max(0, x.smile - 0.9) * 0.6 * s, brow: x.brow * (1 - 0.6 * s), big: x.big * (1 - 0.7 * s), odd: x.odd * (1 - 0.5 * s), cheeks: x.cheeks - Math.max(0, x.cheeks - 0.3) * 0.6 * s, lid: x.lid * (1 - 0.6 * s) };
}
export const FACE: Record<Mood, Look> = {
  calm: look({}),
  hello: look({ smile: 1.25, open: 0.34, brow: 0.55, cheeks: 0.8, roll: 0.05, pitch: -0.12, hop: 0.35 }),
  happy: look({ smile: 1.3, open: 0.5, brow: 0.45, cheeks: 1.1, lid: 0.1, pitch: -0.15, hop: 1 }),
  proud: look({ smile: 1.4, open: 0.16, brow: 0.3, cheeks: 1, lid: 0.14, pitch: -0.4, roll: 0.045, hop: 0.6 }),
  listen: look({ smile: 0.55, brow: 0.35, big: 0.35, yaw: -0.22, roll: -0.085, pitch: 0.06 }),
  think: look({ smile: 0.05, round: 0.12, brow: 0.1, odd: 0.75, knit: 0.35, lookX: 0.55, lookY: -0.7, yaw: 0.4, pitch: -0.2, roll: 0.06, cheeks: 0 }),
  wow: look({ smile: 0.6, open: 0.42, round: 0.42, brow: 1, big: 1, cheeks: 0.2, pitch: -0.25, hop: 0.7 }),
  sorry: look({ smile: -0.75, brow: 0.15, inner: 1, knit: 0.5, lid: 0.12, lookY: 0.25, pitch: 0.4, roll: 0.055, cheeks: 0 }),
  explain: look({ smile: 0.75, brow: 0.22, odd: 0.12, yaw: 0.1, cheeks: 0.35 }),
  wink: look({ smile: 1.35, open: 0.14, wink: 1, brow: 0.2, odd: -0.5, cheeks: 0.95, roll: 0.08, yaw: 0.15 }),
  love: look({ smile: 1.4, open: 0.12, inner: 0.35, brow: 0.25, lid: 0.2, cheeks: 1.2, roll: 0.09, pitch: 0.08 }),
};
