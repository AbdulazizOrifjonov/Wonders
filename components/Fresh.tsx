"use client";
import { useEffect, useState } from "react";

/** The app opens from the phone (public/sw.js), so a new version shows at the next opening, or at once with this button. */
export function Fresh({ text, go }: { text: string; go: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const worker = navigator.serviceWorker as ServiceWorkerContainer | undefined; let off: ReturnType<typeof setTimeout>; // absent on an address without https
    const hear = (e: MessageEvent) => { if (e.data === "new") { setReady(true); clearTimeout(off); off = setTimeout(() => setReady(false), 20000); } };
    worker?.addEventListener("message", hear); return () => { worker?.removeEventListener("message", hear); clearTimeout(off); };
  }, []);
  if (!ready) return null;
  return (
    <div role="status" className="rise fixed inset-x-4 bottom-[calc(5.5rem+var(--down))] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border border-line bg-card p-3 pl-5 shadow-lg lg:bottom-6">
      <span className="flex-1 font-medium">{text}</span><button type="button" onClick={() => location.reload()} className="btn px-4">{go}</button>
    </div>
  );
}
