// The opening of the site (lib/intro.ts) for the two apps, which show it before there is a page: the same star, the same times.
import { COLOUR, DISC, FACETS, LETTER, RIM } from "../lib/star.ts";

/** One movement: from, to, how long, after which wait (seconds) and with which curve. */
const FLY = [0.2, 0.85, 0.25, 1.12], RING = [0.2, 1.3, 0.4, 1], TURN = [0.2, 1.35, 0.4, 1];
export const TIMES = { fly: 0.74, step: 0.022, ring: [0.56, 0.5], disc: [0.66, 0.6], /** the sign stands, the page may be shown */ done: 1.35 };
const turn = (i) => (i * 7) % 16, MARGIN = 16, FIELD = 48 + 2 * MARGIN, CIRCLE = `M24 ${24 - DISC.r}a${DISC.r} ${DISC.r} 0 1 1 0 ${2 * DISC.r}a${DISC.r} ${DISC.r} 0 1 1 0 ${-2 * DISC.r}z`;

/** Android: a drawing and its movements as resources. The phone runs them beside the app, so they stay even while the browser inside it wakes up. */
export function android(dp) {
  const ns = 'xmlns:android="http://schemas.android.com/apk/res/android"', top = '<?xml version="1.0" encoding="utf-8"?>\n', at = 'android:pivotX="24" android:pivotY="24"', attrs = (o) => Object.entries(o).map(([k, v]) => `android:${k}="${v}"`).join(" ");
  const ways = FACETS.map((f) => Math.round(f.way));
  const facets = FACETS.map((f, i) => `<group android:name="a${i}" ${at} android:rotation="${ways[i] - 110}"><group android:name="b${i}" ${at} android:translateY="-91" android:rotation="${40 - ways[i]}" android:scaleX=".35" android:scaleY=".35"><path android:name="c${i}" android:fillColor="${f.fill}" android:fillAlpha="0" android:pathData="${f.d}"/></group></group>`).join("");
  const star = `${top}<vector ${ns} ${attrs({ width: `${dp}dp`, height: `${dp}dp`, viewportWidth: FIELD, viewportHeight: FIELD })}><group android:translateX="${MARGIN}" android:translateY="${MARGIN}">`
    + `<group android:name="rim" ${at} android:scaleX=".55" android:scaleY=".55" android:rotation="-22.5"><path android:name="rimIn" ${attrs({ fillColor: COLOUR.rim, strokeColor: COLOUR.edge, strokeWidth: 0.9, strokeLineJoin: "round", fillAlpha: 0, strokeAlpha: 0, pathData: RIM })}/></group>${facets}`
    + `<group android:name="disc" ${at} android:scaleX=".1" android:scaleY=".1" android:rotation="-200"><path android:name="discIn" ${attrs({ fillColor: COLOUR.disc, strokeColor: COLOUR.ring, strokeWidth: DISC.line, fillAlpha: 0, strokeAlpha: 0, pathData: CIRCLE })}/><path android:name="letterIn" ${attrs({ fillColor: COLOUR.letter, fillAlpha: 0, pathData: LETTER })}/></group></group></vector>\n`;
  const move = (what, from, to, long, wait, curve = "") => `<objectAnimator ${attrs({ propertyName: what, valueFrom: from, valueTo: to, valueType: "floatType", duration: Math.round(long * 1000), startOffset: Math.round(wait * 1000), interpolator: curve ? `@interpolator/${curve}` : "@android:interpolator/linear" })}/>`;
  const target = (name, ...moves) => `<target android:name="${name}"><aapt:attr name="android:animation"><set>${moves.join("")}</set></aapt:attr></target>`, seen = (name, long, wait, line = true) => target(name, move("fillAlpha", 0, 1, long, wait), ...(line ? [move("strokeAlpha", 0, 1, long, wait)] : []));
  const [ringAt, ring] = TIMES.ring, [discAt, disc] = TIMES.disc, all = [
    ...ways.flatMap((way, i) => { const wait = turn(i) * TIMES.step, m = (what, from, to) => move(what, from, to, TIMES.fly, wait, "fly"); return [target(`a${i}`, m("rotation", way - 110, way)), target(`b${i}`, m("translateY", -91, 0), m("rotation", 40 - way, -way), m("scaleX", 0.35, 1), m("scaleY", 0.35, 1)), seen(`c${i}`, TIMES.fly * 0.35, wait, false)]; }),
    target("rim", move("scaleX", 0.55, 1, ring, ringAt, "ring"), move("scaleY", 0.55, 1, ring, ringAt, "ring"), move("rotation", -22.5, 0, ring, ringAt, "ring")), seen("rimIn", ring * 0.5, ringAt),
    target("disc", move("scaleX", 0.1, 1, disc, discAt, "turn"), move("scaleY", 0.1, 1, disc, discAt, "turn"), move("rotation", -200, 0, disc, discAt, "turn")), seen("discIn", disc * 0.4, discAt), seen("letterIn", disc * 0.4, discAt, false)];
  const curve = ([a, b, c, d]) => `${top}<pathInterpolator ${ns} ${attrs({ controlX1: a, controlY1: b, controlX2: c, controlY2: d })}/>\n`;
  return { "drawable/star.xml": star, "drawable/opening.xml": `${top}<animated-vector ${ns} xmlns:aapt="http://schemas.android.com/aapt" android:drawable="@drawable/star">${all.join("")}</animated-vector>\n`, "interpolator/fly.xml": curve(FLY), "interpolator/ring.xml": curve(RING), "interpolator/turn.xml": curve(TURN),
    "values/opening.xml": `${top}<resources><integer name="opening">${TIMES.done * 1000}</integer></resources>\n` };
}

