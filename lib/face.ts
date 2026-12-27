// The eighteen people with a face that speaks: a picture that moves. Four pictures of the same person (calm, eyes closed, mouth wide open, lips round) are laid over each other
// point by point, so between them lies every shape a speaking mouth takes; the head turns by its depth, the lids slide, the eyes look, hair and cloth follow a little late.
// Where everything lies in the pictures is written in faces.json: in full for a girl and a boy; the others ("alike") have the same features and only tell what is their own. The parts are cut out by scripts/faces.py. Plain WebGL: nothing has to be loaded besides the pictures.
import FACES from "./faces.json" with { type: "json" };
import { SHOT } from "./art.ts";
import { FACE, REST_FACE, softened, type Look } from "./face-mood.ts";
import type { Mood } from "./mood.ts";
import type { Look as Face } from "./looks.ts";

const { alike: ALIKE, ...FULL } = FACES;
type Full = (typeof FULL)["personScarf"];
type Data = Full & { /** how far the picture lies from the one of the girl or the boy whose features it shares */ shift: number[] };
export const dataOf = (name: Face): Data => { const own = ALIKE[name as keyof typeof ALIKE]; return own ? { ...FULL[own.like as keyof typeof FULL], air: 1.7, ...own } : { ...FULL[name as keyof typeof FULL], shift: [0, 0] }; };
/** How freely each point swings: hair, braids, a scarf, the strings of a hood. Seventeen by seventeen weights from 0 to f over the picture. */
const hangs = (f: Data) => (x: number, y: number) => { const at = (v: number) => clamp(v / 64, 0, 15.999), u = at(x + f.shift[0]), v = at(y + f.shift[1]), i = u | 0, j = v | 0, w = (a: number, b: number) => parseInt(f.hang[b * 17 + a], 16) / 15, a = u - i, b = v - j; return (w(i, j) * (1 - a) + w(i + 1, j) * a) * (1 - b) + (w(i, j + 1) * (1 - a) + w(i + 1, j + 1) * a) * b; };
const COLS = 32, SKIN = 9, LIP = 3, GRID = 56, SIZE = 1024, { abs, exp, hypot, max, min, sin, random } = Math;
const clamp = (x: number, a = 0, b = 1) => max(a, min(b, x)), step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** `n + 1` points at the same distance from each other along a line. */
export function along(line: number[], n = COLS): [number, number][] {
  const far = [0]; for (let i = 2; i < line.length; i += 2) far.push(far.at(-1)! + hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]));
  return Array.from({ length: n + 1 }, (_, k) => { const at = (far.at(-1)! * k) / n; let i = 1; while (i < far.length - 1 && far[i] < at) i++; const t = (at - far[i - 1]) / (far[i] - far[i - 1] || 1), a = 2 * i - 2; return [line[a] + (line[a + 2] - line[a]) * t, line[a + 1] + (line[a + 3] - line[a + 1]) * t]; });
}
/** A soft field that is right at every given point: how far each point of the skin goes when those points go. */
export function field(at: [number, number][], go: number[][]) {
  const n = at.length, size = n + 3, wide = go[0].length, m = Array.from({ length: size }, () => new Float64Array(size + wide));
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) m[i][j] = hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]) - (i === j ? 1.5 : 0); m[i][n] = m[n][i] = 100; m[i][n + 1] = m[n + 1][i] = at[i][0] - 520; m[i][n + 2] = m[n + 2][i] = at[i][1] - 500; for (let k = 0; k < wide; k++) m[i][size + k] = go[i][k]; }
  for (let c = 0; c < size; c++) {
    let best = c; for (let r = c + 1; r < size; r++) if (abs(m[r][c]) > abs(m[best][c])) best = r; [m[c], m[best]] = [m[best], m[c]]; const p = m[c][c] || 1e-9;
    for (let r = 0; r < size; r++) { if (r === c) continue; const f = m[r][c] / p; if (f) for (let k = c; k < size + wide; k++) m[r][k] -= f * m[c][k]; }
    for (let k = c; k < size + wide; k++) m[c][k] /= p;
  }
  return (x: number, y: number) => { const out = new Array<number>(wide).fill(0); for (let i = 0; i < n; i++) { const d = hypot(x - at[i][0], y - at[i][1]); for (let k = 0; k < wide; k++) out[k] += m[i][size + k] * d; } for (let k = 0; k < wide; k++) out[k] += m[n][size + k] * 100 + m[n + 1][size + k] * (x - 520) + m[n + 2][size + k] * (y - 500); return out; };
}

