"use client";
import { useEffect, useRef } from "react";
import type { Order } from "@/lib/snow";

/** Snow behind the whole site. It is drawn away from the page's own work, so a busy page never makes it stutter. */
export function Snow({ dark }: { dark: boolean }) {
  const box = useRef<HTMLDivElement>(null), tell = useRef<(order: Order) => void>(() => {});
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas"), start = { width: innerWidth, height: innerHeight, ratio: Math.min(1.5, devicePixelRatio), dark };
    canvas.className = "size-full"; box.current!.append(canvas);
    let gone = false, worker: Worker | undefined;
    if ("transferControlToOffscreen" in canvas) {
      worker = new Worker(new URL("../lib/snow.worker.ts", import.meta.url), { type: "module" });
      const off = canvas.transferControlToOffscreen(); worker.postMessage({ canvas: off, start }, [off]);
      tell.current = (order) => worker!.postMessage(order);
    } else import("@/lib/snow").then(({ snowfall }) => { if (gone) return; const snow = snowfall(canvas, start); tell.current = ([name, ...values]) => (snow[name] as (...v: unknown[]) => void)(...values); });
    let at = scrollY;
    const size = () => tell.current(["size", innerWidth, innerHeight]), hand = (e: PointerEvent) => tell.current(["hand", e.clientX, e.clientY]);
    const scroll = () => { tell.current(["scroll", scrollY - at]); at = scrollY; }, show = () => tell.current(["show", !document.hidden]);
    addEventListener("resize", size); addEventListener("pointermove", hand, { passive: true }); addEventListener("scroll", scroll, { passive: true }); document.addEventListener("visibilitychange", show);
    return () => {
      gone = true; tell.current(["stop"]); tell.current = () => {}; worker?.terminate(); canvas.remove();
      removeEventListener("resize", size); removeEventListener("pointermove", hand); removeEventListener("scroll", scroll); document.removeEventListener("visibilitychange", show);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => tell.current(["theme", dark]), [dark]);
  return <div ref={box} aria-hidden className="snow pointer-events-none fixed inset-0 -z-10" />;
}
