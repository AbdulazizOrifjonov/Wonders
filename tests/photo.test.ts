import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inside, square, visible } from "../lib/photo.ts";
test("the round window is always full of the picture", () => {
  for (const [w, h] of [[400, 400], [1200, 900], [900, 3000], [64, 4000]]) for (const zoom of [0, 1, 1.7, 9]) for (const x of [-9, 0, 0.2, 9]) for (const y of [-9, 0, 9]) {
    const s = square(w, h, { zoom, x, y }); assert.ok(s.left >= -1e-6 && s.top >= -1e-6 && s.left + s.size <= w + 1e-6 && s.top + s.size <= h + 1e-6, JSON.stringify([w, h, zoom, x, y, s]));
  }
  assert.deepEqual(square(1200, 900, { zoom: 1, x: 0, y: 0 }), { size: 900, left: 150, top: 0 }); assert.deepEqual(square(1200, 900, { zoom: 3, x: 0, y: 0 }), { size: 300, left: 450, top: 300 });
  assert.ok(Math.abs(square(1200, 900, { zoom: 1, x: 1, y: 0 }).left) < 1e-6, "moved to the right, the left edge shows"); assert.deepEqual(inside(500, 500, { zoom: 1, x: 3, y: -3 }), { zoom: 1, x: 0, y: 0 });
});
test("a picture from the camera holds exactly what the full screen showed", () => {
  assert.deepEqual(visible(1080, 1920, 1080, 1920), { left: 0, top: 0, width: 1080, height: 1920 }); assert.deepEqual(visible(1920, 1080, 960, 1080), { left: 480, top: 0, width: 960, height: 1080 }); assert.deepEqual(visible(1000, 2000, 500, 500), { left: 0, top: 500, width: 1000, height: 1000 });
  for (const [vw, vh] of [[1440, 2560], [1920, 1080], [480, 640]]) for (const [w, h] of [[412, 915], [915, 412], [1366, 768]]) { const v = visible(vw, vh, w, h); assert.ok(v.left >= 0 && v.top >= 0 && v.left + v.width <= vw && v.top + v.height <= vh && v.width > 0, JSON.stringify([vw, vh, w, h, v])); assert.ok(Math.abs(v.width / v.height - w / h) < 0.01); }
  assert.deepEqual(visible(640, 480, 0, 0), { left: 0, top: 0, width: 640, height: 480 }, "nothing measured yet: the whole picture");
});
test("nothing that is drawn over the camera takes the press of its buttons", () => {
  const camera = readFileSync("components/Camera.tsx", "utf8"), css = readFileSync("app/globals.css", "utf8"); // the frame once lay over the shutter, and no picture could be taken
  for (const name of ["camera-frame", "flash"]) assert.match(css.match(new RegExp(`^\\.${name} \\{.*$`, "m"))![0], /pointer-events: none/, name);
  assert.match(camera, /<dialog/); assert.match(camera, /showModal\(\)/); assert.match(camera, /h-dvh/);
});
