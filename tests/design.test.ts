import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { pictures } from "../content/pictures.ts";
import { topics } from "../content/topics.ts";
import { picFile } from "../lib/art.ts";

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
const code = [...walk("app"), ...walk("components")].filter((f) => f.endsWith(".tsx")).map((f) => [f, readFileSync(f, "utf8")] as const);
test("every word and topic has its 3D picture file", () => {
  const lost = [...topics, ...pictures].flatMap((g) => [...("icon" in g ? [g.icon as string] : []), ...g.words.map((w) => w.icon)]).filter((i) => !existsSync(`public/emoji/${picFile(i)}`));
  assert.deepEqual(lost, []);
});
test("every model of the site has a still picture", () => {
  const models = [...readFileSync("lib/models.ts", "utf8").matchAll(/^ {2}([A-Za-z0-9]+): \(\) =>/gm)].map((m) => m[1]);
  assert.ok(models.length > 20); assert.deepEqual(models.filter((m) => !existsSync(`public/3d/${m}.webp`)), []);
});
test("every icon that the pages name is in the icon sheet", () => {
  const sheet = new Set([...readFileSync("public/icons.svg", "utf8").matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
  const used = code.flatMap(([f, s]) => [...s.matchAll(/<Icon name="([^"]+)"|icon[:=] ?"([^"]+)"|row\("([^"]+)"/g)].map((m) => [f, m[1] ?? m[2] ?? m[3]]));
  assert.ok(used.length > 40); assert.deepEqual(used.filter(([, n]) => !sheet.has(n)), []);
});
test("no emoji is drawn as text in the interface", () => {
  assert.deepEqual(code.filter(([, s]) => /\p{Emoji_Presentation}|[★☆✦❏✕●⚙]/u.test(s)).map(([f]) => f), []);
});
