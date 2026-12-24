// Lets the installed app open without the internet: instead of the browser's error, a page of its own. Everything else goes to the net as usual.
const KEEP = "wonders-1", PAGE = "/app/offline.html", FILES = [PAGE, "/app/icon-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(KEEP).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const own = FILES.includes(new URL(e.request.url).pathname);
  if (e.request.mode === "navigate" || own) e.respondWith(fetch(e.request).catch(() => caches.match(own ? e.request : PAGE)));
});
