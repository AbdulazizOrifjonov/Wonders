"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { calm, whileLeaving } from "./calm";
import type { ModelName } from "./models";
import type { Options, Scene, View } from "./stage";
import type { FromWorker, ToWorker } from "./stage.worker";

/** What a page can ask of its scene. How large it is and whether anybody sees it is looked after here. */
export type Stage = Omit<Scene, "view" | "stop">;
type Told = (say: FromWorker["say"]) => void;

/** One worker draws the scenes of all pages: three.js is read and started only once. */
let worker: Worker | undefined, count = 0; const told = new Map<number, Told>();
function helper() {
  if (!worker) {
    worker = new Worker(new URL("./stage.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<FromWorker>) => told.get(data.id)?.(data.say);
    worker.onerror = () => { worker = undefined; for (const tell of [...told.values()]) tell("none"); };
  }
  return worker;
}
const phone = () => matchMedia("(pointer: coarse)").matches;

/** A canvas for the 3D scene is laid into `box` once the page is quiet. Until it is ready, and where motion is unwanted or the device
    too weak, a still picture stands in. `hold` lets a parent reach the scene. */
export function useStage(names: (ModelName | null)[], options: Options = {}, hold?: RefObject<Stage | null>, start = 0) {
  const box = useRef<HTMLDivElement>(null), own = useRef<Stage | null>(null), show = hold ?? own, [live, setLive] = useState(false), now = useRef({ names, start });
  now.current = { names, start }; // what is chosen by the time the scene is ready
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const weak = phone(), id = ++count; let gone = false, scene: Scene | undefined, canvas: HTMLCanvasElement | undefined, exact: [number, number] | undefined, seen = false, leaving = false;
    const view = (): View => ({ width: box.current?.clientWidth ?? 0, height: box.current?.clientHeight ?? 0, exact, ratio: devicePixelRatio, seen: seen && !leaving && !document.hidden });
    const lay = () => { canvas?.remove(); canvas = document.createElement("canvas"); canvas.className = "absolute inset-0 size-full"; box.current!.append(canvas); return canvas; };
    const clear = () => { told.delete(id); scene?.stop(); scene = undefined; show.current = null; canvas?.remove(); canvas = undefined; if (!gone) setLive(false); };
    const hear: Told = (say) => { if (gone) return; if (say === "ready") setLive(true); else { clear(); if (say === "none") void here(); } };
    /** Without a worker that can draw 3D the page draws by itself; a phone would stand still meanwhile and keeps the picture. */
    const here = async () => {
      if (weak) return;
      try { const { stage } = await import("./stage"); if (!gone && box.current) show.current = scene = stage(lay(), { ...now.current, options, weak }, view(), (say) => { if (say === "ready") hear(say); else clear(); }); } catch { clear(); }
    };
    const begin = () => {
      if (gone || !box.current) return;
      if (!("transferControlToOffscreen" in HTMLCanvasElement.prototype)) return void here();
      const send = (message: ToWorker, move: Transferable[] = []) => { try { helper().postMessage(message, move); } catch { hear("none"); } }, off = lay().transferControlToOffscreen();
      told.set(id, hear); send({ id, canvas: off, setup: { ...now.current, options, weak }, view: view() }, [off]);
      show.current = scene = new Proxy({} as Scene, { get: (_, name: keyof Scene) => (...values: unknown[]) => send({ id, order: [name, ...values] } as ToWorker) });
    };
    const tell = () => scene?.view(view()), stop = calm(begin, weak ? 800 : 300), stay = whileLeaving((x) => { leaving = x; tell(); });
    const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; tell(); }), fit = new ResizeObserver(([e]) => { const b = e.devicePixelContentBoxSize?.[0]; exact = b && [b.inlineSize, b.blockSize]; tell(); });
    eye.observe(box.current!); try { fit.observe(box.current!, { box: "device-pixel-content-box" }); } catch { fit.observe(box.current!); } // Safari does not know the first one
    document.addEventListener("visibilitychange", tell);
    return () => { gone = true; stop(); stay(); eye.disconnect(); fit.disconnect(); document.removeEventListener("visibilitychange", tell); clear(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { box, show, live };
}
