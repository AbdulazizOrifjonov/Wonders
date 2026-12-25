import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import manifest from "../app/manifest.ts";

const size = (file: string) => { const b = readFileSync(file); assert.equal(b.toString("latin1", 1, 4), "PNG", file); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
test("a phone gets everything it needs to install the app, and the app takes the whole screen", () => {
  const m = manifest(); assert.ok(m.name && m.short_name && m.start_url === "/" && m.scope === "/");
  assert.deepEqual([m.display, m.display_override], ["fullscreen", ["fullscreen", "standalone"]]);
  for (const purpose of ["any", "maskable"]) for (const wide of ["192x192", "512x512"]) assert.ok(m.icons!.some((i) => i.purpose === purpose && i.sizes === wide), `${purpose} ${wide}`);
  for (const i of m.icons!) assert.equal(size(`public${i.src.split("?")[0]}`), i.sizes);
  for (const s of m.shortcuts!) assert.ok(existsSync(`app/[lang]${s.url}/page.tsx`), s.url);
  assert.equal(size("public/app/apple-180.png"), "180x180");
});
test("what the offline page needs is really there", () => {
  const worker = readFileSync("public/sw.js", "utf8"), files = [...worker.matchAll(/"(\/app\/[^"]+)"/g)].map((x) => x[1]);
  assert.equal(files.length, 2); for (const f of files) assert.ok(existsSync(`public${f.split("?")[0]}`), f); // one missing file and the browser refuses the whole worker
  const page = readFileSync("public/app/offline.html", "utf8"); for (const [, src] of page.matchAll(/src="([^"]+)"/g)) assert.ok(files.includes(src), src);
});
test("every icon the install steps use is in the set", () => {
  const icons = readFileSync("public/icons.svg", "utf8"); for (const name of ["share", "plus", "check", "download-simple", "copy", "paper-plane-tilt", "x"]) assert.ok(icons.includes(`id="${name}"`), name);
});
