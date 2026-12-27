"use client";
import { useEffect, useState } from "react";
import { playing } from "@/lib/useDuel";

const AWAY = 5 * 60_000, CALM = /^\/(home|library|battle|journey|profile)?$/;
/** Nothing would be lost if the page were loaded anew: a main section, no game, nothing typed, no window open. */
const calm = () => !playing.on && !location.search && CALM.test(location.pathname) && !document.querySelector("dialog[open]") && ![...document.querySelectorAll<HTMLInputElement>("textarea, input:not([type]), input[type=text], input[type=search], input[type=password], input[type=email]")].some((x) => x.value);
/** The app opens from the phone (public/sw.js), so a new version shows at the next opening, or at once with this button.
    A phone often does not close an app, it only puts it aside: whoever comes back to it after a while gets the new version by that. */
export function Fresh({ text, go }: { text: string; go: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const worker = navigator.serviceWorker as ServiceWorkerContainer | undefined; let off: ReturnType<typeof setTimeout>, waits = false, left = 0; // absent on an address without https
    const hear = (e: MessageEvent) => { if (e.data !== "new") return; waits = true; if (playing.on) return; setReady(true); clearTimeout(off); off = setTimeout(() => setReady(false), 20000); };
    const seen = () => { if (document.hidden) left = Date.now(); else if (waits && left && Date.now() - left > AWAY && calm()) location.reload(); };
    worker?.addEventListener("message", hear); document.addEventListener("visibilitychange", seen); return () => { worker?.removeEventListener("message", hear); document.removeEventListener("visibilitychange", seen); clearTimeout(off); };
  }, []);
  if (!ready) return null;
  return (
    <div role="status" className="rise fixed inset-x-4 bottom-[calc(5.5rem+var(--down))] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-line bg-card p-3 pl-5 shadow-lg lg:bottom-6">
      <span className="flex-1 font-medium">{text}</span><button type="button" onClick={() => location.reload()} className="btn px-4">{go}</button>
    </div>
  );
}
