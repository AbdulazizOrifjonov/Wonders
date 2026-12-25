// The robot teacher. Its face is drawn with light on a curved glass visor and changes every frame: eyes, brows, mouth and
// cheeks are soft strips whose shape comes from the mood (lib/mood.ts) and from the sounds it is saying (lib/speech.ts).
import * as THREE from "three";
import { collar, hair, ribbon, skirt } from "./girl";
import { hand } from "./hand";
import { pose, type Mood, type Pose } from "./mood";
import { alive, all, at, ball, blob, box, cut, cyl, gloss, joint, M, many, mesh, PI, ring, spike, tube, turned, type V } from "./parts";

const { sin, cos, max, min, abs, sqrt, exp } = Math;
export type Feelings = { mood(name: Mood): void; /** How far the mouth is open and how round it is, 0 to 1; a human face also stretches the lips (`wide`) and lays the lower one to the teeth (`bite`). */ talk(open: number, round: number, wide?: number, bite?: number): void; nod(): void; look(x: number, y: number): void };

const COLS = 20;
type Strip = { x: number; y: number; w: number; h: number; /** middle higher than the ends */ bend?: number; tilt?: number; /** corners: 2 is an ellipse, 4 almost a box */ k?: number; /** the lower edge hangs down by this much */ sag?: number; /** the upper edge arches up by this much */ rise?: number; tint: THREE.Color; power?: number; halo?: number };
/** A screen of `count` glowing strips lying on a curved surface: one mesh for the light, one for the shine around it. */
function light(count: number, surface: (x: number, y: number) => number) {
  const grid = (rows: number) => {
    const g = new THREE.BufferGeometry(), n = count * (COLS + 1) * rows, faces: number[] = [];
    for (let s = 0; s < count; s++) for (let i = 0; i < COLS; i++) for (let r = 0; r < rows - 1; r++) { const a = (s * (COLS + 1) + i) * rows + r, b = a + rows; faces.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(faces); return g;
  };
  const core = joint(new THREE.Mesh(grid(3), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))), halo = joint(new THREE.Mesh(grid(4), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  for (const m of [core, halo]) { m.frustumCulled = false; m.userData.air = true; }
  const put = (g: THREE.BufferGeometry, i: number, x: number, y: number, lift: number, c: THREE.Color, k: number) => { g.attributes.position.setXYZ(i, x, y, surface(x, y) + lift); g.attributes.color.setXYZ(i, c.r * k, c.g * k, c.b * k); };
  return {
    parts: [core, halo],
    set(s: number, { x, y, w, h, bend = 0, tilt = 0, k = 2.6, sag = 0, rise = 0, tint, power = 1, halo: wide = 0.05 }: Strip) {
      for (let i = 0; i <= COLS; i++) {
        const u = -cos((i / COLS) * PI), half = h * max(0, 1 - abs(u) ** k) ** (1 / k), mid = y + bend * (1 - u * u) + tilt * u, round = sqrt(max(0, 1 - u * u)), low = mid - half - sag * round, top = mid + half + rise * round, px = x + u * w, a = (s * (COLS + 1) + i) * 3, b = (s * (COLS + 1) + i) * 4;
        put(core.geometry, a, px, top, 0.012, tint, power); put(core.geometry, a + 1, px, (top + low) / 2, 0.012, tint, power); put(core.geometry, a + 2, px, low, 0.012, tint, power);
        const far = x + u * (w + wide), rim = wide * round, glow = 0.42 * min(1, power);
        put(halo.geometry, b, far, top + rim, 0.007, tint, 0); put(halo.geometry, b + 1, px, top, 0.007, tint, glow); put(halo.geometry, b + 2, px, low, 0.007, tint, glow); put(halo.geometry, b + 3, far, low - rim, 0.007, tint, 0);
      }
    },
    show() { for (const m of [core, halo]) { m.geometry.attributes.position.needsUpdate = true; m.geometry.attributes.color.needsUpdate = true; } },
  };
}

const NECK = -0.06, FACE = 0.49; // the head turns around the neck; the middle of the face is this far above it
const VISOR = [0.6, 0.425, 0.3, 3.4] as const, FORWARD = 0.35;
const visor = (x: number, y: number) => FORWARD + VISOR[2] * max(0, 1 - abs(x / VISOR[0]) ** VISOR[3] - abs((y - FACE) / VISOR[1]) ** VISOR[3]) ** (1 / VISOR[3]);

const SHELL = [0.735, 0.56, 0.57, 3] as const, FRAME = [0.645, 0.467, 0.3, VISOR[3]] as const;
/** The teacher. There are two: a boy with the cap of a graduate and a girl with two tails of hair; they feel and move alike. */
export function robot(girl = false): THREE.Object3D {
  const lamp = M.glow.clone(), air = () => { const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); return m; };
  const eyes = light(girl ? 20 : 14, visor), chest = light(5, (x, y) => 0.478 - (y + 0.56) ** 2 * 0.5 - x * x * 0.35);

  // The head: a white shell, a glass visor in a metal frame, headphones with rings of light, and the cap of a teacher.
  const ear = (s: number) => [cyl(0.235, 0.235, 0.1, M.blue, [s * 0.725, FACE, -0.02], [0, 0, PI / 2]), cyl(0.2, 0.215, 0.09, M.white, [s * 0.8, FACE, -0.02], [0, 0, -s * PI / 2]), ring(0.146, 0.026, lamp, [s * 0.846, FACE, -0.02], [0, PI / 2, 0]), at(cut(spike(8, 0.085, 0.062), 0.02, M.metal, undefined, undefined, 0.012), [s * 0.85, FACE, -0.02], [0, PI / 2, 0]), ring(0.238, 0.022, M.metal, [s * 0.68, FACE, -0.02], [0, PI / 2, 0])];
  const band = tube(many(21, (i): V => { const a = (i / 20) * PI; return [cos(a) * 0.745, FACE + sin(a) ** 0.72 * 0.585, -0.02]; }), 0.05, girl ? M.sky : M.blue); if (girl) at(band, [0, FACE * -0.2, 0.02], undefined, [1.05, 1.2, 1.15]); // over the hair
  const locks = girl ? hair(SHELL, FRAME, FORWARD - 0.03, FACE) : null;
  const mast = joint(all(cyl(0.013, 0.02, 0.3, M.metal, [0, 0.15, 0]), ball(0.034, M.metal, [0, 0, 0]), ball(0.068, lamp, [0, 0.33, 0]))); mast.position.set(-0.74, FACE + 0.2, -0.04); mast.rotation.z = 0.12;
  const tassel = joint(all(tube([[0, 0, 0], [0.012, -0.12, 0.012], [0, -0.25, 0]], 0.013, M.sky), ball(0.034, M.metal, [0, -0.255, 0]), cyl(0.026, 0.05, 0.13, M.sky, [0, -0.33, 0]))); tassel.position.set(0.53, 0.1, 0.53);
  const cap = at(all(box(1.06, 0.05, 1.06, M.navy, [0, 0.12, 0], undefined, 0.022), box(1.075, 0.014, 1.075, M.metal, [0, 0.12, 0], undefined, 0.006), cyl(0.37, 0.43, 0.22, M.navy, [0, 0, 0]), ring(0.415, 0.016, M.sky, [0, -0.07, 0], [PI / 2, 0, 0]), ball(0.05, M.metal, [0, 0.155, 0], [1, 0.6, 1]), tube([[0, 0.16, 0], [0.3, 0.16, 0.3], [0.5, 0.15, 0.5], [0.53, 0.1, 0.53]], 0.013, M.sky), tassel), [0.03, FACE + 0.62, -0.03], [-0.07, PI / 4 + 0.1, 0.07], 0.93);
  const head = joint(all(blob(...SHELL, M.white, [0, FACE, 0]), blob(...FRAME, M.metal, [0, FACE, FORWARD - 0.05], 2), blob(...VISOR, M.screen, [0, FACE, FORWARD], 2), ...ear(-1), ...ear(1), band, ...(locks ? [locks.cap, ...locks.tails, at(ribbon(lamp), [-0.34, FACE + 0.7, 0.16], [-0.12, 0.12, 0.34], 0.95)] : [mast, cap]), ...eyes.parts));
  head.position.y = NECK;

  // The body: an egg with a blue underside, a bow tie and a small screen that dances with the voice; it floats on rings of air.
  const flat: V = [1, 1, 0.88];
  const screen = [blob(0.235, 0.165, 0.05, 3, M.metal, [0, -0.56, 0.425]), blob(0.21, 0.14, 0.05, 3, M.screen, [0, -0.56, 0.436]), ...chest.parts], neck = many(3, (i) => ring(0.19 - i * 0.012, 0.03, i % 2 ? M.metal : M.navy, [0, -0.15 + i * 0.05, 0], [PI / 2, 0, 0])), flame = cyl(0.15, 0.1, 0.05, lamp, [0, -1.155, 0]);
  const body = joint(girl ? all(turned([[0.001, -0.13], [0.28, -0.17], [0.45, -0.35], [0.465, -0.58], [0.4, -0.76], [0.3, -0.95], [0.18, -1.1], [0.001, -1.13]], M.white, undefined, flat), skirt(), collar(lamp), ...neck, ...screen, flame)
    : all(turned([[0.001, -0.13], [0.3, -0.17], [0.49, -0.35], [0.515, -0.64], [0.41, -0.93], [0.2, -1.1], [0.001, -1.13]], M.white, undefined, flat), turned([[0.488, -0.79], [0.42, -0.94], [0.21, -1.115], [0.001, -1.15]], M.blue, undefined, flat), at(ring(0.482, 0.02, M.metal), [0, -0.785, 0], [PI / 2, 0, 0], [1, 0.88, 1]), ...neck, ...screen,
      ...[-1, 1].map((s) => at(blob(0.105, 0.068, 0.045, 2.2, M.blue), [s * 0.095, -0.265, 0.39], [-0.35, 0, s * 0.2])), ball(0.043, M.sky, [0, -0.268, 0.415]), flame));
  const puffs = many(3, () => { const p = joint(ring(0.2, 0.016, air())); p.userData.air = true; p.rotation.x = PI / 2; return p; });

  // The arms: a shoulder and an elbow each, and a hand that turns, opens and closes (lib/hand.ts).
  const arm = (s: number) => {
    const palm = girl ? hand(s, M.white, M.sky, M.blue) : hand(s); palm.root.position.y = -0.308; palm.root.scale.setScalar(1.12);
    const fore = joint(all(turned([[0.001, 0.035], [0.072, 0.01], [0.09, -0.12], [0.116, -0.27], [0.1, -0.31], [0.001, -0.315]], M.white), ring(0.113, 0.019, M.sky, [0, -0.262, 0], [PI / 2, 0, 0]), palm.root));
    fore.position.y = -0.37;
    const up = joint(all(ball(0.128, M.metal), mesh(new THREE.CapsuleGeometry(0.083, 0.2, 10, 24), M.white, [0, -0.19, 0]), ball(0.092, M.navy, [0, -0.37, 0]), fore)); up.position.set(s * (girl ? 0.5 : 0.55), -0.34, 0.02);
    return { up, fore, palm };
  };
  const left = arm(-1), right = arm(1);

  // What appears around the head: dots of a thought, sparks of joy, a drop of worry, waves of sound.
  const dots = many(3, (i) => { const d = joint(ball(0.05 + i * 0.022, lamp)); d.position.set(0.78 + i * 0.15, 0.98 + i * 0.15, 0.1); return d; });
  const sparks = many(5, (i) => joint(at(cut(spike(4, 0.1, 0.034), 0.03, i % 2 ? M.sky : lamp, undefined, undefined, 0.012), [[-0.98, 0.95, 0.1], [1.0, 1.02, 0.1], [-1.1, 0.42, 0.15], [1.14, 0.5, 0.15], [0.62, 1.42, -0.1]][i] as V)));
  const drop = joint(turned([[0.001, 0.12], [0.022, 0.06], [0.055, -0.01], [0.04, -0.06], [0.001, -0.075]], M.sky)); drop.position.set(-0.56, 0.86, 0.42);
  const heart = new THREE.Shape(); heart.moveTo(0, -0.1); heart.bezierCurveTo(-0.16, 0.02, -0.12, 0.13, -0.055, 0.12); heart.bezierCurveTo(-0.02, 0.115, 0, 0.09, 0, 0.065); heart.bezierCurveTo(0, 0.09, 0.02, 0.115, 0.055, 0.12); heart.bezierCurveTo(0.12, 0.13, 0.16, 0.02, 0, -0.1);
  const rosy = gloss("#ff6f9c", { emissive: "#ff3d78", emissiveIntensity: 0.25 }), hearts = many(3, (i) => { const h = joint(cut(heart, 0.03, rosy, undefined, undefined, 0.022)); h.userData.x = [-0.98, 1.02, 0.86][i]; return h; });
  const waves = many(3, () => { const w = joint(ring(0.17, 0.014, air(), undefined, undefined, PI * 0.7)); w.userData.air = true; w.rotation.set(0, 0, -PI * 0.35); return w; });

  const root = all(body, head, left.up, right.up, ...puffs, ...dots, ...sparks, ...hearts, drop, ...waves);
  const now: Pose = pose("hello"), speed = Object.fromEntries(Object.keys(now).map((k) => [k, 0])) as Pose, keys = Object.keys(now) as (keyof Pose)[];
  const FAST = new Set<keyof Pose>(["eyeW", "eyeH", "eyeBend", "wink", "smile", "open", "mouthW"]);
  let goal: Pose = pose("hello"), mood: Mood = "calm", greet = 3, last = -1, shut = 1.5, wait = 16, busy = 0, jaw = 0, lips = 0;
  const say = { open: 0, round: 0 }, eye = { x: 0, y: 0 }, bob = { at: 0, speed: 0 }, swing = { at: 0, speed: 0 }, tint = new THREE.Color(), pale = new THREE.Color("#ffffff"), rose = new THREE.Color("#ff8fb1"), dim = new THREE.Color();

  const feel: Feelings = {
    mood(name) { if (name === mood) return; mood = name; greet = 0; goal = pose(name); shut = min(shut, last + 0.05); }, // a blink hides the change, as people do
    talk(open, round) { say.open = open; say.round = round; },
    nod() { bob.speed += 1.5; },
    look(x, y) { eye.x = x; eye.y = y; },
  };
  root.userData.feel = feel;

  return alive(root, (t) => {
    const step = last < 0 ? 0 : min(0.05, max(0, t - last)); last = t;
    if (greet > 0 && t > greet) { greet = 0; goal = pose(mood); } else if (mood === "calm" && !greet && busy < 0.05 && t > wait) { greet = t + 2.6; wait = t + 16; goal = pose("hello"); } // left alone, it waves now and then
    for (let half = 0; half < 2; half++) {
      for (const k of keys) { const quick = FAST.has(k); speed[k] += ((goal[k] - now[k]) * (quick ? 260 : 85) - speed[k] * (quick ? 26 : 13.5)) * step / 2; now[k] += speed[k] * step / 2; }
      bob.speed += (-bob.at * 130 - bob.speed * 12) * step / 2; bob.at += bob.speed * step / 2;
      swing.speed += ((-speed.headZ * 0.5 - speed.hop * 0.2 - swing.at) * 60 - swing.speed * 3.2) * step / 2; swing.at += swing.speed * step / 2;
    }
    const near = 1 - exp(-step * 22), slowly = 1 - exp(-step * 3.5); jaw += (say.open - jaw) * near; lips += (say.round - lips) * near; busy += ((say.open > 0.02 ? 1 : 0) - busy) * slowly;
    const p = now, talk = busy, hop = max(0, p.hop) * abs(sin(t * 5.2)) * 0.1;

    // Head and body. A talking robot moves with its words; a quiet one breathes and looks around.
    head.rotation.set(p.headX + sin(t * 0.9) * 0.035 + bob.at + talk * sin(t * 6.1) * 0.035 + eye.y * 0.08, p.headY + sin(t * 0.5) * 0.13 * (1 - p.waves * 0.7) + talk * sin(t * 2.3) * 0.09 + eye.x * 0.12, p.headZ + sin(t * 0.7) * 0.045 + talk * sin(t * 3.1) * 0.045);
    head.position.y = NECK + hop + sin(t * 1.9) * 0.012; body.rotation.set(p.lean, p.headY * 0.35 + sin(t * 0.5) * 0.04, p.headZ * 0.25); body.position.y = hop * 0.85;
    mast.rotation.z = 0.12 + swing.at * 1.6 + sin(t * 2.2) * 0.03; tassel.rotation.set(sin(t * 1.7) * 0.06 + bob.at, 0, swing.at * 2.2 + sin(t * 1.3) * 0.07);
    locks?.tails.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.set(bob.at * 0.8 + sin(t * 1.5 + i) * 0.05, 0, s * (0.03 + hop * 1.6 + abs(swing.at) * 0.5) - p.headZ * 0.75 + swing.at * 1.1 + sin(t * 1.9 + i * 1.4) * 0.045); }); // hair hangs down, whatever the head does
    const move = (a: ReturnType<typeof arm>, s: number, [out, fore, bend, turn, twist, curl, point, thumb]: number[], i: number) => {
      const beat = talk * (sin(t * 3.7 + i * 2) * 0.55 + sin(t * 5.9 + i) * 0.3), sweep = p.wave * (s > 0 ? 1 : 0);
      a.up.position.y = -0.34 + hop * 0.9; a.up.rotation.set(-fore - beat * 0.16, 0, s * (out + sin(t * 1.3 + i) * 0.035 + p.hop * sin(t * 10.4) * 0.12)); a.fore.rotation.set(-bend - beat * 0.3, 0, -s * (turn + beat * 0.16) + sweep * sin(t * 8.4) * 0.3);
      a.palm.root.rotation.set(beat * 0.18, s * (twist + beat * 0.3), sweep * sin(t * 8.4 - 0.75) * 0.3); a.palm.hold(curl + sin(t * 1.1 + i * 2) * 0.025 - beat * 0.12 * (1 - point), point, thumb); // the hand follows the arm a little late, as a loose wrist does
    };
    move(left, -1, [p.leftOut, p.leftFore, p.leftBend, p.leftTurn, p.leftTwist, p.leftCurl, 0, 0], 0); move(right, 1, [p.rightOut, p.rightFore, p.rightBend, p.rightTurn, p.rightTwist, p.rightCurl, p.point, p.thumb], 1);

    // The face.
    tint.setRGB(max(0, p.red), max(0, p.green), max(0, p.blue)); lamp.emissive.copy(tint); lamp.emissiveIntensity = 1.35 + p.waves * (0.5 + 0.6 * sin(t * 5)) + jaw * 0.9;
    if (t > shut + 0.22) shut = t + 1.9 + abs(sin(t * 5)) * 2.8; const k = abs(t - shut - 0.09), blink = k < 0.09 ? max(0.07, k / 0.09) : 1;
    const gazeX = p.lookX + eye.x * 0.035, gazeY = p.lookY - eye.y * 0.025;
    for (const [i, s] of [[0, -1], [1, 1]] as const) {
      const wink = s > 0 ? min(1, max(0, p.wink)) : 0, w = p.eyeW + wink * 0.022, h = max(0.011, (p.eyeH * (1 - wink) + 0.03 * wink) * (p.eyeH > 0.06 ? blink : 1)), bend = p.eyeBend * (1 - wink) + 0.05 * wink, x = s * 0.225 + gazeX, y = FACE + 0.035 + gazeY, big = min(1, max(0, (h - 0.045) / 0.06));
      eyes.set(i, { x, y, w, h, bend, tilt: s * p.eyeTilt, k: 2.5, tint, power: 1.15 });
      eyes.set(2 + i, { x: x + w * 0.3, y: y + h * 0.42, w: w * 0.3 * big + 0.0001, h: h * 0.2 * big + 0.0001, k: 2, tint: pale, power: big, halo: 0.0001 });
      eyes.set((girl ? 18 : 12) + i, { x: x - w * 0.36, y: y - h * 0.46, w: w * 0.13 * big + 0.0001, h: h * 0.085 * big + 0.0001, k: 2, tint: pale, power: 0.8 * big, halo: 0.0001 });
      eyes.set(4 + i, { x: s * 0.235 + p.lookX * 0.5, y: FACE + 0.238 + p.browY + s * p.browOdd * 0.5 + jaw * 0.012, w: 0.088, h: 0.0145, bend: p.browBend, tilt: s * p.browTilt, k: 3, tint, power: 0.85, halo: 0.03 });
      if (girl) for (let j = 0; j < 3; j++) { const out = 0.55 + j * 0.24, high = sqrt(max(0, 1 - out * out)); eyes.set(12 + i * 3 + j, { x: x + s * (w * out + 0.03 + j * 0.008), y: y + bend * (1 - out * out) + h * high + 0.02 - j * 0.004, w: 0.03 + j * 0.003, h: 0.0085, tilt: s * (0.034 - j * 0.009), k: 2.4, tint, power: 1, halo: 0.012 }); }
      eyes.set(6 + i, { x: s * 0.4, y: FACE - 0.11, w: 0.022 + 0.04 * max(0, p.cheeks), h: 0.012 + 0.018 * max(0, p.cheeks), k: 2, tint: rose, power: 0.92, halo: 0.045 });
    }
    const open = min(1, max(0, p.open * (1 - talk * 0.75) + jaw)), wide = p.mouthW * (1 - lips * 0.4) * (1 + jaw * 0.12), y = FACE - 0.185 + open * 0.03, bend = -p.smile * 0.075 * (1 - open * 0.45) * (1 - lips * 0.6), sag = open * 0.115, rise = open * lips * 0.045;
    eyes.set(8, { x: p.mouthX, y: y - bend * 0.5, w: wide, h: 0.0165 + open * 0.016, bend, sag, rise, k: 2.4, tint, power: 1.1 });
    const inside = max(0, open - 0.12), low = y - bend * 0.5 + bend - 0.016 - sag;
    eyes.set(9, { x: p.mouthX, y: low + sag * 0.56 + 0.012, w: wide * 0.74 * min(1, inside * 6) + 0.0001, h: 0.004 + 0.0001, sag: max(0, sag - 0.03) * 0.72 * min(1, inside * 6), rise: rise * 0.8, bend: bend * 0.4, k: 2.4, tint: dim.setRGB(0.012, 0.045, 0.2), power: 1, halo: 0.0001 });
    eyes.set(10, { x: p.mouthX, y: low + 0.026 + sag * 0.08, w: wide * 0.42 * min(1, inside * 5) + 0.0001, h: 0.019 * min(1, inside * 3) + 0.0001, k: 2, tint: rose, power: 0.95, halo: 0.0001 });
    eyes.set(11, { x: 0, y: FACE, w: 0.0001, h: 0.0001, tint, power: 0, halo: 0.0001 }); eyes.show();
    for (let i = 0; i < 5; i++) chest.set(i, { x: (i - 2) * 0.066, y: -0.56, w: 0.019, h: 0.018 + 0.012 * (1 + sin(t * 2.1 + i * 1.1)) + jaw * (0.045 + 0.04 * abs(sin(t * 13 + i * 2.3))) + p.waves * 0.03 * abs(sin(t * 6 + i)), k: 3, tint, power: 1, halo: 0.03 }); chest.show();

    // Around it.
    const pop = (o: THREE.Object3D, size: number) => { o.visible = size > 0.02; if (o.visible) o.scale.setScalar(size); };
    puffs.forEach((o, i) => { const q = (t * 0.6 + i / 3) % 1; o.position.y = -1.2 - q * 0.26; o.scale.setScalar(0.65 + q * 0.75); const m = o.material as THREE.MeshBasicMaterial; m.color.copy(tint); m.opacity = (1 - q) * min(1, q * 6) * 0.6; });
    dots.forEach((o, i) => { pop(o, p.dots * (0.8 + 0.28 * sin(t * 4.2 - i * 0.9))); o.position.y = 0.98 + i * 0.15 + sin(t * 4.2 - i * 0.9) * 0.035; });
    sparks.forEach((o, i) => { const q = (t * 0.75 + i * 0.37) % 1; pop(o, p.sparks * sin(q * PI) * 1.15); o.rotation.z = q * 1.6; });
    hearts.forEach((o, i) => { const q = (t * 0.42 + i * 0.36) % 1; pop(o, p.hearts * min(1, sin(q * PI) * 1.6) * (1 - i * 0.12)); o.position.set(o.userData.x + sin(t * 1.6 + i * 2) * 0.05, 0.42 + q * 0.95, 0.15); o.rotation.set(0, sin(t * 1.3 + i) * 0.5, sin(t * 1.6 + i * 2) * 0.2); });
    const fall = (t * 0.55) % 1; pop(drop, max(0, p.drop) * sin(min(1, fall * 1.25) * PI) ** 0.5); drop.position.y = 0.9 - fall * 0.24;
    waves.forEach((o, i) => { const q = (t * 0.8 + i / 3) % 1, m = o.material as THREE.MeshBasicMaterial; o.position.set(0.93 + q * 0.12, NECK + FACE + 0.02, 0); o.scale.setScalar(0.7 + q * 1.5); m.color.copy(tint); m.opacity = max(0, p.waves) * (1 - q) * min(1, q * 5) * 0.85; o.visible = m.opacity > 0.01; });
  });
}
