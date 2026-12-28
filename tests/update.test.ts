import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RELEASE } from "../content/release.ts";

const read = (f: string) => readFileSync(f, "utf8");
test("what a version brings is told in every language, briefly", () => {
  const { uz, ru, en } = RELEASE; assert.ok(uz.length && uz.length <= 5); assert.deepEqual([ru.length, en.length], [uz.length, uz.length]); for (const x of [...uz, ...ru, ...en]) { assert.ok(x.length < 130, x); assert.ok(!/[\u2013\u2014]/.test(x), x); }
});
test("every build has its moment, in the pages and beside them", () => {
  assert.match(JSON.parse(read("package.json")).scripts.prebuild, /scripts\/version\.ts/); assert.match(read("app/[lang]/layout.tsx"), /data-built=\{process\.env\.BUILT\}/); assert.match(read("next.config.ts"), /public\/version\.json/); assert.match(read(".gitignore"), /^\/public\/version\.json$/m);
});
test("the profile has the button, and the menu the red point", () => {
  const p = read("components/Profile.tsx"); assert.ok(p.indexOf("<UpdateRow") > p.indexOf("{rows.map(row)}") && p.indexOf("{after.map(row)}") > p.indexOf("<UpdateRow")); assert.match(p, /<UpdateCard/); assert.match(read("components/Nav.tsx"), /\(dot \|\| due \|\| unread\) && href === "\/profile" && <Dot/);
});
