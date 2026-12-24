"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { ModelName } from "./models";
import type { Stage } from "./stage";

/** Three.js is loaded after the page is ready; until then, and where motion is unwanted, a still picture stands in. `hold` lets a parent reach the scene. */
export function useStage(names: ModelName[], options: { fog?: string; spin?: number; size?: number; floor?: number; shade?: number; alone?: boolean } = {}, hold?: RefObject<Stage | null>, start = 0) {
  const canvas = useRef<HTMLCanvasElement>(null), own = useRef<Stage | null>(null), show = hold ?? own, [live, setLive] = useState(false), now = useRef({ names, start });
  now.current = { names, start }; // what is chosen by the time the scene is ready
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    const wait = setTimeout(async () => {
      try { const { stage } = await import("./stage"); if (!gone && canvas.current) show.current = stage(canvas.current, now.current.names, now.current.start, () => setLive(true), options); } catch { /* no WebGL: the still picture stays */ }
    }, 350);
    return () => { gone = true; clearTimeout(wait); show.current?.stop(); show.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { canvas, show, live };
}
