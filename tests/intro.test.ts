// The opening: the page and both apps show the same star, and the script of the page runs behind any other.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { android, corners, TIMES, windows } from "../apps/opening.mjs";
import { INTRO } from "../lib/intro.ts";
import { NEWEST, newApp, oldApp } from "../lib/phone.ts";
import { FACETS, LETTER, RIM } from "../lib/star.ts";

function page(agent: string, path = "/", kept: Record<string, string> = {}) {
  const e = { hidden: true, innerHTML: "", textContent: "", onclick: null as null | (() => void), addEventListener() {} }; let ended = 0;
  runInNewContext(`addEventListener("x",()=>{})${INTRO}`, { document: { getElementById: () => e }, navigator: { userAgent: agent }, sessionStorage: kept, matchMedia: () => ({ matches: false }), location: { pathname: path }, setTimeout() {}, addEventListener() {}, dispatchEvent: () => ended++, Event });
  return { e, ended: () => ended };
}
test("the opening plays on the first page of a visit, in an older app everywhere, and not twice", () => {
  const { e, ended } = page("Chrome"); assert.equal(e.hidden, false); assert.equal(e.innerHTML.match(/<i /g)?.length, 16); e.onclick?.(); assert.equal(e.hidden, true); assert.equal(ended(), 1);
  assert.equal(page("Chrome", "/tutor").e.hidden, true); assert.equal(page("Chrome", "/", { intro: "1" }).e.hidden, true);
  assert.equal(page("Chrome WondersApp/1.1", "/tutor").e.hidden, false); assert.equal(page("Chrome WondersApp/1.2").e.hidden, true, "it has just shown its own");
});
test("the apps draw the star of the site", () => {
  assert.equal(corners(RIM).length, 16); assert.deepEqual(corners(LETTER)[1], [19.599999999999998, 19.8]); assert.ok(corners(LETTER).every(([x, y]) => x > 15 && x < 33 && y > 18 && y < 30));
  const files = android(320), star = files["drawable/star.xml"], move = files["drawable/opening.xml"], names = [...star.matchAll(/android:name="(\w+)"/g)].map((m) => m[1]);
  for (const f of FACETS) assert.ok(star.includes(f.d) && star.includes(f.fill)); assert.deepEqual([...move.matchAll(/<target android:name="(\w+)"/g)].map((m) => m[1]).sort(), names.sort(), "every part moves, and nothing else is named");
  for (const [, long, wait] of move.matchAll(/duration="(\d+)" android:startOffset="(\d+)"/g)) assert.ok(+long + +wait <= TIMES.done * 1000, "the page waits until every part stands");
  assert.equal(windows().match(/new PointF\[\]/g)?.length, 18);
});
test("no app shows a turning wheel under its star", () => {
  assert.ok(!readFileSync("apps/android/src/uz/wonders/app/MainActivity.java", "utf8").includes("ProgressBar")); const version = (file: string, r: RegExp) => r.exec(readFileSync(file, "utf8"))?.[1];
  assert.equal(version("apps/android/build.mjs", /VERSION = [^,]*"([\d.]+)"/), NEWEST); assert.equal(NEWEST, version("apps/windows/Wonders.cs", /Version = "([\d.]+)"/));
});
test("an app from before 1.3 is offered the new file, by an address that Android does not lead back into the app, and a newer one is left in peace", () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, "navigator"), as = (userAgent: string) => Object.defineProperty(globalThis, "navigator", { value: { userAgent }, configurable: true }); (globalThis as { location?: unknown }).location = { host: "wonders.example" };
  try {
    as("Android WondersApp/1.1"); assert.ok(oldApp()); assert.equal(newApp("/app/Wonders.apk"), "https://raw.githubusercontent.com/AbdulazizOrifjonov/Wonders/main/public/app/Wonders.apk"); as("Android WondersApp/1.2"); assert.ok(oldApp()); as("Windows WondersApp/1.0"); assert.ok(oldApp()); assert.equal(newApp("/app/Wonders-Setup.exe"), "/app/Wonders-Setup.exe");
    for (const agent of ["Android WondersApp/1.3", "Android WondersApp/1.10", "Windows WondersApp/2.0", "Android Chrome"]) { as(agent); assert.equal(oldApp(), false, agent); }
  } finally { if (was) Object.defineProperty(globalThis, "navigator", was); }
});