/** Every point: where it lies in the calm picture, how far it goes with an open mouth, with round lips and without the smile (x, y each), then what else is told of it and how freely it swings. */
const EACH = 12;
/** The net over the figure, over the mouth and over both eyes. */
export function net(f: Data) {
  const s = f.shut, line = along(s.line), pair = (a: number[], b: number[]) => { const up = along(a), low = along(b); for (const i of [0, COLS]) up[i] = low[i] = [(up[i][0] + low[i][0]) / 2, (up[i][1] + low[i][1]) / 2]; return [up, low] as const; }, // both halves meet in the corners
    mid = (line[0][0] + line[COLS][0]) / 2, half = (line[COLS][0] - line[0][0]) / 2, drop = half / 8.6;
  const shut = pair(s.up, s.low), wide = pair(f.wide.up, f.wide.low), round = pair(f.round.up, f.round.low), inWide = pair(f.wide.inUp, f.wide.inLow), inRound = pair(f.round.inUp, f.round.inLow);
  const calm = (x: number) => { const u = clamp((x - mid) / half, -1.15, 1.15); return [-half * 0.16 * u, drop * abs(u) ** 2.4 - drop * 0.24 * (1 - u * u)]; }; // without the smile the corners come in and down
  const at: [number, number][] = [], go: number[][] = [];
  for (const side of [0, 1]) for (let i = side; i <= COLS - side; i += 2) { const [x, y] = shut[side][i], a = wide[side][i], b = round[side][i]; at.push([x, y]); go.push([a[0] - x, a[1] - y, b[0] - x, b[1] - y, ...calm(x)]); }
  for (let i = 0; i < f.move.length; i += 6) { const [x, y, ax, ay, bx, by] = f.move.slice(i, i + 6); at.push([x, y]); go.push([ax, ay, bx, by, 0, 0]); }
  for (let i = 0; i < f.still.length; i += 2) { at.push([f.still[i], f.still[i + 1]]); go.push([0, 0, 0, 0, 0, 0]); }
  const soft = field(at, go), ring = pair(f.above, f.below), cx = mid, cy = line[COLS / 2][1], down = f.chin - cy, edge = (x: number, y: number) => 1 - step(0.82, 1.2, hypot((x - cx) / 236, (y - cy) / (y < cy ? (cy - f.eyes[0].iris[1]) * 0.9 : down * 1.75)));
  const moved = (x: number, y: number) => { const e = edge(x, y); return e ? soft(x, y).map((v) => v * e) : [0, 0, 0, 0, 0, 0]; };
  const out: number[] = [], faces: number[] = [], hang = hangs(f), [dx, dy] = f.shift, add = (...v: number[]) => { while (v.length < EACH - 1) v.push(0); out.push(...v, hang(v[0], v[1])); return out.length / EACH - 1; }, part = () => faces.length;
  const sheet = (cols: number, rows: number, make: (i: number, j: number) => number) => { const id = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => make(i, j))); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) faces.push(id[j][i], id[j][i + 1], id[j + 1][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]); return id; };
  sheet(GRID, GRID, (i, j) => { const x = (i / GRID) * SIZE - dx, y = (j / GRID) * SIZE - dy; return add(x, y, ...moved(x, y)); });
  const figure = part();
  // The lips from their inner edge outwards, then the skin around them: the upper and the lower half are apart, so the mouth can open.
  const ends: number[][] = [];
  for (const side of [0, 1]) {
    const id = sheet(COLS, LIP + SKIN + 1, (i, j) => {
      const [x0, y0] = line[i], [x1, y1] = shut[side][i], low = side ? 1 : -1;
      if (j <= LIP + 1) { // the first row lies a little inside the mouth and cannot be seen: a soft edge
        const t = max(0, j - 1) / LIP, mix = (a: [number, number], b: [number, number]) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = mix([x0, y0], [x1, y1]), a = mix(inWide[side][i], wide[side][i]), b = mix(inRound[side][i], round[side][i]);
        return add(p[0], p[1], a[0] - p[0], a[1] - p[1], b[0] - p[0], b[1] - p[1], ...calm(p[0]), 1, j ? 1 : 0, low * (1 - abs((2 * i) / COLS - 1) ** 4));
      }
      const t = (j - LIP - 1) / SKIN, [bx, by] = ring[side][i], x = x1 + (bx - x1) * t, y = y1 + (by - y1) * t;
      return add(x, y, ...moved(x, y), 1 - (side ? step(0.08, 0.5, t) : step(0.45, 0.95, t)) /* the chin stays the one of the calm picture: in the other two that of most people does not go down */, 1, low * (1 - t) ** 2 * (1 - abs((2 * i) / COLS - 1) ** 4));
    }); ends.push(id[1]);
  }
  const mouth = part();
  for (let i = 0; i < COLS; i++) faces.push(ends[0][i], ends[0][i + 1], ends[1][i], ends[0][i + 1], ends[1][i + 1], ends[1][i]);
  const inside = part();
  f.eyes.forEach((e, side) => { const lid = e.lid, n = lid.length / 4 - 1, top = min(...lid.filter((_, i) => i % 4 === 1)) - 2, low = max(...e.hole.filter((_, i) => i % 2)) + 15; sheet(n, 14, (i, j) => { const x = lid[i * 4], y = top + ((low - top) * j) / 14; return add(x, y, lid[i * 4 + 1], lid[i * 4 + 2], lid[i * 4 + 3], step(0, 0.12, i / n) * step(0, 0.1, 1 - i / n), 0, 0, side); }); });
  return { points: new Float32Array(out), faces: new Uint16Array(faces), parts: { figure: [0, figure], mouth: [figure, mouth - figure], inside: [mouth, inside - mouth], eyes: [inside, faces.length - inside] } as Record<"figure" | "mouth" | "inside" | "eyes", [number, number]>, jaw: inWide[1][COLS / 2][1], gum: inWide[0][COLS / 2][1], shut: line[COLS / 2][1], mid, half };
}

