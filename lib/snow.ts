// The snowfall behind the pages. Every crystal is grown by rule (six equal arms, branches at 60 degrees), lit from the upper
// left and drawn once; after that only ready pictures are moved, so a frame costs a millisecond or two. It runs in a worker.
type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Line = [x1: number, y1: number, x2: number, y2: number, width: number];
type Picture = { image: Canvas; half: number };
type Flake = { picture: Picture; near: number; x: number; y: number; fall: number; sway: number; beat: number; phase: number; turn: number; spin: number; tumble: number; alpha: number; pushX: number; pushY: number; flat: boolean };

const { PI, sin, cos, max, min, random } = Math;
const between = (a: number, b: number) => a + random() * (b - a);
/** The same crystals every time: a small random generator with a fixed start. */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const sheet = (size: number): Canvas => { if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(size, size); const c = document.createElement("canvas"); c.width = c.height = size; return c; };
const pen = (c: Canvas) => c.getContext("2d") as Pen;

/** Half of one arm, from the middle (0, 0) to the tip (0, 1); the other half is its mirror picture. */
export function arm(kind: number, seed: number): Line[] {
  const r = dice(seed * 7919 + 13), lines: Line[] = [], side = sin(PI / 3), up = cos(PI / 3);
  const branch = (y: number, long: number, width: number, twigs = 0) => {
    lines.push([0, y, side * long, y + up * long, width]);
    for (let i = 1; i <= twigs; i++) { const at = (i / (twigs + 1)) * long, twig = (long - at) * 0.42; lines.push([side * at, y + up * at, side * at, y + up * at + twig, width * 0.7], [side * at, y + up * at, side * (at + twig), y + up * at - up * twig, width * 0.7]); }
  };
  if (kind === 0) { lines.push([0, 0, 0, 1, 0.06]); for (let y = 0.2; y < 0.93; y += 0.09 + r() * 0.025) branch(y, (0.12 + 0.36 * sin(PI * min(1, y * 1.05))) * (0.85 + r() * 0.3) * min(1, (1 - y) * 3.2), 0.042, y > 0.3 && y < 0.72 ? 1 : 0); } // a fern
  else if (kind === 1) { lines.push([0, 0, 0, 0.94, 0.085]); branch(0.38, 0.2, 0.07); branch(0.6, 0.3, 0.07, 1); branch(0.8, 0.13, 0.06); lines.push([0, 0.94, 0.07, 1, 0.07]); } // a star
  else if (kind === 2) { lines.push([0, 0, 0, 0.98, 0.1], [0, 0.52, 0.2, 0.66, 0.09], [0.2, 0.66, 0.2, 0.84, 0.09], [0.2, 0.84, 0, 0.98, 0.09], [0, 0.3, 0.15, 0.4, 0.06]); } // plates on the arms
  else if (kind === 3) { lines.push([0, 0, 0, 1, 0.05]); for (const [y, l] of [[0.3, 0.16], [0.47, 0.27], [0.64, 0.22], [0.8, 0.12]]) branch(y, l * (0.9 + r() * 0.25), 0.05, l > 0.2 ? 2 : 0); } // lace
  else { lines.push([0, 0, 0, 0.86, 0.075], [0, 0.86, 0.5, 0.575, 0.085], [0, 0.56, 0.325, 0.375, 0.05], [0, 0.72, 0.12, 0.65, 0.05]); } // a six-sided plate
  return lines;
}

/** Ice in relief: a blue shade under each ridge, a body that is brighter where it faces the light, a thin white crest. */
function crystal(kind: number, seed: number, radius: number, dark: boolean, shade = 0.5): Canvas {
  const size = Math.ceil(radius * 2.5), c = sheet(size), g = pen(c), lines = arm(kind, seed), light = -PI * 0.75;
  g.translate(size / 2, size / 2); g.lineCap = "round"; g.lineJoin = "round";
  const pass = (shift: number, width: (w: number) => number, colour: (facing: number) => string) => {
    for (let i = 0; i < 6; i++) for (const mirror of [1, -1]) {
      const turn = (i * PI) / 3, cs = cos(turn), sn = sin(turn), to = (x: number, y: number): [number, number] => { const px = x * mirror * radius, py = -y * radius; return [px * cs - py * sn + shift, px * sn + py * cs + shift]; };
      for (const [x1, y1, x2, y2, w] of lines) {
        const a = to(x1, y1), b = to(x2, y2), across = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI / 2;
        g.strokeStyle = colour(Math.abs(cos(across - light))); g.lineWidth = max(0.7, width(w) * radius); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
      }
    }
  };
  if (kind === 4 || kind === 2) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(sin((i * PI) / 3) * radius * (kind === 4 ? 0.86 : 0.34), -cos((i * PI) / 3) * radius * (kind === 4 ? 0.86 : 0.34)); g.closePath(); const f = g.createLinearGradient(-radius, -radius, radius, radius); f.addColorStop(0, "rgba(255,255,255,.85)"); f.addColorStop(1, dark ? "rgba(120,165,255,.35)" : "rgba(130,172,250,.55)"); g.fillStyle = f; g.fill(); }
  pass(radius * 0.045, (w) => w * 1.5, () => (dark ? "rgba(10,30,90,.5)" : `rgba(38,92,208,${shade})`));
  pass(0, (w) => w * 1.15, (f) => { const k = Math.round(f * 100); return dark ? `rgb(${160 + k * 0.9} ${194 + k * 0.6} 255)` : `rgb(${128 + k * 1.2} ${172 + k * 0.8} 255)`; });
  pass(-radius * 0.012, (w) => w * 0.45, () => "rgba(255,255,255,.95)");
  return c;
}

