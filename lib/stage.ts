// The live 3D scenes: the carousel of the home banner and the crown of the Premium page. Objects move on springs,
// so they have weight: they gather speed, lean into the turn and settle. Nothing is drawn while it cannot be seen.
// It runs in a worker (lib/stage.worker.ts) and knows nothing of the page: lib/useStage.ts tells it what it has to know.
import * as THREE from "three";
import { build, feels, lives, type ModelName } from "./models";
import type { Mood } from "./mood";
import { prepare } from "./studio";

/** A weight on a spring. `stiff` pulls it to the goal, `damp` is the friction. */
const spring = (value: number, stiff: number, damp: number) => ({ value, speed: 0, pull(goal: number, step: number) { this.speed += ((goal - this.value) * stiff - this.speed * damp) * step; this.value += this.speed * step; return this.value; } });

/** `shade` is how dark the shadow on the floor is: strong on the navy banner, soft on a white card. `alone` shows one object at a
    time: the others are not even built until they are asked for, and then one twirls away while the next twirls in. */
export type Options = { fog?: string; spin?: number; size?: number; floor?: number; shade?: number; alone?: boolean };
/** `weak`: a phone. It saves from the start, and draws no more than 60 pictures a second on a screen that could show 120. */
export type Setup = { names: ModelName[]; start: number; options: Options; weak: boolean };
/** The place on the page: its size, `exact` in the pixels of the screen where the browser knows it, and whether somebody sees it. */
export type View = { width: number; height: number; exact?: [number, number]; ratio: number; seen: boolean };
/** "tired": even the most thrifty drawing is too slow here, a still picture serves better. */
export type Say = "ready" | "tired";
export function stage(canvas: HTMLCanvasElement | OffscreenCanvas, { names, start, options: { fog, spin = 0, size: big = 1.06, floor = -1.5, shade = 0.5, alone = false }, weak }: Setup, view: View, say: (say: Say) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  // The drawing always has at least the pixels of the screen, one to one, so the edges are sharp. A plain screen gets twice as many.
  // A weak graphics card saves elsewhere: first these extra pixels, then the shadows move every other frame, then the whole scene does.
  let saving = 0;
  const share = () => { const d = view.ratio; return weak ? Math.min(1, [2, 1.6, 1.25][Math.min(2, saving)] / d) : saving ? (d > 2 ? 2 / d : 1) : d < 1.25 ? 2 : Math.min(1, 3 / d); };
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40), rail = new THREE.Group();
  prepare(renderer, scene);
  if (fog) scene.fog = new THREE.Fog(fog, 9, 14); // objects waiting at the sides sink into the blue of the banner
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.ShadowMaterial({ color: "#020b2b", opacity: shade, fog: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = floor; ground.receiveShadow = true; scene.add(rail, ground);

  const n = names.length;
  type Item = { holder: THREE.Group; moves: ((t: number) => void)[]; feel: ReturnType<typeof feels>; born: number };
  let feeling: Mood | undefined;
  const items: (Item | undefined)[] = [];
  const make = (i: number) => { if (items[i]) return; const model = build(names[i]), holder = new THREE.Group().add(model); holder.visible = false; rail.add(holder); items[i] = { holder, moves: lives(model), feel: feels(model), born: -1 }; if (feeling) items[i].feel?.mood(feeling); };
  const place = spring(start, 62, 11.5), yaw = spring(0, 40, 8), pitch = spring(0, 40, 9);
  let goal = start, dragged = 0, turnBy = 0, whirl = 0, made = false, frame = 0, last = 0, slow = 0.016, calm = 0, count = 0, dead = false, clock = 0, since = 0, drawn = 0, crawl = 0, shown = false, first: WebGLSync | null = null;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const aim = { x: 0, y: 0 };
  make(start);

  const size = () => {
    const { width: w, height: h, ratio, exact } = view; if (!w || !h) return;
    renderer.transmissionResolutionScale = weak || saving ? 0.6 : 1; // what is seen through glass
    const k = share(), [wide, high] = exact ?? [w * ratio, h * ratio];
    renderer.setSize(Math.round(wide * k), Math.round(high * k), false); camera.aspect = w / h;
    const far = 7.6 * Math.max(1, 1.05 / camera.aspect); camera.position.set(0, far * 0.12, far); camera.lookAt(0, -0.06, 0); camera.updateProjectionMatrix();
  };
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (first && gl.getSyncParameter(first, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(first); first = null; say("ready"); } // only now is there something to see: the first picture can take a weak phone many seconds
    if (weak && now - last < 11) return;
    count++;
    if (saving > 2 && count % 2) return;
    const gap = (now - last) / 1000, step = Math.min(0.05, gap); last = now; clock += step;
    renderer.shadowMap.needsUpdate = !(weak || saving === 2) || count % (saving > 2 ? 4 : 2) === 0;
    if (gap < 0.1) slow = slow * 0.98 + (saving > 2 ? gap / 2 : gap) * 0.02; // about the last second
    calm += step; // the first moments of a page are always busy: they say nothing about the graphics card
    if (calm > (weak ? 1.5 : 3) && slow > 0.0215 && saving < 3) { saving++; calm = 0; slow = 0.016; size(); }
    else if (weak && calm > 2.5 && slow > 0.024 && saving === 3) return say("tired");
    // Pictures that take longer than a tenth of a second are not in that measure: they are counted, two and a half seconds at a time.
    drawn++;
    if (now - since > 2500) {
      crawl = (drawn * 1000) / (now - since) < 8 ? crawl + 1 : 0; since = now; drawn = 0;
      if (crawl > 1) { if (saving > 1) return say("tired"); saving = 2; crawl = 0; size(); }
    }
    for (let k = 0; k < 2; k++) { place.pull(goal + dragged, step / 2); yaw.pull(aim.x * 0.5, step / 2); pitch.pull(aim.y * 0.2, step / 2); }
    whirl *= Math.exp(-step * 1.6); turnBy += (spin + whirl) * step;
    items.forEach((item, i) => {
      if (!item) return;
      const turn = (((i - place.value) % n) + n) % n, d = turn > n / 2 ? turn - n : turn, away = Math.min(1, Math.abs(d)), { holder } = item;
      holder.visible = alone ? away < 0.93 : Math.abs(d) < 1.7; if (!holder.visible) return;
      if (item.born < 0) item.born = alone && away ? clock - 9 : clock; // one that twirls in is already growing
      const age = clock - item.born, grown = 1 - Math.exp(-age * 5) * Math.cos(age * 9); // springs up when it first appears
      const breath = clock * 0.9 + i * 1.7;
      const [side, deep, twist, large] = alone ? [0.5, 1, 1.5, big * Math.cos((away * Math.PI) / 2)] : [2.15, 2.1, 0.75, big - away * 0.32];
      holder.position.set(d * side, Math.sin(breath) * 0.075 - away * 0.1, -Math.abs(d) * deep);
      holder.rotation.set(pitch.value + Math.sin(breath * 0.7) * 0.05, d * Math.PI * twist + turnBy + (yaw.value + Math.sin(breath * 0.62) * 0.3) * (1 - away * 0.6) + (1 - Math.min(1, grown)) * 2, -place.speed * 0.07 * (1 - away * 0.5));
      holder.scale.setScalar(large * Math.max(0.01, grown));
      if (away < 1) for (const move of item.moves) move(clock);
    });
    renderer.render(scene, camera);
    if (!shown) { shown = true; first = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
  };
  const run = () => { cancelAnimationFrame(frame); if (made && view.seen && !dead) { last = since = performance.now(); drawn = 0; calm = Math.min(calm, 1); slow = 0.016; frame = requestAnimationFrame(draw); } };
  size();

  // The other models are built one by one while the browser has nothing better to do; the shaders are made ready ahead of time.
  const pause = typeof document === "undefined" ? 0 : 40;
  const later = (i: number) => { if (dead) return; if (i < n && !alone) { make((start + i) % n); setTimeout(later, pause, i + 1); return; } renderer.compileAsync(scene, camera).then(() => { if (dead) return; made = true; run(); }); };
  setTimeout(later, pause, 1);

  return {
    /** The place has another size now, or came into sight, or went out of it. */
    view(next: View) { const old = view; view = next; if (old.width !== next.width || old.height !== next.height || old.ratio !== next.ratio || String(old.exact) !== String(next.exact)) { size(); if (made && next.seen) renderer.render(scene, camera); } if (old.seen !== next.seen) run(); }, // a new size empties the canvas
    go(i: number) { if (!items[i]) { make(i); if (made) renderer.compile(scene, camera); } const turn = (((i - goal) % n) + n) % n; goal += turn > n / 2 ? turn - n : turn; dragged = 0; },
    look(x: number, y: number) { aim.x = x; aim.y = y; items.forEach((item) => item?.feel?.look(x, y)); },
    /** Only the robot has a face: what it feels, the shape of its mouth while it speaks, and a nod. */
    mood(name: Mood) { feeling = name; items.forEach((item) => item?.feel?.mood(name)); },
    talk(open: number, round: number, wide = 0, bite = 0) { items.forEach((item) => item?.feel?.talk(open, round, wide, bite)); },
    nod() { items.forEach((item) => item?.feel?.nod()); },
    /** The finger carries the objects along; letting go hands them back to the spring. */
    drag(share: number) { dragged = -share; },
    /** Sets the object spinning; it slows down by itself. */
    push(speed: number) { whirl = Math.max(-9, Math.min(9, whirl + speed)); },
    stop() {
      dead = true; cancelAnimationFrame(frame);
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } }); scene.environment?.dispose(); renderer.dispose(); renderer.forceContextLoss(); // a phone has little memory for graphics
    },
  };
}
export type Scene = ReturnType<typeof stage>;