const VERTEX = `precision highp float; precision mediump int;
attribute vec2 at, wide, round, calm; attribute vec3 more; attribute float hang;
uniform vec4 lips, turn, brow, frame, head; uniform vec4 body, brows, sway; uniform vec2 wind; uniform vec4 eyeAt, cheekAt; uniform vec2 brows2, nose, cheek; uniform int part;
varying vec2 p, q, uvWide, uvRound; varying vec3 tell; varying vec2 dWide;
float s(float a, float b, float x) { return smoothstep(a, b, x); }
void main() {
  vec2 v = at; tell = more; p = at; uvWide = at + wide; uvRound = at + round; dWide = wide;
  if (part == 3) { tell = vec3(wide, round.x); uvRound = vec2(round.y, more.x); }
  else {
    v += wide * lips.x + round * lips.y + calm * lips.z;
    float bite = lips.w; if (part != 0) v.y += more.z * (more.z > 0. ? -bite : bite * .25);
    if (part == 1 && more.y < .5) v.y -= more.z * 1.6;
  }
  q = v;
  // brows, cheeks and eyes
  float line = s(brows.w, brows.z, at.y) * s(brows.y - 62., brows.y, at.y), left = exp(-pow((at.x - brows.x) / brows2.y, 4.)), right = exp(-pow((at.x - brows2.x) / brows2.y, 4.));
  float inL = clamp((at.x - brows.x) / brows2.y, -1., 1.), inR = clamp((brows2.x - at.x) / brows2.y, -1., 1.);
  v.y -= line * (left * (brow.x + brow.z * inL) + right * (brow.y + brow.z * inR)); v.x += line * brow.w * (left - right);
  vec2 a = (at - cheekAt.xz) / cheekAt.w, b = (at - cheekAt.yz) / cheekAt.w; float ca = exp(-dot(a, a)), cb = exp(-dot(b, b)); v.y -= cheek.x * (ca + cb); v.x += cheek.x * .25 * (cb - ca);
  a = (at - eyeAt.xy) / 46.; b = (at - eyeAt.zw) / 46.; v += cheek.y * ((at - eyeAt.xy) * exp(-dot(a, a) * dot(a, a)) + (at - eyeAt.zw) * exp(-dot(b, b) * dot(b, b)));
  // the head turns: what is near goes farther than what lies behind
  vec2 r = (at - head.xy) / head.zw; float dome = pow(max(0., 1. - dot(r, r)), .75), tip = exp(-dot(at - nose, at - nose) / 1900.), near = dome + tip * .34, h = 1. - s(body.x, body.y, at.y);
  h *= mix(1., s(head.z * 1.9, head.z * 1.15, abs(at.x - head.x)), s(body.x - 60., body.x + 40., at.y));
  v.x += h * turn.x * (near * 30. + 5.); v.y += h * turn.y * (near * 24. + 7.);
  v.x += h * (head.x - v.x) * abs(turn.x) * .022;
  float w = turn.z * h; vec2 neck = vec2(head.x, body.x + 45.), d = v - neck; v = neck + vec2(d.x * cos(w) - d.y * sin(w), d.x * sin(w) + d.y * cos(w)); v += h * sway.zw;
  // breath, hair and cloth
  float chest = s(body.x, body.y + 30., at.y) * s(body.z, body.z - 150., at.y); v.y -= turn.w * 4.5 * chest; v.x += (at.x - head.x) * turn.w * .006 * chest;
  v += sway.xy * hang; v.x += hang * wind.y * sin(wind.x + at.y * .012 + at.x * .005);
  gl_Position = vec4((v.x - frame.z) * frame.x, (body.z - v.y) * frame.y - 1., 0., 1.);
}`;
const FRAGMENT = `precision highp float; precision mediump int;
uniform sampler2D whole, parts; uniform vec4 blend, mouthAt, look; uniform vec4 eyeL, eyeR; uniform vec2 lid, shift, gape; uniform int part;
varying vec2 p, q, uvWide, uvRound; varying vec3 tell; varying vec2 dWide;
const vec2 ATLAS = vec2(1024., 312.);
vec4 take(vec2 at, vec2 to) { return texture2D(parts, (at + to) / ATLAS); }
void main() {
  if (part == 0) { gl_FragColor = texture2D(whole, (p + shift) / 1024.); return; }
  if (part == 1) {
    float a = blend.x * tell.x, b = blend.y * tell.x; vec4 c = texture2D(whole, (p + shift) / 1024.);
    c.rgb = c.rgb * (1. - a - b) + take(uvWide - mouthAt.xy, vec2(0.)).rgb * a + take(uvRound - mouthAt.xy, vec2(256., 0.)).rgb * b;
    gl_FragColor = vec4(c.rgb, 1.) * tell.y; return;
  }
  if (part == 2) {
    vec2 at = clamp(q - mouthAt.xy, vec2(2.), vec2(254., 206.)); vec3 c = take(clamp(at - vec2(0., mouthAt.z), vec2(2.), vec2(254., 206.)), vec2(512., 0.)).rgb * mouthAt.w; vec4 teeth = take(clamp(at - vec2(0., blend.z), vec2(2.), vec2(254., 206.)), vec2(768., 0.));
    // no light comes into the corners, and the upper lip throws a soft shadow on the teeth
    float u = min(abs(p.x - gape.x) / gape.y, 1.), v = tell.z / max(1. - u * u * u * u, .05), corner = smoothstep(.6, .93, u); vec3 deep = vec3(.29, .1, .08) * mix(1., .6, smoothstep(.5, 1., mouthAt.w));
    c = mix(c, deep, corner); teeth.rgb *= vec3(1., .985, .955) * blend.w * (1. - .22 * (1. - smoothstep(-1., -.5, v)));
    c = mix(c * (1. - teeth.a) + teeth.rgb, deep, smoothstep(.68, .95, u) * .9); gl_FragColor = vec4(c, 1.); return;
  }
  bool r = dWide.x < 0.; vec4 e = p.x > 512. ? eyeR : eyeL; float n = p.x > 512. ? 128. : 0., shut = p.x > 512. ? lid.y : lid.x; vec2 at = p - e.xy;
  vec4 white = take(at, vec2(256. + n, 208.)), iris = take(clamp(at - look.xy, vec2(1.), vec2(127., 103.)), vec2(512. + n, 208.)); vec4 c = vec4((white.rgb * (1. - iris.a) + iris.rgb * white.a), white.a);
  float top = tell.x, open = tell.y, closed = tell.z, side = uvRound.x, line = mix(open, closed, shut), y = p.y; vec4 skin; float cover;
  if (y < line) { skin = take(vec2(at.x, top + (y - top) * (closed - top) / max(1., line - top) - e.y), vec2(n, 208.)); cover = smoothstep(top, top + 7., y); }
  else { float thin = mix(.34, 1., smoothstep(.2, .9, shut)); y = line + (y - line) / thin; // an open eye shows its lashes from the front, as a thin line
    skin = take(vec2(at.x, closed + y - line - e.y), vec2(n, 208.)); float dark = 1. - smoothstep(.2, .42, dot(skin.rgb, vec3(.33))); cover = max(max(dark * smoothstep(17., 12., y - line), smoothstep(4.5, 2., y - line)), smoothstep(.8, 1., shut) * smoothstep(e.w, e.w - 9., y)); }
  cover *= side * smoothstep(.005, .06, shut); c = c * (1. - cover) + vec4(skin.rgb, 1.) * cover;
  gl_FragColor = c;
}`;