/** Out of focus: made small and large again a few times, which every browser can do. */
function blurred(from: Canvas, amount: number): Canvas {
  if (amount < 0.3) return from;
  const size = from.width + Math.ceil(amount * 5), out = sheet(size), g = pen(out), low = max(4, Math.round(size / (1 + amount * 0.9))), small = sheet(low), s = pen(small);
  g.imageSmoothingQuality = s.imageSmoothingQuality = "high"; g.drawImage(from, (size - from.width) / 2, (size - from.width) / 2);
  for (let i = 0; i < 3; i++) { const slip = (i - 1) * 0.35; s.clearRect(0, 0, low, low); s.drawImage(out, slip, slip, low, low); g.clearRect(0, 0, size, size); g.drawImage(small, 0, 0, size, size); }
  return out;
}

/** A soft round flake, for the ones that are far away. */
function dot(radius: number, dark: boolean): Canvas {
  const size = Math.ceil(radius * 3), c = sheet(size), g = pen(c), f = g.createRadialGradient(size / 2 - radius * 0.25, size / 2 - radius * 0.25, 0, size / 2, size / 2, radius * 1.35);
  f.addColorStop(0, "#fff"); f.addColorStop(0.45, "rgba(255,255,255,.95)"); f.addColorStop(0.74, dark ? "rgba(190,214,255,.6)" : "rgba(128,170,247,.6)"); f.addColorStop(1, "rgba(130,170,245,0)");
  g.fillStyle = f; g.fillRect(0, 0, size, size); return c;
}
/** Real flakes often fall in clumps: a few crystals frozen together. */
function clump(seed: number, radius: number, dark: boolean): Canvas {
  const r = dice(seed * 104729 + 7), size = Math.ceil(radius * 2.7), c = sheet(size), g = pen(c), n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + r(), far = i ? radius * (0.25 + r() * 0.3) : 0, piece = crystal(i % 4, seed + i, radius * (0.45 + r() * 0.25), dark, 0.25); g.setTransform(cos(a), sin(a), -sin(a) * 0.8, cos(a) * 0.8, size / 2 + cos(a * 2) * far, size / 2 + sin(a * 2) * far); g.drawImage(piece, -piece.width / 2, -piece.width / 2); }
  return c;
}

