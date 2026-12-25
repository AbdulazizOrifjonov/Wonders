"use client";
import { useEffect, type RefObject } from "react";
import { fileOf, sharp, shownAt } from "@/lib/art";
import type { ModelName } from "@/lib/models";
import type { Mood } from "@/lib/mood";
import { BOTS, isFace, type Bot, type Face } from "@/lib/readers";
import { useFace } from "@/lib/useFace";
import { useStage, type Stage } from "@/lib/useStage";

type Alive = { name: ModelName | Face; className?: string; size?: number; spin?: number; floor?: number; shade?: number; mood?: Mood; hold?: RefObject<Stage | null>; /** a person may be this many times as wide as a narrow place */ bust?: number };
/** Something that is alive: an object in 3D, or a person whose face speaks. */
export const Live = (all: Alive) => (isFace(all.name) ? <Person key={all.name} {...all} name={all.name} /> : <Thing {...all} name={all.name} />);

const looking = (show: RefObject<Stage | null>) => ({ onPointerMove: (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); show.current?.look(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); }, onPointerLeave: () => show.current?.look(0, 0) });
/** A teacher with a human face: lips that follow the letters, eyes that look and blink, a head and a scarf that move. It stands on the lower edge, where it fades. */
function Person({ name, className = "", mood = "calm", hold, bust = 1 }: Omit<Alive, "name"> & { name: Face }) {
  const { box, show, live } = useFace(name, mood, hold, bust);
  return (
    <div aria-hidden className={`relative ${className}`} {...looking(show)} onPointerDown={() => show.current?.nod()}>
      <div className="absolute inset-0 [container-type:size] mask-[linear-gradient(#000_84%,transparent_99%)]">
        <img {...sharp("3d", fileOf(name), /(^| )size-\d/.test(className) ? shownAt(className) : "320px")} decoding="sync" width={320} height={320} style={{ width: `calc(min(${bust * 100}cqw, 100cqh) * .969)` }} className={`absolute bottom-0 left-1/2 h-auto max-w-none -translate-x-1/2 ${live ? "invisible" : ""}`} />
        <div ref={box} className={`absolute inset-0 ${live ? "" : "invisible"}`} />
      </div>
    </div>
  );
}

/** One 3D object that is alive: it looks at the pointer and jumps when pressed. The still picture stands in until it is ready.
    The robot also has a `mood`, and through `hold` its mouth follows a voice; when its `name` changes, the other robot twirls in. */
function Thing({ name, className = "", size = 1, spin = 0, floor, shade = 0.13, mood, hold }: Omit<Alive, "name"> & { name: ModelName }) {
  const bot = BOTS.indexOf(name as Bot), { box, show, live } = useStage(bot < 0 ? [name] : [...BOTS], { spin, size, floor, shade, alone: bot >= 0 }, hold, Math.max(0, bot));
  useEffect(() => { if (live && bot >= 0) show.current?.go(bot); }, [live, bot, show]);
  useEffect(() => { if (live && mood) show.current?.mood(mood); }, [live, mood, show]);
  return (
    <div aria-hidden className={`relative ${className}`} {...looking(show)} onPointerDown={() => (mood ? show.current?.nod() : show.current?.push(5))}>
      <img {...sharp("3d", fileOf(name), "320px")} width={320} height={320} className={`art absolute inset-0 m-auto size-[88%] object-contain transition-opacity duration-300 ${live ? "opacity-0" : ""}`} />
      <div ref={box} className={`absolute inset-0 size-full mask-[linear-gradient(90deg,transparent,#000_11%,#000_89%,transparent)] transition-opacity duration-300 ${live ? "" : "opacity-0"}`} />
    </div>
  );
}