/** The picture of the figure and its parts, read once. */
const pictures = new Map<string, Promise<ImageBitmap>>();
const read = (url: string) => { let p = pictures.get(url); if (!p) { p = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: "premultiply" })); p.catch(() => pictures.delete(url)); pictures.set(url, p); } return p; };
export const pictureOf = (name: Face) => [`/3d/face-${name}.webp${SHOT["3d"]}`, `/3d/face-${name}-parts.webp${SHOT["3d"]}`] as const; // beside the other pictures, so they are kept for the time without internet as well

/** Something on a spring: it comes to where it is sent and goes a little beyond, as a body does. */
const spring = (pull: number, rest: number) => { const s = { at: 0, to: 0, speed: 0, go(dt: number) { s.speed += (pull * pull * (s.to - s.at) - 2 * rest * pull * s.speed) * dt; s.at += s.speed * dt; } }; return s; };

export type Shown = { width: number; height: number; seen: boolean };
export type FaceScene = { mood(name: Mood): void; /** How far the mouth is open and how round it is, 0 to 1; `wide` stretches the lips, `bite` lays the lower one to the teeth. */ talk(open: number, round: number, wide?: number, bite?: number): void; nod(): void; look(x: number, y: number): void; push(x: number): void; view(v: Shown): void; stop(): void; /** for tests and pictures: draws one moment */ still(set: Partial<{ wide: number; round: number; calm: number; bite: number; lid: number; lookX: number; lookY: number; turn: number; tip: number; roll: number; swing: number; mood: Mood }>): void };