export function snowfall(canvas: Canvas, start: { width: number; height: number; ratio: number; dark: boolean; light?: boolean }) {
  const g = pen(canvas), frame = (globalThis.requestAnimationFrame ?? ((f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 16))).bind(globalThis);
  let { width, height, ratio, dark } = start, far: Picture[] = [], middle: Picture[] = [], near: Picture[] = [], flakes: Flake[] = [], room = 1, clock = between(0, 60), last = 0, slow = start.light ? 0.033 : 0.016, on = true, dead = false;
  const hand = { x: -999, y: -999, vx: 0, vy: 0 };

  const draw = () => { // the pictures, at the size they are shown, so nothing is scaled while it falls
    const made = (image: Canvas): Picture => ({ image, half: image.width / 2 });
    far = [1.5, 2.1, 2.8, 3.7].map((r) => made(blurred(dot(r * ratio, dark), 0.5)));
    middle = [0, 1, 2, 3, 4, 0, 1, 3].flatMap((kind, i) => [9, 14].map((r) => made(blurred(crystal(kind, i + 1, (r + (i % 3) * 1.6) * ratio, dark), r < 10 ? 0.6 : 0))));
    near = [...[0, 1, 3, 2].map((kind, i) => made(blurred(crystal(kind, i + 20, (23 + i * 4) * ratio, dark, 0.2), (1.6 + i * 0.9) * ratio))), ...[1, 2, 3].map((s) => made(blurred(clump(s, (12 + s * 4) * ratio, dark), (0.6 + s * 0.7) * ratio))), made(blurred(dot(9 * ratio, dark), 3 * ratio))];
  };
  const born = (y?: number): Flake => {
    const pick = random(), layer = pick < 0.5 ? far : pick < 0.9 ? middle : near, z = layer === far ? between(0.05, 0.3) : layer === middle ? between(0.32, 0.62) : between(0.75, 1), picture = layer[Math.floor(random() * layer.length)];
    return { picture, near: z, x: random() * width, y: y ?? random() * height, fall: (15 + 62 * z) * between(0.85, 1.2), sway: between(5, 12) + 20 * z, beat: between(0.45, 1.25), phase: random() * 6.3, turn: random() * 6.3, spin: between(-0.5, 0.5), tumble: between(0.35, 0.9), alpha: layer === near ? between(0.7, 0.95) : layer === far ? between(0.7, 1) : between(0.88, 1), pushX: 0, pushY: 0, flat: layer === far };
  };
  const fill = () => { const goal = Math.round(max(34, min(190, (width * height) / 7600)) * room * (start.light ? 0.7 : 1)); while (flakes.length < goal) flakes.push(born()); flakes.length = goal; flakes.sort((a, b) => a.near - b.near); };
  const size = () => { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); };

  const step = (now: number) => {
    if (dead || !on) return;
    frame(step);
    if (start.light && now - last < 30) return; // a phone draws every other picture: its strength belongs to the page
    const gap = (now - last) / 1000, dt = min(0.05, gap); last = now; clock += dt;
    if (gap < 0.12) slow = slow * 0.97 + gap * 0.03;
    if (slow > (start.light ? 0.045 : 0.023) && room > 0.4) { room *= 0.75; slow = start.light ? 0.033 : 0.016; fill(); } // a slow computer gets fewer flakes, not a slower page
    const wind = 13 * sin(clock * 0.11) + 9 * sin(clock * 0.27 + 2) + 46 * max(0, sin(clock * 0.17 + 1)) ** 10; // a breeze, and now and then a gust
    hand.vx *= 0.9; hand.vy *= 0.9;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    for (const f of flakes) {
      f.phase += f.beat * dt; f.turn += (f.spin + sin(f.phase) * 0.25) * dt;
      const dx = f.x - hand.x, dy = f.y - hand.y, away = dx * dx + dy * dy; // a passing hand stirs the air
      if (away < 22_000) { const k = (1 - away / 22_000) * f.near * 7 * dt; f.pushX += hand.vx * k; f.pushY += hand.vy * k; }
      const calm = 1 - 1.7 * dt; f.pushX *= calm; f.pushY *= calm;
      const eddy = sin(f.x * 0.006 + clock * 0.35) * cos(f.y * 0.005 - clock * 0.22) * 14; // slow whirls in the air
      f.x += (wind * (0.35 + f.near) + (cos(f.phase) * f.sway + eddy) * 0.8 + f.pushX) * dt;
      f.y += (f.fall * (0.84 + 0.16 * cos(f.phase * 2)) + f.pushY) * dt; // it glides at the ends of each swing and drops in the middle
      const h = f.picture.half / ratio + 4;
      if (f.y > height + h) { f.y -= height + 2 * h; f.x = random() * width; } else if (f.y < -h) f.y += height + 2 * h;
      if (f.x > width + h) f.x -= width + 2 * h; else if (f.x < -h) f.x += width + 2 * h;
      const px = f.x * ratio, py = f.y * ratio;
      if (f.flat) { g.globalAlpha = f.alpha; g.setTransform(1, 0, 0, 1, px, py); }
      else { const face = cos(f.phase * f.tumble), thin = 0.34 + 0.66 * Math.abs(face), c = cos(f.turn), s = sin(f.turn); g.globalAlpha = f.alpha * (0.72 + 0.28 * Math.abs(face)); g.setTransform(c * thin, s * thin, -s, c, px, py); } // tumbling: seen from the side it is narrow
      g.drawImage(f.picture.image, -f.picture.half, -f.picture.half);
    }
  };
  const go = () => { last = performance.now(); frame(step); };
  size(); draw(); fill(); go();

  return {
    size(w: number, h: number) { const kx = w / width, ky = h / height; width = w; height = h; for (const f of flakes) { f.x *= kx; f.y *= ky; } size(); fill(); },
    theme(next: boolean) { if (next === dark) return; dark = next; const old = [far, middle, near]; draw(); const all = [far, middle, near]; for (const f of flakes) { const l = old.findIndex((o) => o.includes(f.picture)); f.picture = all[l][old[l].indexOf(f.picture)]; } },
    hand(x: number, y: number) { if (hand.x > -900) { hand.vx = max(-60, min(60, hand.vx + x - hand.x)); hand.vy = max(-60, min(60, hand.vy + y - hand.y)); } hand.x = x; hand.y = y; },
    /** Scrolling moves the near flakes further than the far ones. */
    scroll(by: number) { for (const f of flakes) f.y -= by * f.near * 0.4; },
    show(next: boolean) { if (next === on) return; on = next; if (on) go(); },
    stop() { dead = true; },
  };
}
export type Snowfall = ReturnType<typeof snowfall>;
/** What the page tells the worker: the name of an action and its values. */
export type Order = { [K in keyof Snowfall]: [K, ...Parameters<Snowfall[K]>] }[keyof Snowfall];
