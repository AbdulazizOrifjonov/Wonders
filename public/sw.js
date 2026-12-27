// Keeps the app on the phone: it opens, and its sections answer a press, without waiting for a server in another country.
// Pages change only when a new version is published, so all pages of one version and language lie in one box. A new version is fetched
// into a box of its own while the old one is in use, and the next opening takes it as soon as its main sections can work: that is a matter of seconds, so also
// whoever looks in only for a moment, or has a weak net, gets it. The rest follows; until all of it is here the box before stays, for the time without internet.
// Everybody gets the core by himself: every page, and in the box FILES its scripts and the pictures of the sections, so that one can go everywhere
// without internet; of the speaking faces only those of the two teachers who stand there at first, any other is kept once it has been chosen. Whoever wishes to have everything (lib/keep.ts) gets the dictionary and all other pictures too.
// Whatever goes wrong here ends in an ordinary request to the net.
const KEEP = "wonders-2", PAGE = "/app/offline.html", OWN = [PAGE, "/app/icon-192.png?v=3"];
const MAIN = ["/", "/home", "/search", "/library", "/battle", "/journey", "/profile", "/tutor"], REST = 3000; // the phone first finishes opening the app
const NEVER = /^\/(word|api)(\/|$)/; // there are half a million words
const FILES = "pocket-1", LIST = "/offline/list.json", FILE = /^\/(_next\/static|3d|emoji|ocr)\/|^\/(icons\.svg|pcm\.js|app\/[\w-]+\.png)$/, CORE = /^\/(3d\/(?!face-(?!person(?:Scarf|Doppi)\b))[\w-]+\.(webp|avif)|icons\.svg|app\/icon-48\.png)$/, PICTURE = /^\/(3d|emoji)\/(?:\d+\/)?([\w-]+\.webp)$/, SCRIPT = /(?:chunks|media)\/[\w.~-]+\.(?:js|css|woff2)(?![\w.])/g, PLACE = /\/_next\/static\/(?:[\w-]+\/)*?(?=(?:chunks|media)\/)/; // Vercel has them in a folder more: /_next/static/immutable/

const kept = () => caches.open(KEEP), read = async (n) => (await (await kept()).match("/-/" + n))?.text(), write = async (n, v) => (await kept()).put("/-/" + n, new Response(v)), drop = async (n) => (await kept()).delete("/-/" + n);
/** Notes that outlive a change of language, which empties the boxes of the pages: "wish" ("all" or "camera"), "ready", "list", "hashes". */
const files = () => caches.open(FILES), noted = async (n) => ((await caches.has(FILES)) ? (await (await files()).match("/-/" + n))?.text() : undefined), note = async (n, v) => (await files()).put("/-/" + n, new Response(v));
const pathOf = (r) => new URL(r.url).pathname;
/** The name of the box a page belongs to: Next.js writes its version into every page. A page without one is not kept. */
const version = (html) => { const id = /\\?"b\\?":\\?"([\w-]{21})\\?"/.exec(html), lang = /<html[^>]* lang="(\w+)"/.exec(html); return id && lang ? `${KEEP} ${id[1]} ${lang[1]}` : null; };
/** Straight from the site: the browser's own store may still hold the page in another language. A page that sends the visitor on is left to the browser. */
const net = (r) => fetch(r.mode === "navigate" ? r.url : r, { cache: "no-cache", ...(r.mode === "navigate" && { redirect: "manual" }) });
const mayKeep = (r, path) => r.ok && !r.redirected && r.headers.get("x-nextjs-prerender") && !NEVER.test(path);
const rests = (ms) => new Promise((r) => setTimeout(r, ms));
/** A weak net loses requests or leaves them hanging, and one of two hundred may not hold up a new version: so each is tried again, until all of the answer is here. */
const sure = async (path, how) => { for (let i = 0; ; i++) try { const r = await fetch(path, { ...how, signal: AbortSignal.timeout?.(45_000) }); await r.clone().arrayBuffer(); return r; } catch (e) { if (i >= 2) throw e; await rests(800 * 3 ** i); } };
/** Is the core of this version here (core)? */
const CORED = "/-/core", whole = async (name) => (await (await (await caches.open(name)).match(CORED))?.text()) === String(WAY);
/** A part of a page, which the menu loads before the press. */
const keepPart = async (name, request, r) => { if (mayKeep(r, new URL(request.url).pathname) && (await r.clone().text()).includes(name.split(" ")[1])) await (await caches.open(name)).put(request, r); };

