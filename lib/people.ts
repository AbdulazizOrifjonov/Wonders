// The learner's 3D figure. Faces need rounder, softer shapes than the other objects.
import * as THREE from "three";
import { alive, all, at, ball, cut, cyl, joint, M, many, mesh, PI, ring, skin, spike, tube, turned, type V } from "./parts";

const { sin, cos, max, abs, sqrt } = Math;

// The head: an egg with a narrower chin and full cheeks.
const WIDE = 0.5, HIGH = 0.56, DEEP = 0.5;
const jaw = (y: number) => { const low = max(0, -y / HIGH); return 1 - 0.24 * low ** 2.2 + 0.05 * Math.exp(-(((y + 0.13) / 0.16) ** 2)); };
const headGeometry = () => skin(72, 56, (u, v) => { const a = u * PI * 2, b = v * PI, y = cos(b) * HIGH, k = jaw(y); return [sin(a) * sin(b) * WIDE * k, y, cos(a) * sin(b) * DEEP * (k * 0.6 + 0.4)]; });
/** How far forward the face is at a point, so that eyes, brows and mouth lie on it. */
const front = (x: number, y: number) => { const k = jaw(y), r = sqrt(max(0, 1 - (y / HIGH) ** 2)); return sqrt(max(0, 1 - (x / (WIDE * k * max(r, 0.01))) ** 2)) * r * DEEP * (k * 0.6 + 0.4); };
const on = (x: number, y: number, out = 0): V => [x, y, front(x, y) + out];

/** Hair as a thick shell over the skull. `edge` says how far down it reaches in each direction (0 is the face, PI the back of the head). */
function shell(material: THREE.Material, edge: (a: number) => number, thick: (a: number, b: number) => number) {
  return mesh(skin(96, 40, (u, v) => {
    const a = u * PI * 2, end = edge(a), turn = v < 0.8 ? v / 0.8 : 1, b = turn * end, lip = v < 0.8 ? 1 : 1 - (v - 0.8) / 0.2; // the last rows fold back to the skin
    const t = thick(a, b) * lip * (1 - 0.35 * turn ** 6), r = sin(b), y = cos(b) * (HIGH + t), k = jaw(y);
    return [sin(a) * r * (WIDE * k + t), y, cos(a) * r * (DEEP * (k * 0.6 + 0.4) + t)];
  }), material);
}
/** A place on the head: direction, way down from the crown, and height above the skin. */
const scalp = (a: number, b: number, out: number): V => { const y = cos(b) * (HIGH + out), k = jaw(y); return [sin(a) * sin(b) * (WIDE * k + out), y, cos(a) * sin(b) * (DEEP * (k * 0.6 + 0.4) + out)]; };
/** A lock of hair: thick in the middle, pointed at the end. */
const lock = (material: THREE.Material, points: V[], thick: number, flat = 0.62) => {
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), up = new THREE.Vector3(), side = new THREE.Vector3(), n = new THREE.Vector3();
  return mesh(skin(20, 26, (u, v) => { const p = line.getPointAt(v), t = line.getTangentAt(v); n.copy(p).normalize(); side.crossVectors(t, n).normalize(); up.crossVectors(side, t).normalize(); const w = thick * sin(PI * (0.1 + 0.9 * v ** 0.8)) ** 0.75, a = u * PI * 2; return [p.x + side.x * cos(a) * w + up.x * sin(a) * w * flat, p.y + side.y * cos(a) * w + up.y * sin(a) * w * flat, p.z + side.z * cos(a) * w + up.z * sin(a) * w * flat]; }), material);
};

