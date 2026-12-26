"use client";
import type { PointerEvent, RefObject } from "react";
import { fileOf, sharp, shownAt } from "@/lib/art";
import type { Look } from "@/lib/looks";
import type { ModelName } from "@/lib/models";
import type { Mood } from "@/lib/mood";
import { useFace, type Speaker } from "@/lib/useFace";
import { useStage } from "@/lib/useStage";

const looking = (show: RefObject<{ look(x: number, y: number): void } | null>) => ({ onPointerMove: (e: PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); show.current?.look(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); }, onPointerLeave: () => show.current?.look(0, 0) });

/** One of the people, alive: lips that follow the letters, eyes that look and blink, a head that turns, hair and cloth that follow it. It stands on the lower edge, where it fades. Through `hold` the lips get what a voice says;
    in a narrow place it may be `bust` times as wide as that. The same picture stands still until the face is ready. */
export const Person = (all: { name: Look; className?: string; mood?: Mood; hold?: RefObject<Speaker | null>; bust?: number }) => <Alive key={all.name} {...all} />;
function Alive({ name, className = "", mood = "calm", hold, bust = 1 }: Parameters<typeof Person>[0]) {
  const { box, show, live } = useFace(name, mood, hold, bust);
  return (
    <div aria-hidden className={`relative ${className}`} {...looking(show)} onPointerDown={() => show.current?.nod()}>
      <div className="absolute inset-0 [container-type:size] mask-[linear-gradient(#000_84%,transparent_99%)]">
        <div ref={box} className={`absolute inset-0 ${live ? "" : "invisible"}`} />
        <img {...sharp("3d", fileOf(name), /(^| )size-\d/.test(className) ? shownAt(className) : "320px")} decoding="sync" fetchPriority="high" width={320} height={320} style={{ width: `calc(min(${bust * 100}cqw, 100cqh) * .969)` }} className={`pointer-events-none absolute bottom-0 left-1/2 h-auto max-w-none -translate-x-1/2 transition-opacity duration-300 ${live ? "opacity-0" : ""}`} />
      </div>
    </div>
  );
}

/** One 3D object that is alive: it looks at the pointer and turns when pressed. The still picture stands in until it is ready. */
export function Live({ name, className = "", size = 1, spin = 0, floor, shade = 0.13 }: { name: ModelName; className?: string; size?: number; spin?: number; floor?: number; shade?: number }) {
  const { box, show, live } = useStage([name], { spin, size, floor, shade });
  return (
    <div aria-hidden className={`relative ${className}`} {...looking(show)} onPointerDown={() => show.current?.push(5)}>
      <img {...sharp("3d", fileOf(name), "320px")} width={320} height={320} className={`art absolute inset-0 m-auto size-[88%] object-contain transition-opacity duration-300 ${live ? "opacity-0" : ""}`} />
      <div ref={box} className={`absolute inset-0 size-full mask-[linear-gradient(90deg,transparent,#000_11%,#000_89%,transparent)] transition-opacity duration-300 ${live ? "" : "opacity-0"}`} />
    </div>
  );
}
