// Keeps the app on the phone: it opens, and its sections answer a press, without waiting for a server in another country.
// Pages change only when a new version is published, so all pages of one version and language lie in one box. A new version is fetched
// into a box of its own while the old one is in use, and the next opening takes it whole: pages of two versions never meet.
// Whatever goes wrong here ends in an ordinary request to the net.
const KEEP = "wonders-2", PAGE = "/app/offline.html", FILES = [PAGE, "/app/icon-192.png"];
const MAIN = ["/", "/home", "/search", "/library", "/battle", "/journey", "/profile", "/tutor"], REST = 3000; // the phone first finishes opening the app
const NEVER = /^\/(word|api)(\/|$)/; // there are half a million words

const kept = () => caches.open(KEEP), read = async (n) => (await (await kept()).match("/-/" + n))?.text(), write = async (n, v) => (await kept()).put("/-/" + n, new Response(v)), drop = async (n) => (await kept()).delete("/-/" + n);
/** The name of the box a page belongs to: Next.js writes its version into every page. A page without one is not kept. */
const version = (html) => { const id = /\\?"b\\?":\\?"([\w-]{21})\\?"/.exec(html), lang = /<html[^>]* lang="(\w+)"/.exec(html); return id && lang ? `${KEEP} ${id[1]} ${lang[1]}` : null; };
/** Straight from the site: the browser's own store may still hold the page in another language. A page that sends the visitor on is left to the browser. */
const net = (r) => fetch(r.mode === "navigate" ? r.url : r, { cache: "no-cache", ...(r.mode === "navigate" && { redirect: "manual" }) });
const mayKeep = (r, path) => r.ok && !r.redirected && r.headers.get("x-nextjs-prerender") && !NEVER.test(path);
/** A part of a page, which the menu loads before the press. */
const keepPart = async (name, request, r) => { if (mayKeep(r, new URL(request.url).pathname) && (await r.clone().text()).includes(name.split(" ")[1])) await (await caches.open(name)).put(request, r); };

async function open(e, path) {
  let now = await read("now"); const next = await read("next");
  if (next) { const old = now; now = next; await write("now", next); await drop("next"); if (old && old !== next) await caches.delete(old); }
  const page = now && (await (await caches.open(now)).match(path)); if (page) return page;
  try {
    const got = await net(e.request);
    if (now && mayKeep(got, path)) { const copy = got.clone(); e.waitUntil(copy.clone().text().then(async (t) => { if (version(t) === now) await (await caches.open(now)).put(path, copy); }).catch(() => {})); }
    return got;
  } catch { return (await caches.match(PAGE)) ?? Response.error(); }
}
async function part(e) {
  const now = await read("now"), page = now && (await (await caches.open(now)).match(e.request, { ignoreVary: true })); if (page) return page;
  const got = await net(e.request); if (now) e.waitUntil(keepPart(now, e.request, got.clone()).catch(() => {}));
  return got;
}
let busy = false;
async function fresh() {
  if (busy) return; busy = true;
  try {
    await new Promise((r) => setTimeout(r, REST));
    if (!(await caches.match(PAGE))) await (await kept()).addAll(FILES); // a change of language empties everything
    const home = await fetch("/", { cache: "no-cache" }), name = home.ok ? version(await home.clone().text()) : null, now = await read("now"); if (!name) return;
    if (name === now) return void (await drop("next"));
    if (name !== (await read("next"))) {
      const box = await caches.open(name);
      for (const path of MAIN) { const page = path === "/" ? home : await fetch(path, { cache: "no-cache" }); if (!page.ok || version(await page.clone().text()) !== name) return void (await caches.delete(name)); await box.put(path, page); }
      if (now) for (const r of await (await caches.open(now)).keys()) if (new URL(r.url).searchParams.has("_rsc")) await net(r).then((got) => keepPart(name, r, got)).catch(() => {});
      await write(now ? "next" : "now", name);
    }
    if (now) for (const c of await self.clients.matchAll()) c.postMessage("new"); // components/Fresh.tsx
  } catch { /* no net: next time */ } finally { busy = false; }
}

self.addEventListener("install", (e) => e.waitUntil(kept().then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith("wonders") && !k.startsWith(KEEP)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => { if (e.data === "fresh") e.waitUntil(fresh()); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.mode === "navigate" && !u.pathname.startsWith("/app/")) e.respondWith(open(e, u.pathname).catch(() => fetch(r)));
  else if (u.searchParams.has("_rsc") && r.headers.has("next-router-prefetch")) e.respondWith(part(e));
  else if (FILES.includes(u.pathname)) e.respondWith(fetch(r).catch(async () => (await caches.match(u.pathname)) ?? Response.error()));
});
