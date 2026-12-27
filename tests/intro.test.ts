// The opening: the page and both apps show the same star, and the script of the page runs behind any other.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { android, TIMES, windows } from "../apps/opening.mjs";
import { INTRO } from "../lib/intro.ts";
import { NEWEST, newApp, oldApp } from "../lib/phone.ts";
import { corners, FACETS, LETTER, RIM } from "../lib/star.ts";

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
test("the 3D sign is built from the numbers and colours of the icon, and no object carries another star of its own", () => {
  const parts = readFileSync("lib/parts.ts", "utf8"), models = readFileSync("lib/models.ts", "utf8"); assert.match(parts, /import \{ COLOUR, corners, DISC, FACETS, LETTER, RIM \} from "\.\/star"/); assert.match(parts, /toneMapped: false/);
  assert.match(models, /star: \(\) => all\(sign\(/); assert.doesNotMatch(parts + models, /badge|letterW/); assert.equal(models.split("sign(").length - 1, 6);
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
test("a browser that cannot draw the site is told what to renew, in words it can read; a good one hears nothing", async () => {
  const { old } = await import("../lib/old.ts"), { runInNewContext } = await import("node:vm");
  type El = { tag: string; kids: El[]; text: string; href?: string; id?: string; style: { cssText: string }; onclick?: () => void; parentNode?: El; appendChild(k: El): void; removeChild(k: El): void };
  const el = (tag: string, text = ""): El => ({ tag, text, kids: [], style: { cssText: "" }, appendChild(k) { k.parentNode = this; this.kids.push(k); }, removeChild(k) { this.kids = this.kids.filter((x) => x !== k); } }), words = (e: El): string => e.text + e.kids.map(words).join(" ");
  const run = (userAgent: string, good: boolean, kept: Record<string, string> = {}, l: "uz" | "ru" | "en" = "uz") => { const root = el("html"), CSS = { supports: () => good }, window = { CSS, sessionStorage: kept, ...(good && { CSSLayerBlockRule: 1 }) }; runInNewContext(old(l), { window, CSS, sessionStorage: kept, navigator: { userAgent }, document: { documentElement: root, createElement: (x: string) => el(x), createTextNode: (x: string) => el("#", x) } }); return root; };
  const link = (e: El): string | undefined => e.kids[0]?.kids.find((k) => k.tag === "a")?.href, APP = "Mozilla/5.0 (Linux; Android 12; Pixel; wv) Chrome/91.0 Mobile WondersApp/1.2";
  assert.equal(run(APP, true).kids.length, 0); assert.match(words(run(APP, false)), /Android System WebView eskirgan/); assert.match(link(run(APP, false))!, /id=com\.google\.android\.webview$/);
  assert.match(link(run(APP.replace("12", "9"), false))!, /id=com\.android\.chrome$/); assert.match(link(run("Mozilla/5.0 (Linux; Android 12) Chrome/91.0 Mobile", false))!, /id=com\.android\.chrome$/); assert.equal(link(run("Mozilla/5.0 (iPhone; CPU iPhone OS 14_4)", false)), undefined); assert.match(words(run("iPhone", false, {}, "ru")), /браузер устарел/);
  const kept: Record<string, string> = {}, root = run(APP, false, kept); root.kids[0].kids.at(-1)!.onclick!(); assert.equal(root.kids.length, 0); assert.equal(run(APP, false, kept).kids.length, 0, "\"open it anyway\" is remembered");
  for (const l of ["uz", "ru", "en"] as const) assert.doesNotMatch(old(l).replace(/"(?:[^"\\]|\\.)*"/g, ""), /=>|`|\b(let|const|class)\b|\?\.|\?\?|\.\.\.|catch\s*\{/, "old browsers read this");
});
