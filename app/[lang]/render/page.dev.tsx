"use client";
// Development only (npm run dev, then open /render): photographs every model of lib/models.ts and saves it to .next/shots.
// Then `python scripts/pictures.py 3d .next/shots` makes the sizes in public/3d.
// One picture is the average of many shots with the lamps moved a little, which gives true soft shadows in every corner.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { build, feels, lives, MODELS, type ModelName } from "@/lib/models";
import type { Mood } from "@/lib/mood";
import { M } from "@/lib/parts";
import { prepare, shadowLight } from "@/lib/studio";

const SHOTS = 72, BIG = 1440;
const pane = new THREE.MeshPhysicalMaterial({ color: "#8dbbff", roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.46, envMapIntensity: 1.6, depthWrite: false });
export default function Render() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shots, setShots] = useState<[string, string][]>([]);
  useEffect(() => {
    let renderer: THREE.WebGLRenderer | undefined, gone = false;
    const begin = setTimeout(async () => { // React runs effects twice in development; only the second run may draw
      const paint = (renderer = new THREE.WebGLRenderer({ canvas: canvas.current!, alpha: true, antialias: true, preserveDrawingBuffer: true }));
      paint.setSize(BIG, BIG, false);
      const scene = new THREE.Scene(), { key, fill } = prepare(paint, scene), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50), gl = paint.getContext();
      fill.intensity = 0.12; scene.environmentIntensity = 0.62; const sky = shadowLight("#dfe9ff", 1.5); scene.add(sky); sky.shadow.radius = key.shadow.radius = 2;
      const asked = new URLSearchParams(location.search), only = asked.get("only")?.split(","), count = Number(asked.get("shots")) || SHOTS, home = key.position.clone();
      if (asked.has("bench")) { // open /render?bench=star,globe: milliseconds a picture takes on this computer, at the size of the home banner
        fill.intensity = 0.5; scene.remove(sky); paint.setSize(700, 520, false); paint.transmissionResolutionScale = 0.6; camera.aspect = 700 / 520; camera.updateProjectionMatrix(); camera.position.z = 8;
        const set = asked.get("bench")!.split(",").map((n, i) => { const m = build(n as ModelName); m.position.x += (i - 1) * 2; scene.add(m); return m; }), dot = new Uint8Array(4), times: number[] = [], skip = asked.get("without") ?? "";
        if (skip.includes("shadow")) paint.shadowMap.enabled = false; if (skip.includes("half")) paint.transmissionResolutionScale = 0.35;
        set.forEach((m) => m.traverse((o) => { if (o instanceof THREE.Mesh) { if (skip.includes("dispersion")) o.material.dispersion = 0; if (skip.includes("rainbow")) o.material.iridescence = 0; if (skip.includes("glass")) o.material.transmission = 0; } }));
        for (let i = 0; i < 90; i++) { const from = performance.now(); set.forEach((m) => (m.rotation.y += 0.03)); paint.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); times.push(performance.now() - from); }
        times.sort((a, b) => a - b); setShots([[`bench ${times[45].toFixed(1)} ms, slow ones ${times[85].toFixed(1)} ms`, "/3d/star.webp"]]); return;
      }
      if (asked.has("spin")) { // open /render?spin=crown: sixty pictures of a sixth of a turn to the right, then `python scripts/pictures.py turning .next/shots crown`
        const name = asked.get("spin")!, model = build(name as ModelName), holder = new THREE.Group().add(model), lean = model.quaternion.clone(), by = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); scene.remove(sky); fill.intensity = 0.5; scene.environmentIntensity = 0.82; scene.add(holder); paint.setSize(400, 400, false);
        const size = new THREE.Box3().setFromObject(holder), r = size.getSize(new THREE.Vector3()); holder.position.sub(size.getCenter(new THREE.Vector3())); camera.position.set(0, 0, (Math.max(r.x, r.y) / 2 / Math.tan((12 * Math.PI) / 180)) * 1.1 + r.z / 2);
        for (let i = 0; i < 60; i++) { model.quaternion.copy(lean).multiply(by.setFromAxisAngle(up, ((i / 60) * Math.PI) / 3)); paint.render(scene, camera); paint.render(scene, camera); await fetch("/render/save", { method: "POST", body: JSON.stringify({ name: `${name}turn${String(i).padStart(2, "0")}`, data: canvas.current!.toDataURL("image/png") }) }); }
        document.title = "ready"; return;
      }
      const moods = asked.get("mood")?.split(","), list: [ModelName, string?][] = moods ? moods.map((m) => [asked.has("girl") ? "robotGirl" : "robot", m]) : (Object.keys(MODELS) as ModelName[]).filter((n) => !only || only.includes(n)).map((n) => [n]);
      for (const [name, mood] of list) { // open /render?look&shots=4&mood=happy,think:0.8 to see the feelings of the robot; the number opens its mouth
        if (gone) return;
        const place = /^[ABC][12]$/.test(name), model = build(name), holder = new THREE.Group().add(model); scene.add(holder);
        model.traverse((o) => { if (o instanceof THREE.Mesh && o.material === M.glass) o.material = pane; }); // a picture has nothing behind it that real glass could bend
        const title = name + (mood ?? "").replace(/\W/g, "");
        const [feeling, open] = (mood ?? String(model.userData.start ?? "hello")).split(":"), face = feels(model); face?.mood(feeling as Mood); face?.talk(Number(open) || 0, feeling === "wow" ? 1 : 0); if (face) for (let i = 0; i < 90; i++) lives(model).forEach((move) => move(i * 0.032)); // let it settle
        const hidden: THREE.Object3D[] = []; model.traverse((o) => { if (!o.visible) hidden.push(o); }); hidden.forEach((o) => o.removeFromParent()); // what is not seen must not push the picture aside.set(0.32, -0.45, 0);
        const size = new THREE.Box3().setFromObject(holder), centre = size.getCenter(new THREE.Vector3()), r = size.getSize(new THREE.Vector3());
        holder.position.sub(centre); camera.position.set(0, 0, (Math.max(r.x, r.y) / 2 / Math.tan((12 * Math.PI) / 180)) * 1.06 + r.z / (place ? 5 : 2));
        const sum = new Float32Array(BIG * BIG * 4), one = new Uint8Array(BIG * BIG * 4);
        for (let i = 0; i < count; i++) {
          const a = i * 2.399963, wide = Math.sqrt((i + 0.5) / count); // spread evenly like the seeds of a sunflower
          key.position.set(home.x + Math.cos(a) * wide * 1.1, home.y + Math.sin(a) * wide * 1.1, home.z);
          const up = 1 - ((i * 0.618034) % 1) * 0.92, flat = Math.sqrt(1 - up * up); sky.position.set(Math.cos(a) * flat * 7, up * 7, Math.sin(a) * flat * 7 + 1.5);
          camera.setViewOffset(BIG, BIG, ((i * 0.7549) % 1) - 0.5, ((i * 0.5698) % 1) - 0.5, BIG, BIG);
          paint.render(scene, camera); gl.readPixels(0, 0, BIG, BIG, gl.RGBA, gl.UNSIGNED_BYTE, one);
          for (let k = 0; k < sum.length; k++) sum[k] += one[k];
        }
        const image = new ImageData(BIG, BIG); // rows come bottom first and with colour already multiplied by alpha
        for (let y = 0; y < BIG; y++) for (let x = 0; x < BIG; x++) {
          const from = ((BIG - 1 - y) * BIG + x) * 4, to = (y * BIG + x) * 4, alpha = sum[from + 3] / count;
          if (alpha > 0) { for (let k = 0; k < 3; k++) image.data[to + k] = Math.min(255, (sum[from + k] / count / alpha) * 255); image.data[to + 3] = alpha; }
        }
        const full = document.createElement("canvas"); full.width = full.height = BIG; full.getContext("2d")!.putImageData(image, 0, 0);
        const look = asked.has("look"), data = full.toDataURL("image/png"); // open /render?look to try without replacing anything
        await fetch("/render/save", { method: "POST", body: JSON.stringify({ name: title, data, look: look || !!mood }) });
        setShots((s) => [...s, [title, data]]); scene.remove(holder); await new Promise((next) => setTimeout(next));
      }
      document.title = "ready";
    });
    return () => { gone = true; clearTimeout(begin); renderer?.dispose(); };
  }, []);
  return <><canvas ref={canvas} className="hidden" /><ul className="grid grid-cols-3 gap-2 lg:grid-cols-4">{shots.map(([n, d]) => <li key={n} className="tile text-center"><img src={d} alt="" />{n}</li>)}</ul></>;
}
