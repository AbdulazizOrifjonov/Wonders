import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { everydayWords } from "../lib/dictionary.ts";
import { fill, quick } from "../lib/quick.ts";

test("the search inside the browser finds everyday words in three languages at once", () => {
  assert.deepEqual(quick("kitob"), [], "nothing before the list has come");
  fill(everydayWords(false));
  for (const [q, word] of [["book", "book"], ["kitob", "book"], ["книга", "book"], ["китоб", "book"], ["o\u2018qimoq", "read"], ["вода", "water"]]) assert.ok(quick(q).slice(0, 5).some((h) => h.word === word), `${q}: ${quick(q).slice(0, 5).map((h) => h.word)}`);
  assert.equal(quick("book")[0].word, "book"); assert.ok(quick("beaut").some((h) => h.word === "beautiful")); assert.ok(quick("a").length <= 12);
  assert.ok(quick("book")[0].uz.includes("kitob") && quick("book")[0].id > 0); assert.ok(quick("kitob", "uz").every((h) => h.lang === "uz"));
  for (const q of ["", " ", "|", "zzqqxx", "\t"]) assert.deepEqual(quick(q), [], JSON.stringify(q));
});
test("a letter costs the browser a few milliseconds", () => { const from = performance.now(); for (let i = 0; i < 40; i++) quick(["k", "ki", "kit", "kito"][i % 4]); assert.ok((performance.now() - from) / 40 < 60, `${(performance.now() - from) / 40} ms`); });

// What once made every press wait: pages that ask a far server, 3D on the page's own thread, and page effects that hold the new page back.
test("nothing makes a press of the menu wait", () => {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${dir}/${f.name}`) : [`${dir}/${f.name}`])), read = (dir: string) => walk(dir).filter((f) => /\.tsx?$/.test(f) && !f.includes(".dev.")).map((f) => [f, readFileSync(f, "utf8")] as const);
  for (const [file, text] of read("app/[lang]")) if (!file.includes("[...rest]")) assert.doesNotMatch(text, /next\/headers|force-dynamic|searchParams/, `${file} would be made anew for every visitor`); // [...rest]: addresses that do not exist
  for (const [file, text] of [...read("app/[lang]"), ...read("components")]) { assert.doesNotMatch(text, /ViewTransition/, `${file} holds the new page back`); assert.doesNotMatch(text, /from "three/, `${file} draws 3D on the page's own thread`); }
  assert.match(readFileSync("lib/useStage.ts", "utf8"), /stage\.worker/);
  for (const [file, text] of [...read("app/[lang]"), ...read("components"), ...read("lib")]) assert.doesNotMatch(text, /href=(?:"\/"|\{"\/"\})|href: "\/"|(?:push|replace|prefetch)\("\/"\)/, `${file}: links to the home page lead to /home; a part of "/" comes from Vercel as a whole page, and the app would load anew`);
  for (const [file, text] of read("components")) assert.doesNotMatch(text, /\bnow = Date\.now\(\)/, `${file}: the page was made on another day, so React would draw all of it anew; lib/useNow.ts knows how`);
});

test("the slider shows one object at a time: the old one is gone before the new one comes", () => {
  const stage = readFileSync("lib/stage.ts", "utf8"), near = /const near = (.+?); holder\.visible = near > 0;/.exec(stage)![1], seen = (d: number) => new Function("away", `return ${near}`)(Math.min(1, Math.abs(d))) > 0;
  assert.match(stage, /big \* near \* \(2 - near\)/); for (let at = 0; at <= 3; at += 0.05) assert.ok([0, 1, 2, 3].filter((i) => seen(i - at)).length <= 1, String(at)); for (const i of [0, 1, 2]) assert.ok(seen(i - i)); assert.ok(!seen(1) && !seen(-1));
});
test("the still picture gives way only to a 3D scene that is really on the screen", () => {
  const stage = readFileSync("lib/stage.ts", "utf8"), told = stage.indexOf('say("ready")');
  assert.equal(stage.split('say("ready")').length, 2); // said in one place only
  assert.match(stage.slice(told - 160, told), /SIGNALED/); // the graphics chip has finished the first picture
  assert.doesNotMatch(stage.match(/compileAsync[^\n]*/)![0], /ready/); // a phone may answer here long before anything is drawn
  assert.match(stage, /crawl > 1/); // a device that draws a few pictures a second gets the still one back
});
