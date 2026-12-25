/** How long to wait before asking again whether somebody calls: often while the app is being used, seldom when it only lies open. */
export const pause = (still: number, quick = 4_000) => (still < 180_000 ? quick : still < 900_000 ? Math.max(quick, 10_000) : 20_000);
/** No answer after so long: the connection is dead, and the next question may find a living one. */
export const LOST = 10_000;

/** Asks again and again while the page is seen. One question that never gets its answer (a phone that went from Wi-Fi to the mobile net, a long tunnel) must not end the asking:
    before this rule a single lost one left the app deaf until it was opened anew. */
export function listen(ask: () => Promise<unknown>, hidden: () => boolean, quick = 4_000, clock: () => number = Date.now) {
  let used = clock(), last = -Infinity, busy = false, gone = false, timer: ReturnType<typeof setTimeout> | undefined;
  const later = (ms: number) => { clearTimeout(timer); if (!gone) timer = setTimeout(go, ms); };
  async function go() {
    if (gone || busy || hidden()) return; // a page that comes back calls touch()
    busy = true; last = clock(); let off: ReturnType<typeof setTimeout> | undefined;
    try { await Promise.race([ask(), new Promise((r) => { off = setTimeout(r, LOST); })]); } catch { /* the next one */ } finally { clearTimeout(off); busy = false; }
    later(pause(clock() - used, quick));
  }
  return { later, /** the page is used, or seen again */ touch() { used = clock(); if (!busy && !hidden()) later(Math.max(0, last + quick - clock())); }, stop() { gone = true; clearTimeout(timer); } };
}