/** The corners of a path made of straight lines (M, L, l, h, z), as the letter and the rim are. */
export function corners(d) {
  const out = []; let x = 0, y = 0;
  for (const [, c, rest] of d.matchAll(/([MLlhz])([^MLlhz]*)/g)) { const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number); if (c === "h") for (const v of n) out.push([(x += v), y]); else for (let i = 0; i < n.length; i += 2) { [x, y] = c === "l" ? [x + n[i], y + n[i + 1]] : [n[i], n[i + 1]]; out.push([x, y]); } }
  return out;
}
/** Windows: the numbers of the star and of its movements for apps/windows/Wonders.cs. */
export function windows() {
  const f = (n) => `${+Number(n).toFixed(3)}f`, list = (points) => `new PointF[] { ${points.map(([x, y]) => `new PointF(${f(x)}, ${f(y)})`).join(", ")} }`, colour = (c) => `Color.FromArgb(${[1, 3, 5].map((i) => `0x${c.slice(i, i + 2)}`).join(", ")})`, curve = (c) => `new float[] { ${c.map(f).join(", ")} }`;
  return `// Made by apps/windows/build.mjs from lib/star.ts and apps/opening.mjs.
using System.Drawing;
static class Gem {
  public static readonly PointF[] Rim = ${list(corners(RIM))}, Letter = ${list(corners(LETTER))};
  public static readonly PointF[][] Facets = { ${FACETS.map((x) => list(x.points)).join(",\n    ")} };
  public static readonly Color[] Fill = { ${FACETS.map((x) => colour(x.fill)).join(", ")} };
  public static readonly float[] Way = { ${FACETS.map((x) => f(x.way)).join(", ")} }, Wait = { ${FACETS.map((_, i) => f(turn(i) * TIMES.step)).join(", ")} };
  public static readonly Color RimIn = ${colour(COLOUR.rim)}, Edge = ${colour(COLOUR.edge)}, Disc = ${colour(COLOUR.disc)}, Ring = ${colour(COLOUR.ring)}, White = ${colour(COLOUR.letter)};
  public static readonly float[] FlyCurve = ${curve(FLY)}, RingCurve = ${curve(RING)}, TurnCurve = ${curve(TURN)};
  public const float Fly = ${f(TIMES.fly)}, RingAt = ${f(TIMES.ring[0])}, RingLong = ${f(TIMES.ring[1])}, DiscAt = ${f(TIMES.disc[0])}, DiscLong = ${f(TIMES.disc[1])}, Done = ${f(TIMES.done)}, Radius = ${f(DISC.r)}, Line = ${f(DISC.line)};
}
`;
}
