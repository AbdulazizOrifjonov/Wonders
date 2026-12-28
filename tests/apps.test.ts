import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import config from "../next.config.ts";
import { ways } from "../content/install.ts";

const java = readFileSync("apps/android/src/uz/wonders/app/MainActivity.java", "utf8"), windows = readFileSync("apps/windows/Wonders.cs", "utf8"), HOST = "wonders-sigma.vercel.app";

test("the files on the install page exist, are what they say and weigh what is written", () => {
  const files = Object.values(ways).filter((w) => w.file); assert.deepEqual(files.map((w) => w.name), ["Android"], "no program for Windows on the page: Chrome blocks what has no paid signature"); assert.equal(readFileSync("public/app/Wonders-Setup.exe").toString("latin1", 0, 2), "MZ", "who has the program already renews it from here");
  for (const w of files) {
    const path = `public${w.file}`, bytes = statSync(path).size, [, n, unit] = /^([\d.]+) (KB|MB)$/.exec(w.size![2])!; const said = Number(n) * (unit === "MB" ? 1024 ** 2 : 1024);
    assert.ok(Math.abs(bytes - said) < said * 0.08, `${path} is ${bytes} bytes, the page says ${w.size![2]}`);
    assert.equal(readFileSync(path).toString("latin1", 0, 2), path.endsWith(".apk") ? "PK" : "MZ");
  }
});
test("every step has its icon and its three languages", () => {
  const icons = readFileSync("public/icons.svg", "utf8");
  for (const w of Object.values(ways)) { assert.ok(w.steps.length >= 3); assert.equal(new Set(w.steps.map((s) => s.icon)).size, w.steps.length); for (const s of w.steps) assert.ok(icons.includes(`id="${s.icon}"`), s.icon); for (const t of [w.note, ...w.steps.map((s) => s.text)]) { assert.equal(new Set(t).size, 3); assert.match(t[1], /[а-я]/); assert.doesNotMatch(t[2], /[а-я]/i); } }
});
test("both apps open this site and nothing else inside, and tell it who they are", () => {
  for (const code of [java, windows]) { assert.ok(code.includes(`"${HOST}"`)); assert.match(code, /" WondersApp\/"/); }
  assert.ok(readFileSync("apps/android/AndroidManifest.xml", "utf8").includes(`android:host="${HOST}"`)); assert.match(readFileSync("lib/phone.ts", "utf8"), / WondersApp\\\//);
});
test("the page and the Android app agree on what the page may ask of the phone", () => {
  const asked = [.../(\w+)\??\([^)]*\): (?:void|string|boolean)/g[Symbol.matchAll](/type Phone = \{([^}]+)\}/.exec(readFileSync("lib/phone.ts", "utf8"))![1])].map((m) => m[1]).sort(), given = [...java.matchAll(/@JavascriptInterface public (?:void|String|boolean) (\w+)\(/g)].map((m) => m[1]).sort();
  assert.deepEqual(asked, given); assert.match(java, /addJavascriptInterface\(new Phone\(\), "WondersPhone"\)/);
});
test("the site trusts exactly the app that is signed with the project's key", () => {
  const [{ target }] = JSON.parse(readFileSync("public/.well-known/assetlinks.json", "utf8")); assert.equal(target.package_name, "uz.wonders.app"); assert.equal(target.sha256_cert_fingerprints.length, 1); assert.match(target.sha256_cert_fingerprints[0], /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});
test("the key and its password never get into git", () => {
  assert.match(readFileSync(".gitignore", "utf8"), /^\/data\/android\r?$/m);
});
test("an app file is served as a file to save, always the newest one", async () => {
  const all = await config.headers!(); for (const file of ["/app/Wonders.apk", "/app/Wonders-Setup.exe"]) { const h = Object.fromEntries(all.find((x) => x.source === file)!.headers.map((x) => [x.key, x.value])); assert.match(h["Content-Disposition"], /^attachment/); assert.match(h["Cache-Control"], /must-revalidate/); assert.match(h["Content-Type"], /android\.package|portable-executable/); }
  assert.match(readFileSync("public/sw.js", "utf8"), /"navigate" && !u\.pathname\.startsWith\("\/app\/"\)/); // a download is none of the worker's business
});
test("the page is there and the menu leads to it", () => { assert.ok(existsSync("app/[lang]/install/page.tsx")); assert.ok(readFileSync("components/Profile.tsx", "utf8").includes('["/install", "download-simple"')); });
