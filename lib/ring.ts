/** How long to wait before asking again whether somebody calls: often while the app is being used, seldom when it only lies open. A call rings for three minutes, so it is always heard.
    (Asking every four seconds, a thousand people would use up the free share of the server and of the database within a day.) */
export const pause = (still: number, quick = QUICK) => (still < 180_000 ? quick : still < 900_000 ? quick * 3 : 90_000);
export const QUICK = 15_000;
/** No answer after so long: the connection is dead, and the next question may find a living one. */
export const LOST = 10_000;

/** Asks again and again while the page is seen. One question that never gets its answer (a phone that went from Wi-Fi to the mobile net, a long tunnel) must not end the asking:
    before this rule a single lost one left the app deaf until it was opened anew. `ask` says false when the net failed: then it is tried again at once, but not for ever. */
export function listen(ask: () => Promise<unknown>, hidden: () => boolean, quick = QUICK, clock: () => number = Date.now) {
  let used = clock(), last = -Infinity, lost = 0, busy = false, gone = false, timer: ReturnType<typeof setTimeout> | undefined;
  const later = (ms: number) => { clearTimeout(timer); if (!gone) timer = setTimeout(go, ms); };
  async function go() {
    if (gone || busy || hidden()) return; // a page that comes back calls touch()
    busy = true; last = clock(); let off: ReturnType<typeof setTimeout> | undefined;
    let good = false; try { good = (await Promise.race([ask(), new Promise((r) => { off = setTimeout(() => r(false), LOST); })])) !== false; } catch { /* the next one */ } finally { clearTimeout(off); busy = false; }
    lost = good ? 0 : lost + 1; later(lost && lost < 4 ? 1_000 : pause(clock() - used, quick));
  }
  return { later, /** the page is used, or seen again */ touch() { used = clock(); if (!busy && !hidden()) later(Math.max(0, last + quick - clock())); }, stop() { gone = true; clearTimeout(timer); } };
}