/** Another version is in use from now on. The last one that was whole stays until this one is whole too. */
async function change(old, now) {
  const last = await read("last"), done = await whole(now), keep = done ? null : (await whole(old)) ? old : last;
  if (keep) await write("last", keep); else await drop("last"); for (const k of [old, last]) if (k && k !== keep && k !== now) await caches.delete(k);
}
async function open(e, path) {
  let now = await read("now"); const next = await read("next");
  if (next) { const old = now; now = next; await write("now", next); await drop("next"); if (old && old !== next) await change(old, next); }
  const page = now && (await (await caches.open(now)).match(path, { ignoreVary: true })); if (page) return page;
  try {
    const got = await net(e.request);
    if (now && mayKeep(got, path)) { const copy = got.clone(); e.waitUntil(copy.clone().text().then(async (t) => { if (version(t) === now) await (await caches.open(now)).put(path, copy); }).catch(() => {})); }
    return got;
  } catch {
    const last = await read("last"), old = last && (await (await caches.open(last)).match(path, { ignoreVary: true })); if (old) return old;
    const word = /^\/word\/([^/]+)/.exec(path); if (word && now && (await noted("ready"))) return Response.redirect(new URL(`/search?q=${word[1]}`, self.location.href).href, 302); // the page of a word is made by the server; the search finds the same word on the device
    return (await caches.match(PAGE)) ?? Response.error();
  }
}
async function part(e) {
  const now = await read("now"), page = now && (await (await caches.open(now)).match(e.request, { ignoreVary: true })); if (page) return page;
  const got = await net(e.request); if (now) e.waitUntil(keepPart(now, e.request, got.clone()).catch(() => {}));
  return got;
}
const wish = () => noted("wish");
/** A script or a picture: from the device when it is there. What was not foreseen is kept as it comes. A picture that is not here in the size
    asked for is shown in another one while there is no net. A page names the drawing it wants ("?v=5", lib/art.ts): an older one that lies here gives way to it. */
const drawn = (r, v) => (v ? new Response(r.body, { headers: { "Content-Type": r.headers.get("Content-Type") ?? "", "X-V": v } }) : r);
async function file(e, path) {
  const plain = (r) => (e.request.destination === "worker" ? new Response(r.body, { status: r.status, headers: r.headers }) : r); // a worker takes its address from the answer, and what stands behind the # in it, which Next.js needs, would be lost
  const box = await files(), own = await box.match(path), v = new URL(e.request.url).search; if (own && (!v || own.headers.get("X-V") === v)) return plain(own);
  const [, kind, name] = PICTURE.exec(path) ?? [];
  try {
    const got = await fetch(e.request); if (got.status === 200 && (kind || path === "/icons.svg" || path.startsWith("/_next/static/"))) e.waitUntil(box.put(path, drawn(got.clone(), v)).catch(() => {}));
    return plain(got);
  } catch (lost) { if (own) return plain(own); if (kind) for (const size of ["", "160/", "640/", "960/"]) { const other = await box.match(`/${kind}/${size}${name}`); if (other) return other; } throw lost; }
}

