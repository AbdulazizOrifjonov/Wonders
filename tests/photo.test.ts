import assert from "node:assert/strict";
import test from "node:test";
import { inside, square } from "../lib/photo.ts";
test("the round window is always full of the picture", () => {
  for (const [w, h] of [[400, 400], [1200, 900], [900, 3000], [64, 4000]]) for (const zoom of [0, 1, 1.7, 9]) for (const x of [-9, 0, 0.2, 9]) for (const y of [-9, 0, 9]) {
    const s = square(w, h, { zoom, x, y }); assert.ok(s.left >= -1e-6 && s.top >= -1e-6 && s.left + s.size <= w + 1e-6 && s.top + s.size <= h + 1e-6, JSON.stringify([w, h, zoom, x, y, s]));
  }
  assert.deepEqual(square(1200, 900, { zoom: 1, x: 0, y: 0 }), { size: 900, left: 150, top: 0 }); assert.deepEqual(square(1200, 900, { zoom: 3, x: 0, y: 0 }), { size: 300, left: 450, top: 300 });
  assert.ok(Math.abs(square(1200, 900, { zoom: 1, x: 1, y: 0 }).left) < 1e-6, "moved to the right, the left edge shows"); assert.deepEqual(inside(500, 500, { zoom: 1, x: 3, y: -3 }), { zoom: 1, x: 0, y: 0 });
});
