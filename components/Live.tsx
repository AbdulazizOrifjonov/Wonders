"use client";
import { useEffect, type RefObject } from "react";
import { sharp } from "@/lib/art";
import type { ModelName } from "@/lib/models";
import type { Mood } from "@/lib/mood";
import { BOTS, type Bot } from "@/lib/readers";
import type { Stage } from "@/lib/stage";
import { useStage } from "@/lib/useStage";

/** One 3D object that is alive: it looks at the pointer and jumps when pressed. The still picture stands in until it is ready.
    The robot also has a `mood`, and through `hold` its mouth follows a voice; when its `name` changes, the other robot twirls in. */
export function Live({ name, className = "", size = 1, spin = 0, floor, shade = 0.13, mood, hold }: { name: ModelName; className?: string; size?: number; spin?: number; floor?: number; shade?: number; mood?: Mood; hold?: RefObject<Stage | null> }) {
  const bot = BOTS.indexOf(name as Bot), { canvas, show, live } = useStage(bot < 0 ? [name] : [...BOTS], { spin, size, floor, shade, alone: bot >= 0 }, hold, Math.max(0, bot));
  useEffect(() => { if (live && bot >= 0) show.current?.go(bot); }, [live, bot, show]);
  useEffect(() => { if (live && mood) show.current?.mood(mood); }, [live, mood, show]);
  const look = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); show.current?.look(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); };
  return (
    <div aria-hidden className={`relative ${className}`} onPointerMove={look} onPointerLeave={() => show.current?.look(0, 0)} onPointerDown={() => (mood ? show.current?.nod() : show.current?.push(5))}>
      <img {...sharp("3d", `${name}.webp`, "320px")} width={320} height={320} className={`art absolute inset-0 m-auto size-[88%] object-contain transition-opacity duration-300 ${live ? "opacity-0" : ""}`} />
      <canvas ref={canvas} className={`absolute inset-0 size-full mask-[linear-gradient(90deg,transparent,#000_11%,#000_89%,transparent)] transition-opacity duration-300 ${live ? "" : "opacity-0"}`} />
    </div>
  );
}
