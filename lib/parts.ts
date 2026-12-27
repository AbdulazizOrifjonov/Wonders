// The materials and simple shapes that every 3D object of Wonders is built from.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COLOUR, corners, DISC, FACETS, LETTER, RIM } from "./star";

export type V = [number, number, number];
export const { PI } = Math;
/** Lacquer: a coloured body under a thin, almost mirror-smooth clear coat. */
export const gloss = (color: string, more: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.05, ior: 1.5, ...more });
/** Real glass: what stands behind it is bent and tinted, the edges split light into colours. */
export const glass = (color: string, more: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transmission: 1, ior: 1.52, thickness: 0.55, attenuationColor: color, attenuationDistance: 0.55, dispersion: 3, specularIntensity: 1, ...more });
/** The enamel of the sign: every spot keeps exactly the colour of the icon, whatever the lamps do; they only add a soft shine. */
const enamel = new THREE.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", vertexColors: true, roughness: 0.3, specularIntensity: 0.22, envMapIntensity: 0.5, toneMapped: false });
enamel.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= vColor.rgb;"); };
export const M = {
  white: gloss("#f4f7ff", { roughness: 0.36, clearcoatRoughness: 0.08 }), ice: gloss("#b1cfff"), sky: gloss("#4b97ff", { roughness: 0.3 }),
  blue: gloss("#0b50dc", { metalness: 0.18, roughness: 0.34 }), deep: gloss("#0630a0", { metalness: 0.22, roughness: 0.34 }), navy: gloss("#071c56", { metalness: 0.2 }),
  metal: new THREE.MeshPhysicalMaterial({ color: "#e6eeff", metalness: 1, roughness: 0.1 }),
  paper: new THREE.MeshPhysicalMaterial({ color: "#fbfcff", roughness: 0.82, sheen: 0.4, sheenRoughness: 0.6 }),
  glass: glass("#cfe2ff", { thickness: 0.25, attenuationDistance: 2 }), crystal: glass("#c3d8ff", { envMapIntensity: 1.35, attenuationDistance: 2.4, thickness: 0.4, ior: 1.6, dispersion: 6, iridescence: 0.6, iridescenceIOR: 1.4, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420 }),
  core: new THREE.MeshPhysicalMaterial({ color: "#c4d8ff", metalness: 0.85, roughness: 0.1, side: THREE.BackSide, envMapIntensity: 2.1, emissive: "#7299ff", emissiveIntensity: 0.62, iridescence: 0.8, iridescenceIOR: 1.45, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 480 }), // the inner faces of a crystal, seen through its front
  gem: new THREE.MeshPhysicalMaterial({ color: "#1f63ff", metalness: 0.55, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0, flatShading: true, envMapIntensity: 1.9, emissive: "#0b3fd6", emissiveIntensity: 0.35 }),
  gem2: gloss("#0c2f8f", { roughness: 0.05, metalness: 0.5 }), // dark window glass
  optic: new THREE.MeshPhysicalMaterial({ color: "#06164f", metalness: 0.55, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 260, iridescenceThicknessMaximum: 420, envMapIntensity: 1.5 }), // the coated glass of a camera
  screen: gloss("#050f33", { roughness: 0.12, metalness: 0.2 }), glow: new THREE.MeshPhysicalMaterial({ color: "#bfe3ff", emissive: "#58b4ff", emissiveIntensity: 1.5, roughness: 0.3 }),
  skin: new THREE.MeshPhysicalMaterial({ color: "#f8c5a0", roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color("#ff9d7a"), sheenRoughness: 0.5 }), lip: gloss("#b4453f", { roughness: 0.5, clearcoat: 0.4 }),
  hair: gloss("#141d42", { roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25 }), brown: gloss("#4a2a1e", { roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.28 }),
  cloth: new THREE.MeshPhysicalMaterial({ color: "#0f55e0", roughness: 0.72, sheen: 1, sheenColor: new THREE.Color("#8fb8ff"), sheenRoughness: 0.4 }), clothSky: new THREE.MeshPhysicalMaterial({ color: "#4f9cff", roughness: 0.74, sheen: 1, sheenColor: new THREE.Color("#d9e8ff"), sheenRoughness: 0.4 }),
  clothWhite: new THREE.MeshPhysicalMaterial({ color: "#f3f7ff", roughness: 0.78, sheen: 0.8, sheenColor: new THREE.Color("#bcd3ff"), sheenRoughness: 0.5 }), clothNavy: new THREE.MeshPhysicalMaterial({ color: "#0b2572", roughness: 0.7, sheen: 1, sheenColor: new THREE.Color("#5b8cff"), sheenRoughness: 0.4 }),
  fire: new THREE.MeshPhysicalMaterial({ color: "#7cc0ff", emissive: "#2f8bff", emissiveIntensity: 0.9, roughness: 0.3, clearcoat: 1 }),
};