/** Does `act` for every item, `width` of them at a time. */
const pool = async (items, width, act) => { const rest = [...items]; await Promise.all(Array.from({ length: width }, async () => { while (rest.length) await act(rest.shift()); })); };
/** Brings the pages that the box does not have yet. False when the site has published another version meanwhile. */
async function pages(name, paths, home) {
  const box = await caches.open(name), have = new Set((await box.keys()).filter((r) => !new URL(r.url).search).map(pathOf)); let same = true;
  await pool(paths.filter((p) => !have.has(p)), 3, async (path) => { if (!same) return; const page = path === "/" && home ? home : await sure(path, { cache: "no-cache" }); if (!page.ok || version(await page.clone().text()) !== name) same = false; else await box.put(path, page); });
  return same;
}
/** Brings every script, style and font that the pages of a box name, and those which these name in turn. Returns their paths. */
async function scripts(name, strict = true) {
  const box = await caches.open(name), all = await files(), seen = new Set(), next = [], must = new Set(); let place;
  const look = (text) => { place ??= PLACE.exec(text)?.[0] ?? "/_next/static/"; for (const [x] of text.matchAll(SCRIPT)) { const path = place + x; if (!seen.has(path)) { seen.add(path); next.push(path); } } };
  for (const r of await box.keys()) if (!new URL(r.url).search) look(await (await box.match(r)).text());
  if (strict) for (const x of next) must.add(x); // what a page itself names has to be there: a copy without it would look ready and not work
  while (next.length) await pool(next.splice(0), 4, async (path) => { let got = await all.match(path); if (!got) { got = await (strict ? sure(path) : fetch(path).catch(() => ({ status: 0 }))); if (got.status !== 200) { if (must.has(path)) throw new Error(`${path} ${got.status}`); return void seen.delete(path); } await all.put(path, got.clone()); } if (/\.(js|css)$/.test(path)) look(await got.text()); });
  return seen;
}
const wanted = async () => { const r = await sure(LIST, { cache: "no-cache" }); if (!r.ok) throw new Error("list"); return r.json(); };
/** The core for one box of pages. False when the site has published another version meanwhile; an error when the net is lost: the next time goes on from there. */
async function core(name) {
  if (await whole(name)) return true;
  await scripts(name); // first what the main sections need, then the other pages
  const list = await wanted(), near = list.pages.filter((p) => p.split("/").length < 3); // the sections, then what lies inside them: the net may go at any moment
  for (const some of [near, list.pages]) { if (!(await pages(name, some))) return false; await scripts(name); }
  const box = await files(), was = JSON.parse((await noted("hashes")) ?? "{}"), have = new Set((await box.keys()).map(pathOf)), some = list.files.filter(([path, , hash]) => CORE.test(path) && (!have.has(path) || was[path] !== hash));
  let n = 0; await pool(some, 4, async ([path, size, hash]) => { await take(box, path, size, list); was[path] = hash; if (++n % 8 === 0) await note("hashes", JSON.stringify(was)); }); await note("hashes", JSON.stringify(was));
  if (!(await wish())) await slim(was); // the pictures that came by themselves may be of the version before
  await (await caches.open(name)).put(CORED, new Response(String(WAY))); return true;
}
/** Leaves the core and nothing else. `was`: the pictures whose contents are known. */
async function slim(was = {}) {
  const box = await files(), good = new Set(); for (const k of [await read("now"), await read("next"), ...(await caches.keys()).filter((x) => x.startsWith(KEEP + " "))]) if (k) for (const path of await scripts(k, false)) good.add(path);
  for (const r of await box.keys()) { const path = pathOf(r); if (path.startsWith("/-/") ? /^\/-\/(wish|ready|list)$/.test(path) : !good.has(path) && !(CORE.test(path) && (path in was || !Object.keys(was).length))) await box.delete(r); }
}

