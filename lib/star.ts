/** The mark of Wonders as plain numbers on a field of 48 by 48: a star of eight tips cut like a gem, with a W. Everything that shows the sign takes it from here:
    components/Star.tsx, the opening (lib/intro.ts), the icons (scripts/logo.ts), both apps (apps/opening.mjs) and the 3D objects (sign in lib/parts.ts). */
const spot = (i: number, r: number): [number, number] => { const a = (i * Math.PI) / 8; return [+(24 + Math.sin(a) * r).toFixed(2), +(24 - Math.cos(a) * r).toFixed(2)]; };
const path = (points: [number, number][]) => `M${points.map((p) => p.join(" ")).join("L")}z`;
/** From dark over a full blue to light: mixing only the ends would give a grey middle. */
const BLUE = [[9, 48, 148], [32, 102, 246], [158, 200, 255]];
const blue = (light: number) => { const [a, b] = light < 0.5 ? [BLUE[0], BLUE[1]] : [BLUE[1], BLUE[2]], part = (light % 0.5) * 2; return `#${a.map((c, i) => Math.round(c + (b[i] - c) * part).toString(16).padStart(2, "0")).join("")}`; };

export const RIM = path(Array.from({ length: 16 }, (_, i) => spot(i, i % 2 ? 17.8 : 23.2)));
/** Both sides of the eight ridges, lit from above on the left. `way`: the direction in which a facet lies, in degrees from the top. */
export const FACETS = Array.from({ length: 16 }, (_, i) => {
  const tip = i - (i % 2), side = i % 2 ? 1 : -1, light = 0.46 + 0.26 * Math.cos(((tip + side / 2 + 2) * Math.PI) / 8) - side * 0.2, points = [[24, 24], spot(tip, 20.4), spot(tip + side, 15.6)] as [number, number][];
  return { points, d: path(points), fill: blue(light), way: (tip + side / 3) * 22.5 };
});
export const DISC = { r: 10.6, line: 1.5 }, LETTER = "M16.9 19.8h2.7l1.4 4.9 1.8-4.2h2.4l1.8 4.2 1.4-4.9h2.7l-2.7 8.8h-2.4L24 24.2l-2 4.4h-2.4z";
export const COLOUR = { rim: "#f4f8ff", edge: "#b4caf3", disc: "#081f55", ring: "#dbe7ff", letter: "#ffffff" };
/** The corners of a path made of straight lines (M, L, l, h, z), as the letter and the rim are. */
export function corners(d: string) {
  const out: [number, number][] = []; let x = 0, y = 0;
  for (const [, c, rest] of d.matchAll(/([MLlhz])([^MLlhz]*)/g)) { const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number); if (c === "h") for (const v of n) out.push([(x += v), y]); else for (let i = 0; i < n.length; i += 2) { [x, y] = c === "l" ? [x + n[i], y + n[i + 1]] : [n[i], n[i + 1]]; out.push([x, y]); } }
  return out;
}
const rim = `<path d="${RIM}" fill="${COLOUR.rim}" stroke="${COLOUR.edge}" stroke-width=".9" stroke-linejoin="round"/>`, facets = FACETS.map((f) => `<path d="${f.d}" fill="${f.fill}"/>`).join("");
const disc = `<circle cx="24" cy="24" r="${DISC.r}" fill="${COLOUR.disc}" stroke="${COLOUR.ring}" stroke-width="${DISC.line}"/><path d="${LETTER}" fill="${COLOUR.letter}"/>`;
/** The parts of the sign from the back to the front, each as a drawing of its own size of 48. */
export const PARTS = { rim, facets, disc };
export const svg = (inside: string, attributes = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"${attributes}>${inside}</svg>`;
