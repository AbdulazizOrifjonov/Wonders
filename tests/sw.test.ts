import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

/** public/sw.js on a phone made of a few maps, and a site that can publish a new version, change its language or be out of reach. */
function phone() {
  const site = { build: "A".repeat(21), lang: "uz", online: true, whole: [] as string[], asked: [] as string[] }, boxes = new Map<string, Map<string, { request: Request; response: Response }>>(), told: string[] = [], hears = new Map<string, (e: unknown) => void>();
  const full = (x: string | Request) => new URL(typeof x === "string" ? x : x.url, "https://w.app").href, req = (x: string | Request) => (typeof x === "string" ? new Request(full(x)) : x);
  const fetch = async (x: string | Request, o: RequestInit = {}) => {
    if (o.cache !== "no-cache" && !/^\/app\//.test(new URL(full(x)).pathname)) return new Response(`<html lang="old">kept by the browser`); // its own store may still hold the page in another language
    const { pathname: p, searchParams } = new URL(full(x)); site.asked.push(p + (searchParams.has("_rsc") ? " part" : "")); if (o.redirect === "manual") site.whole.push(p); if (!site.online) throw new TypeError("no net");
    if (p === "/word/book") return new Response(`${site.build} word`, { headers: { "x-nextjs-prerender": "1" } });
    if (p === "/none") return new Response("404", { status: 404 });
    return new Response(searchParams.has("_rsc") ? `{"buildId":"${site.build}","of":"${p}"}` : `<html lang="${site.lang}"><script>[1,"{\\"b\\":\\"${site.build}\\"}"]</script>${p}`, { headers: { "x-nextjs-prerender": "1" } });
  };
  const box = (name: string) => { const all = boxes.get(name) ?? boxes.set(name, new Map()).get(name)!; const put = async (x: string | Request, response: Response) => void all.set(full(x), { request: req(x), response }); return { put, match: async (x: string | Request) => all.get(full(x))?.response.clone(), delete: async (x: string) => all.delete(full(x)), keys: async () => [...all.values()].map((v) => v.request), addAll: async (list: string[]) => { for (const f of list) await put(f, await fetch(f)); } }; };
  const caches = { open: async (n: string) => box(n), keys: async () => [...boxes.keys()], delete: async (n: string) => boxes.delete(n), has: async (n: string) => boxes.has(n), match: async (x: string) => { for (const n of boxes.keys()) { const r = await box(n).match(x); if (r) return r; } } };
  const self = { addEventListener: (name: string, f: (e: unknown) => void) => hears.set(name, f), skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [{ postMessage: (m: string) => told.push(m) }] }, location: new URL("https://w.app/sw.js") };
  runInContext(readFileSync("public/sw.js", "utf8"), createContext({ self, caches, fetch, location: self.location, URL, Request: class extends Request { constructor(x: string | Request, o?: RequestInit) { super(typeof x === "string" ? full(x) : x, o); } }, Response, setTimeout: (f: () => void) => setTimeout(f, 0), console }));
  const send = async (name: string, extra: object = {}) => { let answer: Promise<Response> | undefined; const waits: Promise<unknown>[] = []; hears.get(name)!({ ...extra, respondWith: (r: Promise<Response>) => (answer = Promise.resolve(r)), waitUntil: (w: Promise<unknown>) => waits.push(w) }); const r = await answer; for (let i = 0; i < waits.length; i++) await waits[i]; return r; };
  const open = async (path: string) => (await send("fetch", { request: Object.defineProperty(new Request(full(path)), "mode", { value: "navigate" }) }))!.text();
  const part = async (path: string) => { const r = await send("fetch", { request: new Request(full(`${path}?_rsc=x1`), { headers: { "next-router-segment-prefetch": "/_tree", "next-router-prefetch": "1" } }) }); return r ? r.text() : null; };
  return { site, boxes, caches, told, send, open, part, fresh: () => send("message", { data: "fresh" }), start: async () => { await send("install"); await send("activate"); } };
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
  const p = phone(); await p.start(); await p.fresh(); for (const x of ["/api/search?q=a", "/3d/robot.webp", "/_next/static/chunks/a.js"]) assert.equal(await p.send("fetch", { request: new Request(`https://w.app${x}`) }), undefined, x);
  assert.equal(await p.send("fetch", { request: new Request("https://w.app/api/tutor", { method: "POST", body: "x" }) }), undefined);
  for (const [, page] of readFileSync("public/sw.js", "utf8").match(/MAIN = \[([^\]]+)/)![1].matchAll(/"([^"]+)"/g)) assert.ok(existsSync(`app/[lang]${page === "/" ? "" : page}/page.tsx`), page);
});