/** The moment at which a version was made: app/[lang]/layout.tsx writes it into every page. */
const made = async (name) => Number(/<html[^>]* data-built="(\d+)"/.exec((await (await (await caches.open(name)).match("/"))?.text()) ?? "")?.[1]) || 0;
/** The button in the profile was pressed (lib/useUpdate.ts): the version of the moment `at`, without a rest. Tells of which moment the version is that the next opening shows. */
async function atOnce(at) {
  const next = async () => { const n = await read("next"); return n ? made(n) : 0; };
  for (let i = 0; i < 2 && (await next()) < at; i++) await Promise.race([fresh(0), new Promise((r) => (ready = r))]);
  const now = await read("now"); return (await next()) || (now ? made(now) : 0);
}
/** The copy cannot take up a new version, on a full phone for example: it is given up, and the pages come from the site until there is a new one. */
async function leave() { for (const n of ["now", "next", "last"]) await drop(n); for (const k of await caches.keys()) if (k.startsWith(KEEP + " ")) await caches.delete(k); return 1; }
let busy, ready;
const fresh = (rest = REST) => (busy ??= renew(rest).finally(() => { busy = undefined; }));
async function renew(rest) {
  try {
    await rests(rest);
    if (!(await caches.match(PAGE))) await (await kept()).addAll(OWN); // a change of language empties everything
    const home = await sure("/", { cache: "no-cache" }), name = home.ok ? version(await home.clone().text()) : null, now = await read("now"); if (!name) return;
    const small = self.navigator?.connection?.saveData && !(await wish()); // whoever saves bytes gets the main sections only
    const other = !!now && name !== now, unseen = name !== (await read(now ? "next" : "now")); if (name === now) await drop("next");
    else if (unseen) {
      if (!(await pages(name, MAIN, home))) return void (await caches.delete(name)); if (now) await scripts(name); // with these its main sections work
      await write(now ? "next" : "now", name); const last = await read("last"); for (const k of await caches.keys()) if (k.startsWith(KEEP + " ") && k !== name && k !== now && k !== last) await caches.delete(k);
    }
    if (other) await say("new"); ready?.(); // components/Fresh.tsx
    if (other && unseen) for (const r of await (await caches.open(now)).keys()) if (new URL(r.url).searchParams.has("_rsc")) await net(r).then((got) => keepPart(name, r, got)).catch(() => {});
    if (!small && (await core(name)) && (await read("now")) === name) { const last = await read("last"); if (last) { await drop("last"); await caches.delete(last); } }
  } catch { /* no net: next time */ }
}

const say = async (x) => { for (const c of await self.clients.matchAll()) c.postMessage(x); };
/** A file of known size, whole; a connection that breaks is tried again. */
async function load(path, size) {
  for (let i = 0; ; i++) try { const r = await fetch(path, { cache: "no-store", signal: AbortSignal.any?.([halt.signal, AbortSignal.timeout(60_000 + Math.round((size || 0) / 10))]) ?? halt.signal }); if (r.status !== 200) throw new Error(`${path} ${r.status}`); const body = await r.arrayBuffer(); if (size && body.byteLength !== size) throw new Error(`${path} is cut`); return [body, r.headers.get("Content-Type") ?? ""]; }
  catch (e) { if (i >= 3 || halt.signal.aborted || e.name === "QuotaExceededError") throw e; await rests(1500 * 2 ** i); }
}
/** The version a page asks for behind the address: the pictures share one, the sheet of icons is known by what is in it (next.config.ts). */
const mark = (path, list) => (path.startsWith("/3d/") ? list?.shot : path === "/icons.svg" ? list?.files?.filter(([f]) => f === path).map(([, , hash]) => `?v=${hash.slice(0, 8)}`)[0] : "");
const put = (box, path, body, type, list) => box.put(path, new Response(body, { headers: { "Content-Type": type, ...(mark(path, list) && { "X-V": mark(path, list) }) } })), take = async (box, path, size, list) => put(box, path, ...(await load(path, size)), list);
const TYPE = { webp: "image/webp", avif: "image/avif", png: "image/png", svg: "image/svg+xml", js: "text/javascript" };
const WAY = 3; // raised when this file has gathered something wrong: every device then looks through its copy once more and brings what is missing
let work, told, halt = new AbortController(); const LONG = 200_000; // one download at a time, and how far it is; a browser stops a worker that is busy for more than five minutes
const gather = () => (work ??= bring(Date.now() + LONG).catch(async (e) => { if (halt.signal.aborted) return; const more = e.message === "rest"; if (!more) console.warn("offline:", e.message); await say({ keep: (told = { ...told, state: e.name === "QuotaExceededError" ? "full" : more ? "loading" : "waiting" }), more }); }).finally(() => { work = undefined; }));
async function bring(until) {
  const want = await wish(); if (!want) return void (await say({ keep: (told = { state: "off", done: 0, all: 0, camera: false }) }));
  const camera = want === "camera"; told = { state: "loading", done: 0, all: 0, ...told, camera };
  const list = await wanted(); await fresh(0); const name = (await read("next")) ?? (await read("now")), id = `${WAY} ${list.version} ${want} ${name}`; if (!name) throw new Error("no pages yet");
  if ((await noted("ready")) === id) return void (await say({ keep: (told = { state: "ready", done: 1, all: 1, camera }) }));
  const box = await files(), have = new Set((await box.keys()).map(pathOf)), was = JSON.parse((await noted("hashes")) ?? "{}"), some = [...list.files, ...(camera ? list.camera : [])], pieces = list.words.pieces.map(([n, size]) => [`/offline/${n}`, size]);
  const first = list.pages.length * 14_000 + 900_000, all = first + [...some, ...pieces].reduce((sum, x) => sum + x[1], 0); let done = 0, n = 0;
  const step = async (size) => { if (Date.now() > until) throw new Error("rest"); // the page asks for the rest at once
    done += size; await say({ keep: (told = { state: "loading", done, all, camera }) }); };
  await step(0); if (!(await pages(name, list.pages))) throw new Error("a new version"); await scripts(name); await step(first);
  const old = ([path, , hash]) => !have.has(path) || was[path] !== hash, mark = async ([path, , hash]) => { was[path] = hash; have.add(path); if (++n % 100 === 0) await note("hashes", JSON.stringify(was)); };
  let from = 0; const seen = new Set(), parcels = (list.parcels ?? []).map(([name, size, many]) => ({ name, size, items: list.files.slice(from, (from += many)) })); // the first time the pictures come in parcels, later only those that have changed
  await pool(parcels.filter((x) => x.items.filter(old).length > 8), 2, async ({ name, size, items }) => { const [body] = await load(`/offline/${name}`, size); let at = 0; for (const x of items) { await put(box, x[0], body.slice(at, (at += x[1])), TYPE[x[0].split(".").pop()] ?? "", list); await mark(x); seen.add(x); } await note("hashes", JSON.stringify(was)); await step(size); });
  await pool(some.filter((x) => !seen.has(x)), 5, async (x) => { if (old(x)) { await take(box, x[0], x[1], list); await mark(x); } await step(x[1]); });
  await note("hashes", JSON.stringify(was));
  await pool(pieces, 2, async ([path, size]) => { if (!have.has(path)) await take(box, path, size); await step(size); });
  // Everything is here: the dictionary changes over to the new pieces, and what nobody needs any more goes.
  await note("list", JSON.stringify(list)); await note("ready", id);
  const good = new Set([...some, ...pieces].map((x) => x[0])); for (const k of [await read("now"), await read("next"), await read("last")]) if (k) for (const path of await scripts(k, false)) good.add(path); // those of the version before may be gone from the site
  for (const r of await box.keys()) if (!pathOf(r).startsWith("/-/") && !good.has(pathOf(r))) await box.delete(r);
  await say({ keep: (told = { state: "ready", done: all, all, camera }) });
}

