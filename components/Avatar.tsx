"use client";
import { useState } from "react";
import type { Face } from "@/lib/progress";
import type { FrameId } from "@/lib/stars";
import { Art } from "./Art";

/** The round picture of a learner: the photo they have chosen, or their 3D figure. `className` gives the size, `size-14` for one. */
export function Avatar({ photo, look, here, frame, className = "size-14" }: { photo: string | null; look: Face; /** a green dot: in the app now */ here?: boolean; /** bought with stars (lib/stars.ts) */ frame?: FrameId | ""; className?: string }) {
  const [lost, setLost] = useState<string | null>(null);
  return (
    <span className={`relative block shrink-0 rounded-full ${frame ? `frame frame-${frame}` : ""} ${className}`}>
      <span className="grid size-full place-items-end overflow-hidden rounded-full border-2 border-white bg-[radial-gradient(90%_90%_at_50%_15%,#fff_0%,#cfe0ff_55%,#8fb6fb_100%)] bg-origin-border shadow-[0_8px_20px_-10px_#0b2f83cc] dark:border-sky/60 dark:bg-[radial-gradient(90%_90%_at_50%_15%,#3f74dc_0%,#1c47a0_55%,#0f2a68_100%)]">
        {photo && lost !== photo ? <img src={photo} alt="" draggable={false} onError={() => setLost(photo)} className="pop size-full object-cover" /> : <Art name={look} className={`${className} translate-y-[4%] scale-110`} />}</span>
      {here !== undefined && <span aria-hidden className={`absolute right-[6%] bottom-[6%] size-[22%] max-h-5 min-h-3 max-w-5 min-w-3 rounded-full border-2 border-card ${here ? "bg-good" : "bg-soft"}`} />}
    </span>
  );
}
