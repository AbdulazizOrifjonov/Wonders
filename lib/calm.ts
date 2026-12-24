"use client";
// The page comes first: 3D and snow share the graphics chip with it, and a scene that is being set up holds back everything else on the screen.
let painted = false, pressed = 0;
if (typeof window !== "undefined") addEventListener("pointerdown", () => { pressed = performance.now(); }, { capture: true, passive: true });

/** Runs `then` when the page is on the screen, nobody has pressed anything for a moment, and the browser has nothing else to do. Returns a way to call it off. */
export function calm(then: () => void, pause: number): () => void {
  let timer = 0, idle = 0, watch: PerformanceObserver | undefined, off = false, began = false;
  const rest = () => { timer = window.setTimeout(() => { if (performance.now() - pressed < pause) return rest(); if ("requestIdleCallback" in window) idle = requestIdleCallback(go, { timeout: 2500 }); else go(); }, pause); }, go = () => { if (!off) then(); };
  const shown = () => { painted = true; if (began || off) return; began = true; watch?.disconnect(); clearTimeout(timer); rest(); };
  if (painted || !PerformanceObserver.supportedEntryTypes?.includes("paint")) shown();
  else { watch = new PerformanceObserver((list) => { if (list.getEntriesByName("first-contentful-paint").length) shown(); }); watch.observe({ type: "paint", buffered: true }); timer = window.setTimeout(shown, 8000); }
  return () => { off = true; watch?.disconnect(); clearTimeout(timer); if (idle) cancelIdleCallback(idle); };
}

/** Tells when a link has been pressed (true) and when the new page has had its half second (false), so that moving things can stand still for it. */
export function whileLeaving(tell: (leaving: boolean) => void): () => void {
  let timer = 0; const press = (e: MouseEvent) => { if (!(e.target as Element | null)?.closest?.("a[href]")) return; tell(true); clearTimeout(timer); timer = window.setTimeout(() => tell(false), 500); };
  addEventListener("click", press, { capture: true }); return () => { clearTimeout(timer); removeEventListener("click", press, { capture: true }); };
}