type Look = { hair: "short" | "side" | "long" | "bun" | "scarf"; cloth: THREE.Material; trim?: THREE.Material; dye?: THREE.Material; hat?: boolean; glasses?: boolean };
export function human({ hair, cloth, trim = M.clothWhite, dye = M.hair, hat, glasses }: Look): THREE.Object3D {
  const eyeAt = 0.185, eyeY = -0.02;
  const eyes = joint(all(...[-1, 1].flatMap((s) => [ball(0.066, M.screen, [s * eyeAt, 0, front(eyeAt, eyeY) - 0.012], [0.92, 1.28, 0.5]), ball(0.021, M.glow, [s * eyeAt - 0.02, 0.03, front(eyeAt, eyeY) + 0.022], [1, 1, 0.5]), ball(0.011, M.white, [s * eyeAt + 0.02, -0.032, front(eyeAt, eyeY) + 0.022], [1, 1, 0.5])])));
  eyes.position.y = eyeY;
  const face = [mesh(headGeometry(), M.skin), eyes, ball(0.062, M.skin, on(0, -0.115, 0.012), [1, 0.85, 0.9]),
    ...[-1, 1].map((s) => tube([on(s * 0.105, 0.15, 0.004), on(s * 0.19, 0.182, 0.008), on(s * 0.275, 0.142, 0.002)], 0.0195, hair === "scarf" ? M.brown : dye)),
    tube([on(-0.12, -0.215, 0.002), on(-0.065, -0.262, 0.004), on(0, -0.278, 0.005), on(0.065, -0.262, 0.004), on(0.12, -0.215, 0.002)], 0.0165, M.lip), ball(0.021, M.lip, on(-0.122, -0.212, 0)), ball(0.021, M.lip, on(0.122, -0.212, 0))];
  const ears = hair === "scarf" ? [] : [-1, 1].flatMap((s) => [ball(0.105, M.skin, [s * 0.5, -0.05, -0.02], [0.5, 1, 0.75]), ring(0.06, 0.016, M.skin, [s * 0.545, -0.045, 0.01], [0, PI / 2, 0])]);

  const forehead = (low: number, side: number) => (a: number) => { const f = (1 + cos(a)) / 2; return low + (side - low) * (1 - f ** 1.6); }; // the hairline: high above the face, low at the back
  const top: THREE.Object3D[] = [];
  if (hair === "short") top.push(shell(dye, (a) => forehead(0.98, 2.02)(a) - 0.32 * Math.exp(-(((abs(((a + PI) % (PI * 2)) - PI) - 1.45) / 0.28) ** 2)), (a, b) => 0.055 + 0.03 * sin(b)), ...(hat ? [] : many(20, (i) => { const back = i > 10, a = back ? PI + (i - 15) * 0.3 : (i - 5) * 0.27; return lock(dye, [scalp(a - 0.5, 0.06, 0.05), scalp(a - 0.2, 0.42, 0.085), scalp(a, 0.76, back ? 0.07 : 0.105), scalp(a + 0.16, back ? 1.2 : 1.04 - 0.12 * abs(a - 0.3), 0.045)], back ? 0.12 : 0.115, 0.72); })));
  if (hair === "side") top.push(shell(dye, (a) => forehead(0.92, 1.95)(a) - 0.25 * Math.exp(-(((abs(((a + PI) % (PI * 2)) - PI) - 1.45) / 0.28) ** 2)), (a, b) => 0.06 + 0.03 * sin(b)), ...many(8, (i) => { const z = 0.38 - i * 0.075; return lock(dye, [[-0.26, 0.5, z], [-0.02, 0.655, z + 0.05], [0.27, 0.55, z + 0.05], [0.45, 0.27, z - 0.06]], 0.098); }), ...many(3, (i) => lock(dye, [[-0.27, 0.49, 0.3 - i * 0.14], [-0.41, 0.42, 0.28 - i * 0.14], [-0.49, 0.2, 0.2 - i * 0.14]], 0.08)));
  if (hair === "long" || hair === "bun") {
    top.push(shell(dye, forehead(0.86, hair === "bun" ? 2.0 : 1.75), (a, b) => 0.062 + 0.02 * sin(b)), ...[-1, 1].flatMap((s) => many(5, (i) => lock(dye, [[s * 0.03, 0.615 - i * 0.012, 0.16 - i * 0.05], [s * (0.2 + i * 0.03), 0.56, 0.36 - i * 0.09], [s * (0.4 + i * 0.02), 0.36, 0.35 - i * 0.1], [s * 0.5, 0.1, 0.24 - i * 0.09]], 0.085))));
    if (hair === "long") top.push(mesh(skin(64, 36, (u, v) => { const a = PI * 0.34 + u * PI * 1.32, y = 0.3 - v * 1.02, edge = Math.min(1, u * 9, (1 - u) * 9), out = (0.46 + 0.13 * sin(PI / 2 * Math.min(1, v * 3.2)) + 0.05 * sin(v * PI * 0.9) - 0.2 * max(0, v - 0.72)) * (0.86 + 0.14 * edge) + 0.012 * cos(a * 14) * v; return [sin(a) * out * (1.02), y, cos(a) * out * 0.92 - 0.02]; }, false), Object.assign(dye.clone(), { side: THREE.DoubleSide })), ...[-1, 1].flatMap((s) => many(4, (i) => lock(dye, [[s * 0.46, 0.3, 0.2 - i * 0.12], [s * 0.57, -0.08, 0.2 - i * 0.13], [s * 0.565, -0.42, 0.21 - i * 0.14], [s * 0.5, -0.72, 0.27 - i * 0.14]], 0.125, 0.75))));
    else top.push(ball(0.25, dye, [0, 0.77, -0.12], [1, 0.9, 1]), ...many(4, (i) => at(ring(0.17 - i * 0.012, 0.06, dye), [0, 0.77, -0.12], [i * 0.8, i * 0.7, 0])), ring(0.15, 0.045, M.sky, [0, 0.61, -0.09], [PI / 2 - 0.15, 0, 0]));
  }
  if (hat) { // do'ppi: the four-sided Uzbek cap with white pepper patterns
    const wall = (y: number, s: number) => (u: number): V => { const a = u * PI * 2, q = (abs(cos(a)) ** 3 + abs(sin(a)) ** 3) ** (-1 / 3); return [sin(a) * q * s, y, cos(a) * q * s]; }, low = wall(0, 0.45), up = wall(0.32, 0.375);
    const side = mesh(skin(96, 20, (u, v) => { if (v < 0.75) { const k = v / 0.75, a = low(u), b = up(u); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } const k = (v - 0.75) / 0.25, b = up(u); return [b[0] * cos(k * PI / 2), b[1] + 0.055 * sin(k * PI / 2), b[2] * cos(k * PI / 2)]; }), Object.assign(M.clothNavy.clone(), { side: THREE.DoubleSide }));
    const pepper = new THREE.Shape(); pepper.moveTo(0, -0.1); pepper.bezierCurveTo(0.1, -0.1, 0.1, 0.02, 0.02, 0.08); pepper.bezierCurveTo(0, 0.11, 0.03, 0.13, 0.05, 0.12); pepper.bezierCurveTo(-0.02, 0.17, -0.06, 0.1, -0.05, 0.05); pepper.bezierCurveTo(-0.1, -0.02, -0.08, -0.1, 0, -0.1);
    top.push(at(all(side, ...many(4, (i) => at(all(at(cut(pepper, 0.012, M.white, undefined, undefined, 0.006), [0, 0.185, 0.418], [-0.23, 0, 0], 1.02), ...many(5, (k) => ring(0.052, 0.009, M.white, [-0.26 + k * 0.13, 0.03, 0.451 - 1.9 * abs(-0.26 + k * 0.13) ** 3], [-0.23, 0, 0], PI))), undefined, [0, (i * PI) / 2, 0]))), [0, 0.375, -0.045], [-0.12, PI / 4, 0], 1.08));
  }
  if (hair === "scarf") {
    const cloth2 = Object.assign(M.clothSky.clone(), { side: THREE.DoubleSide }), hole = (a: number) => 0.86 + 0.1 * sin(a) - 0.04 * cos(2 * a), at2 = (a: number, b: number, grow = 0): V => { const y = sin(a) * sin(b) * (0.68 + grow) + 0.02, low = max(0, -y); return [cos(a) * sin(b) * (0.6 + grow) * (1 - 0.1 * low), y, cos(b) * (0.6 + grow) - 0.06]; };
    top.push(mesh(skin(90, 44, (u, v) => { const a = u * PI * 2, from = hole(a); return at2(a, from + (PI - from) * v, 0.012 * sin(a * 3 + v * 5) * sin(v * PI)); }), cloth2), tube(many(41, (i) => at2((i / 40) * PI * 2, hole((i / 40) * PI * 2))), 0.034, cloth2), tube(many(41, (i) => at2((i / 40) * PI * 2, hole((i / 40) * PI * 2) - 0.09, -0.035)), 0.03, M.clothWhite));
  }
  if (glasses) top.push(...[-1, 1].flatMap((s) => [ring(0.135, 0.017, M.metal, on(s * 0.19, -0.02, 0.075), [0, s * 0.2, 0]), tube([[s * 0.325, 0.0, front(0.19, -0.02) + 0.045], [s * 0.47, 0.01, 0.28], [s * 0.525, 0.0, -0.02]], 0.0135, M.metal)]), tube([[-0.056, 0.0, front(0, 0) + 0.056], [0, 0.022, front(0, 0) + 0.066], [0.056, 0.0, front(0, 0) + 0.056]], 0.0145, M.metal));

  const head = joint(all(...face, ...ears, ...top)); head.position.y = 0.42;
  const chest = turned([[0.17, -0.12], [0.3, -0.17], [0.52, -0.26], [0.7, -0.42], [0.76, -0.64], [0.74, -0.9], [0.72, -1.02]], cloth, undefined, [1, 1, 0.68]);
  const body = joint(all(cyl(0.17, 0.2, 0.4, M.skin, [0, -0.1, 0]), chest, cyl(0.73, 0.7, 0.07, cloth, [0, -1.03, 0], undefined, 64), ...[-1, 1].map((s) => at(mesh(new THREE.CapsuleGeometry(0.195, 0.44, 14, 32), cloth), [s * 0.665, -0.665, 0.02], [0.05, 0, s * 0.17]))));
  body.children[2].scale.z = 0.68;
  if (hair === "scarf") body.add(mesh(skin(80, 26, (u, v) => { const a = u * PI * 2, out = 0.34 + 0.45 * v ** 0.75 + 0.018 * cos(a * 9 + v * 3) * v; return [sin(a) * out, -0.02 - 0.5 * v ** 1.25 - 0.16 * max(0, cos(a)) * v, cos(a) * out * 0.76 + 0.02]; }), Object.assign(M.clothSky.clone(), { side: THREE.DoubleSide })), cut(spike(8, 0.06, 0.044), 0.02, M.metal, [0.2, -0.3, 0.485], [-0.55, 0.3, 0], 0.012));
  else body.add(at(mesh(new THREE.TorusGeometry(0.29, 0.105, 24, 64), cloth), [0, -0.17, -0.035], [PI / 2 + 0.2, 0, 0], [1.08, 0.9, 1]), mesh(new THREE.SphereGeometry(0.34, 40, 28), cloth, [0, -0.24, -0.3], undefined, [1.05, 0.72, 0.5]),
    ...[-1, 1].flatMap((s) => [tube([[s * 0.12, -0.215, 0.285], [s * 0.145, -0.32, 0.435], [s * 0.14, -0.56, 0.52]], 0.0185, trim), cyl(0.024, 0.024, 0.08, M.metal, [s * 0.14, -0.6, 0.528], [-0.12, 0, 0])]), cut(spike(8, 0.095, 0.07), 0.025, trim, [0.3, -0.6, 0.482], [-0.1, 0.42, 0], 0.012));

  let shut = 2;
  return alive(all(body, head), (t) => { // breathing, a slow look around, and a blink every few seconds
    body.scale.set(1 + sin(t * 1.7) * 0.008, 1 + sin(t * 1.7) * 0.012, 1 + sin(t * 1.7) * 0.014); head.position.y = 0.42 + sin(t * 1.7) * 0.009;
    head.rotation.set(sin(t * 0.8) * 0.045, sin(t * 0.43) * 0.2 + sin(t * 1.1) * 0.04, sin(t * 0.57 + 1) * 0.055);
    if (t > shut + 0.2) shut = t + 2.2 + abs(sin(t * 7)) * 3; const k = abs(t - shut); eyes.scale.y = k < 0.1 ? max(0.08, k * 10) : 1;
  });
}
