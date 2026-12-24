// The photo studio around the 3D objects: soft light panels that glass, lacquer and metal can mirror, and real shadows.
import * as THREE from "three";

/** Panels of light: width, height, place, strength, colour. */
const PANELS: [number, number, [number, number, number], number, string][] = [
  [7, 5, [5, 7, 6], 9, "#ffffff"], [2, 9, [-8, 2, 4], 7, "#dbe8ff"], [1.2, 8, [8.5, 0, 1], 6, "#ffffff"], [9, 2.2, [0, 5, -8], 6, "#7fb0ff"],
  [3, 3, [-4, 8, -2], 5, "#ffffff"], [1, 5, [-3, -1, 9], 1.6, "#ffffff"], [6, 1, [1, -7, 5], 1.4, "#3f7dff"],
];

export function studio(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene(), dome = new THREE.SphereGeometry(20, 24, 32), y = dome.attributes.position, tint: number[] = [];
  const top = new THREE.Color("#dfeaff").multiplyScalar(1.05), middle = new THREE.Color("#7f9fe6").multiplyScalar(0.55), low = new THREE.Color("#0c2467").multiplyScalar(0.4), c = new THREE.Color();
  for (let i = 0; i < y.count; i++) { const h = y.getY(i) / 20; c.lerpColors(middle, h > 0 ? top : low, Math.min(1, Math.abs(h) * 1.5)); tint.push(c.r, c.g, c.b); }
  dome.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  room.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [w, h, place, strength, colour] of PANELS) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(strength), side: THREE.DoubleSide }));
    panel.position.set(...place); panel.lookAt(0, 0, 0); room.add(panel);
  }
  const maker = new THREE.PMREMGenerator(renderer), map = maker.fromScene(room, 0.006).texture;
  maker.dispose(); room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  return map;
}

/** Sets up drawing the same way for the live scenes and for the still pictures. */
export function prepare(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.environment = studio(renderer); scene.environmentIntensity = 0.82;
  const key = shadowLight("#fff8ee", 2.1); key.position.set(2.6, 5, 4.2);
  const rim = new THREE.DirectionalLight("#5f9dff", 2.2); rim.position.set(-4, 1.8, -3.4);
  const fill = new THREE.HemisphereLight("#ffffff", "#8fb2ff", 0.5);
  scene.add(key, rim, fill);
  return { key, fill };
}
export function shadowLight(colour: string, strength: number) {
  const light = new THREE.DirectionalLight(colour, strength), s = light.shadow;
  light.castShadow = true; s.mapSize.set(1024, 1024); s.radius = 5; s.bias = -0.0006; s.normalBias = 0.02; s.intensity = 0.8;
  Object.assign(s.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 16 });
  return light;
}