/** Draws a face into the canvas. `figure` is how much of the canvas's height it takes; where the canvas is narrow it may be `bust` times as wide as that, so its shoulders reach over the sides. */
export async function face(canvas: HTMLCanvasElement, name: Face, view: Shown, figure: number, tell: (say: "ready" | "lost") => void, bust = 1): Promise<FaceScene> {
  const f = dataOf(name), [whole, parts] = await Promise.all(pictureOf(name).map(read)), gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); if (!gl) throw new Error("no webgl");
  const made = net(f), program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader"); gl.attachShader(program, s); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "program"); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, made.points, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, made.faces, gl.STATIC_DRAW);
  ([["at", 2, 0], ["wide", 2, 2], ["round", 2, 4], ["calm", 2, 6], ["more", 3, 8], ["hang", 1, 11]] as const).forEach(([n, size, from]) => { const at = gl.getAttribLocation(program, n); if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, EACH * 4, from * 4); });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  [whole, parts].forEach((img, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const many = !i; if (many) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, many ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); });
  const at = new Map<string, WebGLUniformLocation | null>(), u = (n: string) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(program, n)); return at.get(n)!; }, set = (n: string, ...v: number[]) => { const to = u(n); if (v.length === 1) gl.uniform1f(to, v[0]); else if (v.length === 2) gl.uniform2f(to, v[0], v[1]); else gl.uniform4f(to, v[0], v[1], v[2], v[3]); };
  gl.uniform1i(u("whole"), 0); gl.uniform1i(u("parts"), 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const [left, floor, right, top] = f.frame, [el, er] = f.eyes, b = f.brows, low = (e: (typeof f.eyes)[number]) => max(...e.hole.filter((_, i) => i % 2)) + 14;
  set("head", ...(f.head as [number, number, number, number])); set("body", f.chin + 6, f.body, floor, 0); set("brows", b[0], b[2], b[3], b[4]); set("brows2", b[1], b[5]); set("nose", f.nose[0], f.nose[1]); set("gape", made.mid, made.half); set("shift", f.shift[0], f.shift[1]); set("cheekAt", ...(f.cheeks as [number, number, number, number])); set("eyeAt", el.iris[0], el.iris[1], er.iris[0], er.iris[1]);
  set("eyeL", el.at[0], el.at[1], 0, low(el)); set("eyeR", er.at[0], er.at[1], 0, low(er));

  const says = { open: 0, round: 0, wide: 0, bite: 0, last: -9 }, mouth = { open: 0, round: 0, wide: 0, bite: 0, calm: 0.2 }, now: Look = { ...REST_FACE }; let mood: Mood = "calm", since = 0, goal: Look = FACE.calm;
  const yaw = spring(5.2, 0.85), pitch = spring(6, 0.8), roll = spring(4.4, 0.85), loose = f.air > 1, sideways = loose ? spring(6.6, 0.27) : spring(9, 0.35), upways = loose ? spring(7.6, 0.3) : spring(10, 0.35), /* hair swings longer than cloth */ hop = spring(11, 0.5), beat = spring(9, 0.75);
  const eye = { x: 0, y: 0, toX: 0, toY: 0, next: 1, px: 0, py: 0 }, blink = { at: 1.4, from: -1, twice: false }, drift = { yaw: 0, pitch: 0, roll: 0, next: 0 }, glow = { from: -99, next: 9 + random() * 6 }; let loud = 0, slow = 0, shown = view, frame = 0, was = 0, clock = 0, gone = false, fixed: Parameters<FaceScene["still"]>[0] | undefined;
  const near = (x: number, to: number, dt: number, time: number) => x + (to - x) * (1 - exp(-dt / time));

  function draw() {
    const { width, height } = canvas, across = right - left, side = min(width * bust, height) * figure, k = side / max(across, floor - top); set("frame", (2 * k) / width, (2 * k) / height, (left + right) / 2, 0);
    gl!.viewport(0, 0, width, height); gl!.clear(gl!.COLOR_BUFFER_BIT); const part = (n: number, [from, count]: [number, number]) => { gl!.uniform1i(u("part"), n); gl!.drawElements(gl!.TRIANGLES, count, gl!.UNSIGNED_SHORT, from * 2); };
    part(0, made.parts.figure); part(3, made.parts.eyes); part(2, made.parts.inside); part(1, made.parts.mouth);
  }
  /** Lays the shape of the mouth before the shaders. */
  function shape(wide: number, round: number, calm: number, bite: number) {
    const w = clamp(wide, 0, 1.1), r = clamp(round), a = step(0, 0.3, w) * (1 - r * 0.85), c = min(1 - a, step(0, 0.55, r)), drop = w * (made.jaw - made.shut);
    set("lips", w, r, calm, bite); set("blend", a, c, (1 - w) * (1 - r) * (made.shut - made.gum) * 0.72, 0.95 + 0.05 * step(0.1, 0.6, w)); set("mouthAt", f.mouth[0], f.mouth[1], min(0, drop - (made.jaw - made.shut)) * 0.92, (0.42 + 0.58 * step(0.1, 0.75, w)) * (1 - r * 0.6));
  }
  function moment(t: number, dt: number) {
    const talking = clock - says.last < 0.25, go = talking ? says : { open: 0, round: 0, wide: 0, bite: 0 };
    // Nobody holds a grin: it comes at once and softens after a few seconds, and a glad face lights up again now and then. In between the smile and the brows are never quite still.
    if (t > glow.next) { glow.from = t; glow.next = t + 9 + random() * 8; } const m = softened(goal, min(t - since, t - glow.from)), live = goal.smile > 0 ? 1 : 0.4;
    for (const key of Object.keys(now) as (keyof Look)[]) now[key] = near(now[key], m[key], dt, m[key] < now[key] ? 0.3 : 0.16);
    const stir = (sin(t * 0.47) + sin(t * 0.81 + 1.3)) * 0.5 * live, lift = (sin(t * 0.39 + 2.1) + sin(t * 1.07)) * 0.5 * live;
    // The lips close quickly and open a little slower; the jaw is heavier than they are.
    mouth.open = near(mouth.open, go.open, dt, go.open < mouth.open ? 0.038 : 0.05); mouth.round = near(mouth.round, go.round, dt, 0.055); mouth.wide = near(mouth.wide, go.wide, dt, 0.06); mouth.bite = near(mouth.bite, go.bite, dt, 0.035);
    loud = near(loud, talking ? go.open : 0, dt, 0.09); slow = near(slow, talking ? go.open : 0, dt, 0.5);
    const quiet = 1 - min(1, loud * 4 + mouth.round), open = max(mouth.open * (1 - mouth.round * 0.55), now.open * quiet), smile = now.smile + stir * 0.12, calm = clamp((1 - smile) * 0.62 + (talking ? 0.32 * (1 - mouth.wide) : 0), -0.4, 1.25);
    shape(open * 0.92, max(mouth.round * 0.94, now.round * quiet), calm * (1 - mouth.round) - mouth.wide * 0.22, mouth.bite * 9);
    // A strong sound lifts the brows and nods the head, never at every one.
    const hit = clamp((loud - slow) * 2.4, 0, 1); beat.to = hit;
    if (t > drift.next) { drift.next = t + (talking ? 0.7 + random() * 1.3 : 2 + random() * 2.6); const g = talking ? 1 : 0.5; drift.yaw = (random() * 2 - 1) * 0.42 * g; drift.pitch = (random() * 2 - 1) * 0.24 * g; drift.roll = (random() * 2 - 1) * 0.045 * g; }
    if (t > eye.next) { const away = random() < (mood === "think" ? 0.75 : 0.28); eye.next = t + (away ? 0.35 + random() * 0.7 : 0.9 + random() * 2.2); eye.toX = away ? (random() * 2 - 1) * 0.75 : (random() * 2 - 1) * 0.12; eye.toY = away ? (random() * 1.4 - 0.8) * 0.5 : (random() * 2 - 1) * 0.1; }
    const lookX = clamp(eye.toX + eye.px * 0.9 + now.lookX, -1, 1), lookY = clamp(eye.toY + eye.py * 0.7 + now.lookY, -1, 1); eye.x = near(eye.x, lookX, dt, 0.028); eye.y = near(eye.y, lookY, dt, 0.028);
    yaw.to = now.yaw + drift.yaw + eye.px * 0.55 + (eye.toX + now.lookX) * 0.16 + sin(t * 0.53) * 0.09; pitch.to = now.pitch + drift.pitch + eye.py * 0.4 + sin(t * 0.41 + 1) * 0.07 + beat.at * 0.5; roll.to = now.roll + drift.roll + sin(t * 0.37 + 2) * 0.012;
    const y0 = yaw.at, r0 = roll.at, p0 = pitch.at; beat.go(dt); yaw.go(dt); pitch.go(dt); roll.go(dt); hop.go(dt);
    // Cloth and cap come after the head.
    sideways.to = -(((yaw.at - y0) * 26 + (roll.at - r0) * 300) / max(dt, 1e-3)) * 0.05; upways.to = -((pitch.at - p0) / max(dt, 1e-3)) * 0.9; sideways.go(dt); upways.go(dt);
    // Lids
    if (blink.from < 0 && t > blink.at) { blink.from = t; }
    let lid = 0; if (blink.from >= 0) { const x = t - blink.from; lid = x < 0.075 ? step(0, 0.075, x) : x < 0.11 ? 1 : 1 - step(0.11, 0.27, x); if (x > 0.27) { blink.from = -1; blink.at = !blink.twice && random() < 0.16 ? t + 0.09 : t + (talking ? 1.6 : 2.2) + random() * 3.2; blink.twice = blink.at - t < 0.2; } }
    const squint = clamp(now.lid + max(0, eye.y) * 0.22 - max(0, -eye.y) * 0.03), age = t - since, wink = now.wink * step(0.1, 0.2, age) * (1 - step(0.75, 0.95, age)), breath = 0.5 - 0.5 * Math.cos(t * 1.55);
    set("lid", clamp(max(lid, squint, wink)), clamp(max(lid, squint))); set("look", eye.x * 8, eye.y * 5.5, 0, 0); const up = beat.at * 5 + now.brow * 14 + lift * 1.3;
    set("brow", up + now.odd * 7, up - now.odd * 5, now.inner * 12, now.knit * 8); set("cheek", now.cheeks * 6 + stir * 0.8 + open * 1.5 + mouth.wide * 2.5, now.big * 0.1);
    set("turn", clamp(yaw.at, -1.1, 1.1), clamp(pitch.at, -1, 1), roll.at, breath); set("sway", clamp(sideways.at, -9, 9) * (loose ? 1.4 : 1), clamp(upways.at, -7, 7) + breath * -0.8, 0, -hop.at); set("wind", t * 1.25, f.air);
  }
  const loop = (ms: number) => { frame = requestAnimationFrame(loop); const dt = clamp((ms - was) / 1000, 0.001, 0.05); was = ms; clock += dt; moment(clock, dt); draw(); };
  const run = () => { cancelAnimationFrame(frame); if (gone || !shown.seen || fixed) return; was = performance.now(); frame = requestAnimationFrame(loop); };
  const lost = (e: Event) => { e.preventDefault(); gone = true; cancelAnimationFrame(frame); tell("lost"); }; canvas.addEventListener("webglcontextlost", lost);
  canvas.width = max(1, shown.width); canvas.height = max(1, shown.height); moment(0, 0.016); draw(); tell("ready"); run();
  return {
    mood(name) { if (name === mood) return; mood = name; goal = FACE[name]; since = clock; if (blink.from < 0 && name !== "wink") blink.at = clock + 0.04; if (goal.hop) hop.speed += 190 * goal.hop; }, // a blink hides the change, as people do
    talk(open, round, wide = 0, bite = 0) { Object.assign(says, { open, round, wide, bite, last: clock }); if (!open && !round && !bite) says.last = clock - 0.12; },
    nod() { pitch.speed += 7; hop.speed += 40; }, push() { hop.speed += 150; }, look(x, y) { eye.px = clamp(x, -1, 1); eye.py = clamp(y, -1, 1); },
    view(v) { const same = v.width === shown.width && v.height === shown.height, began = v.seen && !shown.seen; shown = v; if (!same && v.width && v.height) { canvas.width = v.width; canvas.height = v.height; draw(); } if (began) run(); else if (!v.seen) cancelAnimationFrame(frame); },
    still(x) { fixed = x; cancelAnimationFrame(frame); Object.assign(now, FACE[x.mood ?? "calm"]); goal = FACE[x.mood ?? "calm"]; eye.next = drift.next = blink.at = glow.next = 1e9; since = clock; moment(0, 0.016); if (x.wide !== undefined || x.round !== undefined || x.calm !== undefined || x.bite) shape(x.wide ?? 0, x.round ?? 0, x.calm ?? 0, (x.bite ?? 0) * 9); const l = x.lid ?? goal.lid; set("lid", l, l); set("look", (x.lookX ?? 0) * 8, (x.lookY ?? 0) * 5.5, 0, 0); set("turn", x.turn ?? 0, x.tip ?? 0, x.roll ?? 0, 0); set("sway", x.swing ?? 0, 0, 0, 0); set("wind", 0, 0); draw(); },
    stop() { gone = true; cancelAnimationFrame(frame); canvas.removeEventListener("webglcontextlost", lost); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
