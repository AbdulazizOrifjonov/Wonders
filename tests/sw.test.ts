import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

/** public/sw.js on a phone made of a few maps, and a site that can publish a new version, change its language or be out of reach. */
function phone() {
  const site = { build: "A".repeat(21), lang: "uz", online: true, whole: [] as string[], asked: [] as string[], /** requests that still work before the connection breaks */ left: Infinity, /** when its version was made */ made: 1, words: "one", /** where the scripts are: Vercel has a folder more than this computer */ place: "" }, boxes = new Map<string, Map<string, { request: Request; response: Response }>>(), told: unknown[] = [], hears = new Map<string, (e: unknown) => void>();
  const full = (x: string | Request) => new URL(typeof x === "string" ? x : x.url, "https://w.app").href, req = (x: string | Request) => (typeof x === "string" ? new Request(full(x)) : x);
  const fetch = async (x: string | Request, o: RequestInit = {}) => {
    const file = new URL(full(x)).pathname;
    if (/^\/(_next|3d|offline|ocr|emoji)\/|^\/icons\.svg$/.test(file)) {
      if (file.startsWith("/_next") && !file.startsWith(`/_next/static/${site.place}chunks/`)) return new Response("no", { status: 404 }); site.asked.push(file); if (!site.online || site.left-- <= 0) throw new TypeError("no net");
      if (file === "/offline/list.json") return Response.json({ version: site.words, pages: ["/", "/grammar/plurals", "/library", "/grammar"], files: [["/3d/robot.webp", 5, "r1"], ["/icons.svg", 5, "0123456789abcdef"], ...Array.from({ length: 10 }, (_, i) => [`/emoji/${i}.webp`, 2, `e${i}`])], parcels: [["p-1.bin", 30, 12]], camera: [["/ocr/eng.gz", 3, "e1"]], words: { size: 6, pieces: [[`${site.words}-1.bin`, 3], [`${site.words}-2.bin`, 3]], it: {} } });
      const body = file.endsWith("p-1.bin") ? "robotsheetE0E1E2E3E4E5E6E7E8E9" : file.startsWith("/_next") ? `code ${file} "static/${site.place}chunks/deep-${site.build[0]}.js"` : file.startsWith("/3d") ? "robot" : file === "/icons.svg" ? "sheet" : "abc"; return new Response(body);
    }
    if (o.cache !== "no-cache" && !/^\/app\//.test(new URL(full(x)).pathname)) return new Response(`<html lang="old">kept by the browser`); // its own store may still hold the page in another language
    const { pathname: p, searchParams } = new URL(full(x)); site.asked.push(p + (searchParams.has("_rsc") ? " part" : "")); if (o.redirect === "manual") site.whole.push(p); if (!site.online) throw new TypeError("no net");
    if (p === "/word/book") return new Response(`${site.build} word`, { headers: { "x-nextjs-prerender": "1" } });
    if (p === "/none") return new Response("404", { status: 404 });
    return new Response(searchParams.has("_rsc") ? `{"buildId":"${site.build}","of":"${p}"}` : `<html lang="${site.lang}" data-built="${site.made}"><script src="/_next/static/${site.place}chunks/page-${site.build[0]}.js"></script><script>[1,"{\\"b\\":\\"${site.build}\\"}"]</script>${p}`, { headers: { "x-nextjs-prerender": "1" } });
  };
  const box = (name: string) => { const all = boxes.get(name) ?? boxes.set(name, new Map()).get(name)!; const put = async (x: string | Request, response: Response) => void all.set(full(x), { request: req(x), response }); return { put, match: async (x: string | Request) => all.get(full(x))?.response.clone(), delete: async (x: string) => all.delete(full(x)), keys: async () => [...all.values()].map((v) => v.request), addAll: async (list: string[]) => { for (const f of list) await put(f, await fetch(f)); } }; };
  const caches = { open: async (n: string) => box(n), keys: async () => [...boxes.keys()], delete: async (n: string) => boxes.delete(n), has: async (n: string) => boxes.has(n), match: async (x: string) => { for (const n of boxes.keys()) { const r = await box(n).match(x); if (r) return r; } } };
  const self = { addEventListener: (name: string, f: (e: unknown) => void) => hears.set(name, f), skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [{ postMessage: (m: unknown) => told.push(m) }] }, location: new URL("https://w.app/sw.js") };
  runInContext(readFileSync("public/sw.js", "utf8"), createContext({ self, caches, fetch, location: self.location, URL, Request: class extends Request { constructor(x: string | Request, o?: RequestInit) { super(typeof x === "string" ? full(x) : x, o); } }, Response, setTimeout: (f: () => void) => setTimeout(f, 0), console: { ...console, warn() {} }, AbortController, AbortSignal, DOMException }));
  const send = async (name: string, extra: object = {}) => { let answer: Promise<Response> | undefined; const waits: Promise<unknown>[] = []; hears.get(name)!({ ...extra, respondWith: (r: Promise<Response>) => (answer = Promise.resolve(r)), waitUntil: (w: Promise<unknown>) => waits.push(w) }); const r = await answer; for (let i = 0; i < waits.length; i++) await waits[i]; return r; };
  const open = async (path: string) => (await send("fetch", { request: Object.defineProperty(new Request(full(path)), "mode", { value: "navigate" }) }))!.text();
  const part = async (path: string) => { const r = await send("fetch", { request: new Request(full(`${path}?_rsc=x1`), { headers: { "next-router-segment-prefetch": "/_tree", "next-router-prefetch": "1" } }) }); return r ? r.text() : null; };
  const keep = (x: string) => send("message", { data: { keep: x } }), file = async (path: string) => { const r = await send("fetch", { request: new Request(full(path)) }); return r && r.text(); }, state = () => (told.filter((x) => typeof x === "object").at(-1) as { keep: { state: string; done: number; all: number; camera: boolean } } | undefined)?.keep;
  return { site, boxes, caches, told, send, open, part, keep, file, state, fresh: () => send("message", { data: "fresh" }), start: async () => { await send("install"); await send("activate"); } };
}
const asks = async (p: ReturnType<typeof phone>, act: () => Promise<unknown>) => { p.site.asked.length = 0; await act(); return p.site.asked.slice(); };

