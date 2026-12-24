// What makes the second robot a girl: hair of blue lacquer with two tails, a ribbon, a skirt and a star at the neck.
// The head, the face, the arms and all feelings are the same as in lib/robot.ts.
import * as THREE from "three";
import { all, at, ball, cut, joint, M, mesh, PI, ring, skin, spike, type V } from "./parts";

const { sin, cos, abs, max, sqrt } = Math;
type Shape = readonly [w: number, h: number, d: number, p: number];
const smooth = (x: number) => { const t = max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** How far the shell of the head, or the frame of its screen where that is farther out, lies from the middle of the face. */
function surface(shell: Shape, frame: Shape, forward: number) {
  const inside = ([w, h, d, p]: Shape, x: number, y: number, z: number) => abs(x / w) ** p + abs(y / h) ** p + abs(z / d) ** p < 1;
  const reach = (s: Shape, z0: number, x: number, y: number, z: number) => { let t = 1.3; while (t > 0.3 && !inside(s, x * t, y * t, z * t - z0)) t -= 0.02; let low = t, high = t + 0.02; for (let i = 0; i < 12; i++) { const m = (low + high) / 2; if (inside(s, x * m, y * m, z * m - z0)) low = m; else high = m; } return low; };
  return (a: number, b: number) => { const x = sin(a) * sin(b), y = cos(b), z = cos(a) * sin(b); return (reach(shell, 0, x, y, z) ** 14 + reach(frame, forward, x, y, z) ** 14) ** (1 / 14); };
}
const PART = -0.42; // the parting, a little to the side
/** Hair as a thick shell. In front it is swept aside from the parting and leaves the face free, behind it reaches the neck. */
function cap(far: (a: number, b: number) => number, middle: number) {
  const edge = (a: number) => { const d = a - PART, tips = 0.1 * (1 - abs(sin(d * 3.05 + 0.5))), front = 1.06 + 0.36 * abs(d / 1.5) ** 2.2 + tips, side = 1.86 + tips; return front + (side - front) * smooth((abs(a) - 0.98) / 0.42) + 0.2 * smooth((abs(a) - 1.6) / 0.8); };
  return mesh(skin(288, 60, (u, v) => {
    const a = (u * 2 - 1) * PI, turn = Math.min(1, v / 0.84), b = max(0.0001, turn * edge(a)), lip = v < 0.84 ? 1 : cos(((v - 0.84) / 0.16) * PI * 0.5); // the last rows fold back to the head
    const lock = abs(cos((a - PART) * 5.2 - b * 0.9)) ** 0.7, near = 1 - 0.55 * smooth((turn - 0.55) / 0.45), r = far(a, b) + (0.03 + (0.042 * smooth(b * 1.4) + 0.024 * lock * smooth((b - 0.25) * 2)) * near) * lip - 0.012 * (1 - lip); // thinner towards the tips
    return [sin(a) * sin(b) * r, middle + cos(b) * r, cos(a) * sin(b) * r];
  }), M.blue);
}
/** A tail of hair along a curve: thick in the middle, pointed at the end, with the grooves of its locks. */
function tail(points: V[], thick: number, material: THREE.Material, turns = 0) {
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), side = new THREE.Vector3(), up = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  return mesh(skin(48, 60, (u, v) => {
    const s = Math.min(1, v), p = line.getPointAt(s), t = line.getTangentAt(s); side.crossVectors(t, z).normalize(); up.crossVectors(side, t).normalize();
    const a = u * PI * 2, w = thick * (0.42 + 0.58 * smooth(s * 3.2)) * sqrt(max(0, 1 - s ** 3.2)) * (0.9 + 0.12 * abs(cos(a * 2.5 + s * 3 + turns)) ** 0.6);
    return [p.x + (side.x * cos(a) + up.x * sin(a) * 0.86) * w, p.y + (side.y * cos(a) + up.y * sin(a) * 0.86) * w, p.z + (side.z * cos(a) + up.z * sin(a) * 0.86) * w];
  }), material);
}
/** The hair with its two tails; the tails are parts of their own, so they swing. */
export function hair(shell: Shape, frame: Shape, forward: number, middle: number) {
  const tails = ([-1, 1] as const).map((s) => {
    const o = joint(all(tail([[0, 0, 0], [s * 0.2, 0.1, -0.02], [s * 0.4, -0.08, 0], [s * 0.45, -0.45, 0.05], [s * 0.35, -0.82, 0.12], [s * 0.42, -1.08, 0.18], [s * 0.56, -1.16, 0.2]], 0.185, M.blue), tail([[s * 0.05, 0.02, 0.06], [s * 0.27, 0.1, 0.12], [s * 0.42, -0.14, 0.15], [s * 0.42, -0.5, 0.17], [s * 0.33, -0.8, 0.2], [s * 0.38, -0.98, 0.24]], 0.062, M.sky, 1),
      ring(0.095, 0.045, M.sky, [s * 0.045, 0.025, 0], [0, PI / 2, s * 0.45]), ball(0.05, M.metal, [s * 0.06, 0.05, 0.12])));
    o.position.set(s * 0.6, middle + 0.4, -0.2); return o;
  });
  return { cap: cap(surface(shell, frame, forward), middle), tails };
}
/** A ribbon tied into a bow, with a light in its knot. */
export function ribbon(lamp: THREE.Material) {
  const loop = (k: number) => { const s = new THREE.Shape(); s.moveTo(0, 0.04 * k); s.bezierCurveTo(0.08, 0.1 * k, 0.2, 0.24 * k, 0.32, 0.2 * k); s.bezierCurveTo(0.39, 0.16 * k, 0.39, -0.16 * k, 0.32, -0.2 * k); s.bezierCurveTo(0.2, -0.24 * k, 0.08, -0.1 * k, 0, -0.04 * k); s.closePath(); return s; };
  const half = (s: number) => at(all(cut(loop(1), 0.1, M.sky, undefined, undefined, 0.03), at(cut(loop(0.5), 0.1, M.blue, undefined, undefined, 0.02), [0.05, 0, 0.022], undefined, [0.86, 1, 1])), [s * 0.03, 0, 0], [0, s > 0 ? -0.3 : PI + 0.3, 0.12 * (s > 0 ? 1 : -1)]);
  const end = (s: number) => { const e = new THREE.Shape(); e.moveTo(-0.045, 0); e.lineTo(0.045, 0); e.lineTo(0.085, -0.25); e.lineTo(0, -0.19); e.lineTo(-0.085, -0.25); e.closePath(); return cut(e, 0.035, M.sky, [s * 0.05, -0.02, -0.02], [0.15, 0, s * 0.55], 0.014); };
  return all(half(1), half(-1), end(1), end(-1), ball(0.078, M.metal, [0, 0, 0.02], [1, 1.1, 1]), ball(0.052, lamp, [0, 0, 0.065]));
}
/** A skirt with folds and a bright hem. */
export function skirt() {
  const wave = (a: number) => cos(a * 13), wide = (v: number) => 0.4 + 0.27 * v ** 0.8, top = -0.68, long = 0.34;
  const cloth = mesh(skin(260, 40, (u, v) => { const a = u * PI * 2, s = Math.min(1, v / 0.7), back = max(0, (v - 0.7) / 0.3), r = (wide(s) + 0.026 * s * wave(a)) * (1 - 0.62 * back); return [sin(a) * r, top - long * s + 0.05 * back, cos(a) * r * 0.92]; }), M.blue);
  const hem = mesh(skin(260, 10, (u, v) => { const a = u * PI * 2, b = v * PI * 2, r = wide(1) + 0.026 * wave(a) + 0.03 * cos(b); return [sin(a) * r, top - long + 0.028 * sin(b), cos(a) * r * 0.92]; }), M.sky);
  return all(cloth, hem, at(ring(0.408, 0.026, M.metal), [0, top + 0.005, 0], [PI / 2, 0, 0], [1, 0.92, 1]));
}
/** A ribbon around the neck with a small shining star. */
export const collar = (lamp: THREE.Material) => all(at(ring(0.225, 0.042, M.sky), [0, -0.165, 0.005], [PI / 2 + 0.06, 0, 0], [1, 1, 0.75]), cut(spike(5, 0.082, 0.038), 0.03, lamp, [0, -0.268, 0.335], [-0.5, 0, 0], 0.012));