export const at = <T extends THREE.Object3D>(o: T, p: V = [0, 0, 0], r: V = [0, 0, 0], s: number | V = 1): T => { o.position.set(...p); o.rotation.set(...r); typeof s === "number" ? o.scale.setScalar(s) : o.scale.set(...s); return o; };
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p?: V, r?: V, s?: number | V) => at(new THREE.Mesh(g, m), p, r, s);
export const box = (w: number, h: number, d: number, m: THREE.Material, p?: V, r?: V, round = 0.06) => mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(round, w / 2.01, h / 2.01, d / 2.01)), m, p, r);
export const cyl = (top: number, bottom: number, h: number, m: THREE.Material, p?: V, r?: V, sides = 80) => mesh(new THREE.CylinderGeometry(top, bottom, h, sides), m, p, r);
export const ball = (radius: number, m: THREE.Material, p?: V, s?: number | V) => mesh(new THREE.SphereGeometry(radius, 72, 48), m, p, undefined, s);
export const hill = (m: THREE.Material, p: V, s: V) => mesh(new THREE.SphereGeometry(0.8, 72, 32, 0, PI * 2, 0, PI / 2), m, p, undefined, s);
export const ring = (radius: number, thick: number, m: THREE.Material, p?: V, r?: V, arc = PI * 2) => mesh(new THREE.TorusGeometry(radius, thick, 24, 112, arc), m, p, r);
export const turned = (points: [number, number][], m: THREE.Material, p?: V, s?: number | V) => mesh(new THREE.LatheGeometry(new THREE.SplineCurve((points[0][1] > points[points.length - 1][1] ? points.toReversed() : points).map(([x, y]) => new THREE.Vector2(x, y))).getPoints(56), 96), m, p, undefined, s);
export const cut = (shape: THREE.Shape, depth: number, m: THREE.Material, p?: V, r?: V, bevel = 0.05) => mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 40 }).translate(0, 0, -depth / 2), m, p, r);
export const tube = (points: V[], thick: number, m: THREE.Material, p?: V) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v))), 64, thick, 16), m, p);
export const poly = (points: [number, number][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
export const all = (...parts: THREE.Object3D[]) => new THREE.Group().add(...parts);
export const many = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));
export const spike = (tips: number, outer: number, inner: number) => poly(many(tips * 2, (i) => { const r = i % 2 ? inner : outer, a = (i * PI) / tips; return [Math.sin(a) * r, Math.cos(a) * r]; }));
/** The sign of Wonders as an object, from the very numbers and colours of the icon (lib/star.ts); it reads the same from behind. `r` is its radius from the middle to a tip. */
export function sign(r: number, p?: V, turn?: V) {
  const flat = (points: [number, number][]) => poly(points.map(([x, y]) => [x - 24, 24 - y])), line = 0.45, front = 1.5, high = 3.2;
  // The sides of a piece are a little darker than its face, as in daylight.
  const paint = (g: THREE.BufferGeometry, face: string, side = face) => {
    const one = g.index ? g.toNonIndexed() : g, n = one.attributes.normal, a = new THREE.Color(face), b = new THREE.Color(side), c = new THREE.Color(), tint: number[] = [];
    for (let i = 0; i < n.count; i++) { const to = Math.abs(n.getZ(i)); c.copy(to > 0.99 ? a : b).multiplyScalar(to > 0.5 ? 1 : 0.74); tint.push(c.r, c.g, c.b); }
    one.deleteAttribute("uv"); one.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3)); return one;
  };
  const rim = new THREE.ExtrudeGeometry(flat(corners(RIM)), { depth: 2 * (front - line), bevelSize: 2 * line, bevelOffset: -line, bevelThickness: line, bevelSegments: 1 }).translate(0, 0, line - front);
  const cut = FACETS.map(({ points, fill }) => { const g = new THREE.BufferGeometry().setFromPoints(points.map(([x, y], i) => new THREE.Vector3(x - 24, 24 - y, i ? front : front + high - 0.2))), n = (points[1][0] - 24) * (24 - points[2][1]) - (points[2][0] - 24) * (24 - points[1][1]) < 0; if (n) g.setIndex([0, 2, 1]); const one = g.index ? g.toNonIndexed() : g; one.computeVertexNormals(); const c = new THREE.Color(fill); one.setAttribute("color", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [c.r, c.g, c.b]), 3)); return one; });
  const wide = DISC.line / 2, disc = new THREE.CylinderGeometry(DISC.r, DISC.r, high, 72).rotateX(PI / 2).translate(0, 0, front + high / 2), ring = new THREE.LatheGeometry([[DISC.r + wide, 0], [DISC.r + wide, high + 0.1], [DISC.r + wide * 0.6, high + 0.5], [DISC.r - wide * 0.6, high + 0.5], [DISC.r - wide, high + 0.1], [DISC.r - wide, high - 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 72).rotateX(PI / 2).translate(0, 0, front);
  const letter = new THREE.ExtrudeGeometry(flat(corners(LETTER)), { depth: 0.8, bevelSize: 0.2, bevelOffset: -0.2, bevelThickness: 0.2, bevelSegments: 1 }).translate(0, 0, front + high);
  const face = mergeGeometries([...cut, paint(disc, COLOUR.disc), paint(ring, COLOUR.ring), paint(letter, COLOUR.letter)]);
  return mesh(mergeGeometries([paint(rim, COLOUR.rim, COLOUR.edge), face, face.clone().rotateY(PI)]).scale(r / 23.2, r / 23.2, r / 23.2), enamel, p, turn);
}
export const arch = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w * 0.6); s.quadraticCurveTo(-w / 2, h - w * 0.15, 0, h); s.quadraticCurveTo(w / 2, h - w * 0.15, w / 2, h - w * 0.6); s.lineTo(w / 2, 0); s.closePath(); return s; };
/** A surface from two directions, each 0 to 1. `closed` joins the first direction into a ring. */
export function skin(across: number, down: number, spot: (u: number, v: number) => V, closed = true): THREE.BufferGeometry {
  const spots: number[] = [], faces: number[] = [], row = closed ? across : across + 1;
  for (let j = 0; j <= down; j++) for (let i = 0; i < row; i++) spots.push(...spot(i / across, j / down));
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) { const a = j * row + i, b = j * row + ((i + 1) % row), c = a + row, d = b + row; faces.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)); g.setIndex(faces); g.computeVertexNormals(); return g;
}
/** A tongue of fire: round at the foot, swaying to a tip. */
export const tongue = (high: number, wide: number, sway: number, m: THREE.Material, p?: V, lean = 0) => mesh(skin(56, 60, (u, v) => { const a = u * PI * 2, y = v ** 1.15, r = wide * Math.sqrt(1 - (1 - Math.min(1, y / 0.3)) ** 2) * (y < 0.3 ? 1 : Math.max(0, 0.5 + 0.5 * Math.cos((PI * (y - 0.3)) / 0.7)) ** 0.82); return [Math.sin(a) * r + sway * (Math.sin(y * PI * 1.7) * 0.9 + y ** 3 * 1.9), y * high, Math.cos(a) * r * 0.78]; }), m, p, [0, 0, lean]);
/** The continents in broad strokes: longitude and latitude, corner by corner. */
const LAND: [number, number][][] = [
  [[-166, 66], [-140, 70], [-108, 72], [-82, 72], [-64, 60], [-56, 51], [-70, 43], [-76, 35], [-81, 27], [-84, 30], [-97, 26], [-95, 18], [-87, 20], [-83, 9], [-92, 14], [-106, 21], [-114, 31], [-124, 41], [-128, 52], [-150, 60]],
  [[-78, 8], [-62, 11], [-50, 1], [-35, -7], [-40, -22], [-52, -33], [-64, -42], [-68, -54], [-74, -50], [-71, -30], [-71, -18], [-81, -5]],
  [[-16, 15], [-17, 22], [-6, 35], [10, 37], [20, 31], [32, 31], [38, 18], [44, 11], [51, 12], [40, -3], [40, -15], [33, -26], [26, -34], [18, -34], [12, -17], [9, 3], [-7, 5]],
  [[-9, 37], [-9, 43], [-2, 47], [4, 52], [9, 57], [5, 61], [16, 69], [28, 71], [44, 67], [68, 70], [100, 77], [140, 73], [178, 68], [163, 59], [156, 52], [140, 54], [131, 43], [122, 38], [121, 29], [108, 20], [106, 10], [100, 3], [97, 17], [89, 22], [80, 14], [77, 8], [72, 20], [60, 25], [56, 19], [44, 13], [35, 29], [35, 36], [27, 38], [22, 38], [16, 40], [8, 44], [0, 38]],
  [[114, -22], [122, -17], [131, -12], [137, -15], [142, -11], [147, -19], [153, -28], [149, -38], [138, -35], [130, -32], [116, -35]],
  [[-54, 82], [-22, 82], [-22, 71], [-42, 60], [-54, 68]], [[-6, 50], [1, 51], [-2, 58], [-6, 57]], [[131, 32], [141, 36], [145, 44], [140, 42]], [[44, -25], [49, -14], [48, -24]], [[96, 5], [106, -5], [115, -8], [118, 3], [109, 4]], [[131, -1], [146, -6], [150, -10], [138, -8]], [[167, -46], [175, -41], [177, -38], [172, -44]], [[-179, -76], [-60, -70], [0, -70], [90, -67], [179, -76], [179, -90], [-179, -90]],
];
/** Land for a globe: a second ball that rises out of the sea only where there is a continent, so the coasts are smooth. */
export function land(radius: number, high = 0.024) {
  const shore = (x: number, y: number) => { let best = -99; const k = Math.max(0.25, Math.cos((y * PI) / 180));
    for (const ring of LAND) { let inside = false, near = 99; ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], vx = (bx - ax) * k, vy = by - ay, wx = (x - ax) * k, wy = y - ay, t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy))); near = Math.min(near, Math.hypot(wx - vx * t, wy - vy * t)); if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside; }); best = Math.max(best, inside ? near : -near); }
    return Math.max(-1, Math.min(1, best / 3.2)); };
  return skin(150, 84, (u, v) => { const lon = u * 360 - 180, lat = 90 - v * 180, e = shore(lon, lat), r = radius + high * (e < 0 ? e : Math.sin((e * PI) / 2)), a = (lon * PI) / 180, b = (lat * PI) / 180; return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r]; });
}
/** Between a ball (`p` = 2) and a box with round corners (`p` = 4 and more). */
export const blob = (w: number, h: number, d: number, p: number, m: THREE.Material, place?: V, fine = 1) => mesh(skin(64 * fine, 44 * fine, (u, v) => { const a = u * PI * 2, b = v * PI, x = Math.sin(a) * Math.sin(b), y = Math.cos(b), z = Math.cos(a) * Math.sin(b), r = (Math.abs(x / w) ** p + Math.abs(y / h) ** p + Math.abs(z / d) ** p) ** (-1 / p); return [x * r, y * r, z * r]; }), m, place);
/** Cut crystal: a glass skin over its own mirrored inner faces, so it sparkles from every side. */
export const crystal = (g: THREE.BufferGeometry, p?: V, r?: V, s?: number | V) => at(all(new THREE.Mesh(g, M.core), new THREE.Mesh(g, M.crystal)), p, r, s);
/** Gives an object a life of its own in the live scenes; `t` is seconds. */
export const alive = <T extends THREE.Object3D>(o: T, move: (t: number) => void): T => { o.userData.live = move; return o; };
/** A part that moves by itself and so must stay apart when the rest is melted together. */
export const joint = <T extends THREE.Object3D>(o: T): T => { o.userData.joint = true; return o; };
/** Joins the still parts of one material into one piece: the picture is the same, the graphics card has far fewer things to draw. */
export function melt(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const piles = new Map<THREE.Object3D, Map<THREE.Material, THREE.Mesh[]>>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.joint) return;
    let home = o.parent!; while (home !== root && !home.userData.joint) home = home.parent!;
    const pile = piles.get(home) ?? new Map<THREE.Material, THREE.Mesh[]>(); piles.set(home, pile); pile.set(o.material, [...(pile.get(o.material) ?? []), o]);
  });
  for (const [home, pile] of piles) {
    const back = home.matrixWorld.clone().invert(), made = [...pile].map(([material, parts]) => new THREE.Mesh(mergeGeometries(parts.map((part) => {
      const g = part.geometry.clone(); g.deleteAttribute("uv"); g.clearGroups(); if (!g.index) g.setIndex(many(g.attributes.position.count, (i) => i));
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, part.matrixWorld));
    })), material));
    for (const parts of pile.values()) for (const part of parts) part.removeFromParent();
    home.add(...made);
  }
  return root;
}
/** The wall of a crown: a ring whose height rises to sharp tips, with a rounded rim. */
export function crownWall(tips: number, radius: number, low: number, high: number, thick: number, flare: number) {
  const round = tips * 36, side = 12, cap = 6, line: [number, number, number][] = []; // share of the height, across the wall, extra height
  for (let i = 0; i <= side; i++) line.push([i / side, 1, 0]);
  for (let i = 1; i < cap; i++) line.push([1, Math.cos((i * PI) / cap), Math.sin((i * PI) / cap)]);
  for (let i = side; i >= 0; i--) line.push([i / side, -1, 0]);
  for (let i = 1; i < cap; i++) line.push([0, -Math.cos((i * PI) / cap), -Math.sin((i * PI) / cap)]);
  const spots: number[] = [], faces: number[] = [], m = line.length;
  for (let a = 0; a < round; a++) {
    const turn = (a / round) * PI * 2, x = Math.abs((((a / round) * tips + 0.5) % 1) - 0.5) * 2, h = low + (high - low) * (1 - x) ** 1.5;
    for (const [v, k, e] of line) { const y = v * h + (e * thick) / 2, r = radius * (1 + flare * (y / high) ** 2) + (k * thick) / 2; spots.push(Math.sin(turn) * r, y, Math.cos(turn) * r); }
    for (let i = 0; i < m; i++) { const p = a * m + i, q = a * m + ((i + 1) % m), n = ((a + 1) % round) * m + i, o = ((a + 1) % round) * m + ((i + 1) % m); faces.push(p, n, q, q, n, o); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)); g.setIndex(faces); g.computeVertexNormals(); return g;
}
/** A thin band that follows the upper edge of that wall. */
export function crownEdge(tips: number, radius: number, low: number, high: number, thick: number, flare: number, band: number, m: THREE.Material) {
  const round = tips * 24, line = many(round, (i) => { const turn = (i / round) * PI * 2, x = Math.abs((((i / round) * tips + 0.5) % 1) - 0.5) * 2, y = low + (high - low) * (1 - x) ** 1.5 + thick / 2, r = radius * (1 + flare * (y / high) ** 2); return new THREE.Vector3(Math.sin(turn) * r, y, Math.cos(turn) * r); });
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, true), round * 2, band, 10, true), m);
}
export const dome = (r: number, m: THREE.Material, p: V) => all(turned([[r * 0.86, 0], [r * 1.06, r * 0.45], [r * 0.82, r * 1.05], [r * 0.3, r * 1.5], [0.001, r * 1.85]], m, p), ball(r * 0.1, M.metal, [p[0], p[1] + r * 1.95, p[2]]));
export const ground = (m = M.white) => all(cyl(1.25, 1.25, 0.12, m, [0, -0.86, 0]), cyl(1.3, 1.22, 0.1, M.sky, [0, -0.95, 0]));