test("after the first visit the app opens, and its sections answer, without the network", async () => {
  const p = phone(); await p.start(); await p.fresh(); await p.part("/search"); // the first visit
  assert.deepEqual(await asks(p, async () => { assert.match(await p.open("/"), /\/$/); assert.match(await p.open("/search?q=book"), /\/search$/); assert.match((await p.part("/search"))!, /\/search/); }), []);
});
test("a new version comes as a whole: the open app stays in its own one, the next opening is wholly new", async () => {
  const p = phone(); await p.start(); await p.fresh(); await p.part("/search"); p.site.build = "B".repeat(21);
  assert.match(await p.open("/"), /AAA/); assert.deepEqual(p.told, []);
  assert.match((await p.part("/topics"))!, /BBB/); // not kept yet, so it comes from the net and must not get into the old box
  await p.fresh(); assert.deepEqual(p.told, ["new"]); assert.match((await p.part("/search"))!, /AAA/);
  const asked = await asks(p, async () => { assert.match(await p.open("/"), /BBB/); assert.match((await p.part("/search"))!, /BBB/); }); assert.deepEqual(asked, []);
  assert.equal([...p.boxes.keys()].filter((n) => n.includes(" ")).length, 1, "the old version is thrown away");
});
test("a version that changes while it is being fetched is not kept by halves", async () => {
  const p = phone(); await p.start(); const real = p.site.asked.push.bind(p.site.asked); let n = 0; p.site.asked.push = (...x: string[]) => { if (x[0] === "/library" && !n++) p.site.build = "C".repeat(21); return real(...x); };
  await p.fresh(); assert.equal([...p.boxes.keys()].filter((k) => k.includes(" ")).length, 0); await p.fresh(); assert.match(await p.open("/library"), /CCC/);
});
test("another language is shown at once, and nothing of the old one stays", async () => {
  const p = phone(); await p.start(); await p.fresh(); p.site.lang = "ru"; for (const k of await p.caches.keys()) await p.caches.delete(k); // lib/look.ts: forget()
  assert.match(await p.open("/"), /lang="ru"/); assert.deepEqual(p.site.whole, ["/"], "a page that sends the visitor on must be left to the browser"); await p.fresh(); assert.match(await p.open("/search"), /lang="ru"/); assert.deepEqual(p.told, []);
});
test("without the net: a kept page, else the page that says so; words and mistakes are never kept", async () => {
  const p = phone(); await p.start(); await p.fresh(); await p.open("/word/book"); await p.open("/none"); await p.open("/settings"); await p.part("/word/book"); p.site.online = false;
  assert.match(await p.open("/library"), /\/library$/); assert.match(await p.open("/settings"), /\/settings$/); for (const x of ["/word/book", "/none", "/topics"]) assert.match(await p.open(x), /offline\.html$/, x);
});
test("the app leaves everything else to the browser", async () => {
  const p = phone(); await p.start(); await p.fresh(); for (const x of ["/api/search?q=a", "/offline/one-1.bin", "/app/wonders.apk"]) assert.equal(await p.send("fetch", { request: new Request(`https://w.app${x}`) }), undefined, x);
  assert.equal(await p.send("fetch", { request: new Request("https://w.app/api/tutor", { method: "POST", body: "x" }) }), undefined);
  for (const [, page] of readFileSync("public/sw.js", "utf8").match(/MAIN = \[([^\]]+)/)![1].matchAll(/"([^"]+)"/g)) assert.ok(existsSync(`app/[lang]${page === "/" ? "" : page}/page.tsx`), page);
});
test("everybody can go to every page without internet, without asking for anything", async () => {
  const p = phone(); await p.start(); await p.fresh(); assert.ok(!p.told.length, "nothing is said about it"); await p.file("/emoji/640/3.webp"); p.site.online = false;
  assert.match(await p.open("/grammar"), /\/grammar$/, "not one of the main sections"); for (const x of ["page-A", "deep-A"]) assert.match((await p.file(`/_next/static/chunks/${x}.js`))!, /code/, x);
  assert.equal(await p.file("/3d/robot.webp"), "robot"); assert.equal(await p.file("/3d/640/robot.webp"), "robot", "another size of the same picture"); assert.equal(await p.file("/emoji/3.webp"), "abc", "a picture that was seen once"); await assert.rejects(p.file("/emoji/4.webp"));
  for (const x of ["/offline/one-1.bin", "/emoji/5.webp"]) assert.ok(!p.site.asked.includes(x), `${x} is only for those who ask`); assert.equal(await p.open("/word/book").then((x) => /offline\.html$/.test(x)), true);
});
test("the sections come before what lies inside them, for the net may go at any moment", async () => {
  const p = phone(); await p.start(); await p.fresh(); const at = (x: string) => p.site.asked.indexOf(x); assert.ok(at("/grammar") >= 0 && at("/grammar") < at("/grammar/plurals"), p.site.asked.join(" "));
});
test("a picture drawn anew is never hidden by the one a device kept before; without internet the kept one still shows", async () => {
  const p = phone(); await p.start(); const box = p.caches.open ? await p.caches.open("pocket-1") : null; assert.ok(box); await box.put("/3d/robot.webp", new Response("older robot"));
  assert.equal(await p.file("/3d/robot.webp?v=9"), "robot", "the page asks for a newer one"); assert.equal(await p.file("/3d/robot.webp?v=9"), "robot"); const asked = await asks(p, () => p.file("/3d/robot.webp?v=9")); assert.deepEqual(asked, [], "once is enough");
  await box.put("/3d/robot.webp", new Response("older robot")); p.site.online = false; assert.equal(await p.file("/3d/robot.webp?v=9"), "older robot");
});
test("a new icon shows on a device that keeps an older sheet of icons, and is asked for once", async () => {
  const p = phone(); await p.start(); const box = await p.caches.open("pocket-1"); await box.put("/icons.svg", new Response("older sheet"));
  assert.equal(await p.file("/icons.svg?v=01234567"), "sheet"); assert.deepEqual(await asks(p, () => p.file("/icons.svg?v=01234567")), [], "once is enough");
  await box.put("/icons.svg", new Response("older sheet")); p.site.online = false; assert.equal(await p.file("/icons.svg?v=01234567"), "older sheet", "without internet the older one is better than none");
  const q = phone(); await q.start(); await q.keep("all"); assert.deepEqual(await asks(q, () => q.file("/icons.svg?v=01234567")), [], "what was gathered for the time without internet is known by the same version");
});
test("a new version is there as soon as its main sections work; until all of it is here the one before stays for the time without internet", async () => {
  const p = phone(); await p.start(); await p.fresh(); p.site.build = "B".repeat(21); p.site.left = 2; await p.fresh(); assert.deepEqual(p.told, ["new"], "its scripts are here, the rest is not"); // then the net is gone
  p.site.online = false; assert.match(await p.open("/library"), /BBB/); assert.match(await p.open("/grammar"), /AAA/, "a page the new one does not have yet"); assert.match((await p.file("/_next/static/chunks/page-A.js"))!, /code/);
  p.site.online = true; p.site.build = "C".repeat(21); p.site.left = 2; await p.fresh(); p.site.online = false; assert.match(await p.open("/library"), /CCC/); assert.match(await p.open("/grammar"), /AAA/, "the last one that was whole"); assert.equal([...p.boxes.keys()].filter((n) => n.includes(" ")).length, 2);
  p.site.online = true; p.site.left = Infinity; await p.fresh(); p.site.online = false; assert.match(await p.open("/grammar"), /CCC/); assert.equal([...p.boxes.keys()].filter((n) => n.includes(" ")).length, 1, "now only the new one"); assert.equal(await p.file("/3d/robot.webp"), "robot");
});
test("a request that is lost once does not hold up the new version", async () => {
  const p = phone(); await p.start(); await p.fresh(); p.site.build = "B".repeat(21); const real = p.site.asked.push.bind(p.site.asked), lost = new Set<string>(); p.site.asked.push = (...x: string[]) => { if (x[0] !== "/" && !lost.has(x[0])) { lost.add(x[0]); throw new TypeError("no net"); } return real(...x); };
  await p.fresh(); assert.ok(lost.size > 5); assert.deepEqual(p.told, ["new"]); p.site.online = false; assert.match(await p.open("/grammar"), /BBB/);
});
test("an app that was only put aside takes the new version when one comes back, but never out of a game or a half-written text", () => {
  const f = readFileSync("components/Fresh.tsx", "utf8"); assert.match(f, /waits && left && Date\.now\(\) - left > AWAY && calm\(\)\) location\.reload\(\)/); for (const x of ["!playing.on", "!location.search", "dialog[open]", "textarea"]) assert.ok(f.includes(x), x);
});
test("the core goes on after a lost connection, and a new version waits until its main sections work", async () => {
  const p = phone(); await p.start(); p.site.left = 2; await p.fresh(); p.site.online = false; assert.match(await p.open("/library"), /\/library$/); assert.match(await p.open("/grammar"), /offline\.html$/);
  p.site.online = true; p.site.left = Infinity; await p.fresh(); p.site.online = false; assert.match(await p.open("/grammar"), /AAA/);
  p.site.online = true; p.site.build = "B".repeat(21); p.site.left = 1; await p.fresh(); assert.deepEqual(p.told, []); p.site.online = false; assert.match(await p.open("/grammar"), /AAA/, "the old one is whole");
  p.site.online = true; p.site.left = Infinity; await p.fresh(); assert.deepEqual(p.told, ["new"]); p.site.online = false; assert.match(await p.open("/grammar"), /BBB/); assert.match((await p.file("/_next/static/chunks/page-B.js"))!, /code/);
});
test("everything for the time without internet: pages, pictures, scripts and the scripts behind them", async () => {
  const p = phone(); await p.start(); await p.keep("all"); assert.deepEqual([p.state()?.state, p.state()?.camera], ["ready", false]); assert.equal(p.state()!.done, p.state()!.all); p.site.online = false;
  assert.match(await p.open("/grammar"), /\/grammar$/); assert.equal(await p.file("/3d/robot.webp"), "robot"); assert.equal(await p.file("/emoji/7.webp"), "E7", "taken out of a parcel"); assert.ok(!p.site.asked.includes("/emoji/7.webp")); assert.match((await p.file("/_next/static/chunks/page-A.js"))!, /code/); assert.match((await p.file("/_next/static/chunks/deep-A.js"))!, /code/);
  const box = p.boxes.get("pocket-1")!; for (const x of ["/offline/one-1.bin", "/offline/one-2.bin", "/-/list"]) assert.ok(box.has(`https://w.app${x}`), x); assert.ok(!box.has("https://w.app/ocr/eng.gz"));
  const word = await p.send("fetch", { request: Object.defineProperty(new Request("https://w.app/word/go%20on"), "mode", { value: "navigate" }) }); assert.equal(word!.headers.get("location"), "https://w.app/search?q=go%20on");
  p.site.online = true; await p.keep("camera"); assert.deepEqual([p.state()?.state, p.state()?.camera], ["ready", true]); assert.ok(box.has("https://w.app/ocr/eng.gz"));
});
test("a download that breaks off goes on from where it was", async () => {
  const p = phone(); await p.start(); p.site.left = 4; await p.keep("all"); assert.equal(p.state()!.state, "waiting"); assert.ok(!p.boxes.get("pocket-1")!.has("https://w.app/-/ready"));
  p.site.left = Infinity; const had = [...p.boxes.get("pocket-1")!.keys()].map((x) => new URL(x).pathname).filter((x) => /^\/(3d|offline|_next)/.test(x)), asked = await asks(p, () => p.keep("on")); assert.equal(p.state()!.state, "ready"); for (const x of had) assert.ok(!asked.includes(x), `${x} was there already`);
});
test("a new version of an app that is kept whole is taken only when all of it is here", async () => {
  const p = phone(); await p.start(); await p.keep("all"); p.site.build = "B".repeat(21); p.site.words = "two"; p.site.left = 1; await p.fresh(); // the connection breaks after the list
  p.site.online = false; assert.match(await p.open("/grammar"), /AAA/); assert.match((await p.file("/_next/static/chunks/page-A.js"))!, /code/);
  p.site.online = true; p.site.left = Infinity; await p.fresh(); assert.equal(p.state()!.state, "ready"); p.site.online = false;
  assert.match(await p.open("/"), /BBB/); assert.match(await p.open("/grammar"), /BBB/); assert.match((await p.file("/_next/static/chunks/page-B.js"))!, /code/);
  const box = p.boxes.get("pocket-1")!; assert.ok(box.has("https://w.app/offline/two-1.bin")); assert.ok(!box.has("https://w.app/offline/one-1.bin"), "the old dictionary is thrown away");
});
test("the button in the profile brings the newest version at once, and says so only when it is here", async () => {
  const p = phone(), press = async (at: number) => { let said = -1; await p.send("message", { data: { renew: at }, ports: [{ postMessage: (x: number) => (said = x) }] }); return said; };
  await p.start(); await p.fresh(); p.site.build = "B".repeat(21); p.site.made = 2; assert.equal(await press(2), 2); assert.match(await p.open("/profile"), /BBB/);
  p.site.build = "C".repeat(21); p.site.made = 3; p.site.online = false; assert.equal(await press(3), 2, "no net: still the one before"); assert.match(await p.open("/profile"), /BBB/);
  p.site.online = true; await p.fresh(); p.site.build = "D".repeat(21); p.site.made = 4; assert.equal(await press(4), 4, "a version waits, but there is a newer one"); assert.match(await p.open("/profile"), /DDD/);
});
test("a copy that cannot take up a new version is given up: the pages come from the site, and a new copy is made", async () => {
  const p = phone(); await p.start(); await p.fresh(); p.site.build = "B".repeat(21); let said = 0; await p.send("message", { data: { leave: true }, ports: [{ postMessage: (x: number) => (said = x) }] });
  assert.equal(said, 1); assert.match(await p.open("/profile"), /BBB/); await p.fresh(); p.site.online = false; assert.match(await p.open("/grammar"), /BBB/);
});
test("what was kept can be thrown away", async () => {
  const p = phone(); await p.start(); await p.keep("all"); await p.keep("off"); assert.equal(p.state()!.state, "off"); const box = p.boxes.get("pocket-1")!; for (const x of ["/offline/one-1.bin", "/emoji/7.webp", "/-/list", "/-/ready", "/-/wish"]) assert.ok(!box.has(`https://w.app${x}`), x);
  p.site.online = false; assert.match(await p.open("/grammar"), /\/grammar$/, "the pages stay"); assert.match((await p.file("/_next/static/chunks/page-A.js"))!, /code/); assert.equal(await p.file("/3d/robot.webp"), "robot");
});
test("the scripts are found in the folder where Vercel puts them, and a copy without them is never called ready", async () => {
  const p = phone(); p.site.place = "immutable/"; await p.start(); await p.fresh(); await p.keep("all"); assert.equal(p.state()!.state, "ready");
  for (const x of ["page-A", "deep-A"]) assert.match((await p.file(`/_next/static/immutable/chunks/${x}.js`))!, /code/); p.site.online = false; assert.match((await p.file("/_next/static/immutable/chunks/deep-A.js"))!, /code/);
  const q = phone(); q.site.place = "immutable/"; await q.start(); q.site.left = 0; await q.fresh(); q.site.left = Infinity; q.site.place = "moved/"; await q.keep("all"); assert.notEqual(q.state()!.state, "ready");
  const box = await p.caches.open("pocket-1"); p.site.online = true; await box.delete("/_next/static/immutable/chunks/deep-A.js"); await box.put("/-/ready", new Response("one all x")); await p.fresh(); // gathered by the first, faulty edition
  p.site.online = false; assert.match((await p.file("/_next/static/immutable/chunks/deep-A.js"))!, /code/, "mended by itself");
});
