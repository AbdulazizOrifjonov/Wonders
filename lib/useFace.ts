"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { calm } from "./calm";
import type { FaceScene } from "./face";
import type { Mood } from "./mood";
import type { Look } from "./looks";

/** What a page can ask of a face. */
export type Speaker = Omit<FaceScene, "view" | "stop" | "still">;
/** The face of one of the people in `box`, drawn once the page is quiet. The same picture stands still until then, and where motion is unwanted or cannot be drawn. */
export function useFace(name: Look, mood: Mood, hold?: RefObject<Speaker | null>, bust = 1) {
  const box = useRef<HTMLDivElement>(null), own = useRef<Speaker | null>(null), show = hold ?? own, scene = useRef<FaceScene | null>(null), [live, setLive] = useState(false), feel = useRef(mood); feel.current = mood;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false, seen = false, again = 0, canvas: HTMLCanvasElement | undefined;
    const view = () => { const r = Math.min(devicePixelRatio, 2.5), b = box.current; return { width: Math.round((b?.clientWidth ?? 0) * r), height: Math.round((b?.clientHeight ?? 0) * r), seen: seen && !document.hidden }; };
    const clear = () => { scene.current?.stop(); scene.current = null; show.current = null; canvas?.remove(); canvas = undefined; if (!gone) setLive(false); };
    const begin = async () => {
      if (gone || !box.current) return; canvas = document.createElement("canvas"); canvas.className = "absolute inset-0 size-full"; const mine = canvas; box.current.append(canvas);
      try {
        const { face } = await import("./face"), made = await face(canvas, name, view(), 0.94, (say) => { if (gone) return; if (say === "ready") setLive(true); else { clear(); if (again++ < 2) void begin(); } }, bust); // a phone may take the graphics away for a moment
        if (gone || canvas !== mine) return made.stop(); scene.current = made; show.current = made; made.mood(feel.current); made.view(view());
      } catch { if (!gone && canvas === mine) clear(); }
    };
    const tell = () => scene.current?.view(view()), stop = calm(() => void begin(), 250), eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; tell(); }), fit = new ResizeObserver(tell);
    eye.observe(box.current!); fit.observe(box.current!); document.addEventListener("visibilitychange", tell);
    return () => { gone = true; stop(); eye.disconnect(); fit.disconnect(); document.removeEventListener("visibilitychange", tell); clear(); };
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (live) scene.current?.mood(mood); }, [live, mood]);
  return { box, show, live };
}