self.addEventListener("install", (e) => e.waitUntil(kept().then((c) => c.addAll(OWN)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith("wonders") && !k.startsWith(KEEP)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => {
  if (e.data === "fresh") e.waitUntil(fresh().then(wish).then((w) => w && gather()));
  const tell = (x) => e.ports?.[0]?.postMessage(x); if (e.data?.renew) e.waitUntil(atOnce(e.data.renew).then(tell, () => tell(0))); else if (e.data?.leave) e.waitUntil(leave().then(tell, () => tell(0)));
  const keep = e.data?.keep; // "all", "camera": bring it; "on": go on, the page is still open; "off": throw it away
  if (keep === "off") { halt.abort(); e.waitUntil(Promise.resolve(work).then(() => { halt = new AbortController(); return slim(); }).then(gather)); }
  else if (keep === "on") e.waitUntil(gather());
  else if (keep) e.waitUntil(note("wish", keep).then(gather).then(gather)); // the second one takes up a wish that came while the first download was going on
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.mode === "navigate" && !u.pathname.startsWith("/app/")) e.respondWith(open(e, u.pathname).catch(() => fetch(r)));
  else if (u.searchParams.has("_rsc") && r.headers.has("next-router-prefetch")) e.respondWith(part(e));
  else if (OWN.includes(u.pathname + u.search)) e.respondWith(fetch(r).catch(async () => (await caches.match(u.pathname + u.search)) ?? Response.error()));
  else if (FILE.test(u.pathname)) e.respondWith(file(e, u.pathname));
});
