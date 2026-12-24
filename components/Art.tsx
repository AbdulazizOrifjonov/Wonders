import { ViewTransition } from "react";
import { picFile, sharp, shownAt } from "@/lib/art";
import type { ModelName } from "@/lib/models";

/** A 3D object of Wonders. With `fly`, it glides from the card to the page that the card opens. */
export function Art({ name, className = "", fly = false, late = false }: { name: ModelName; className?: string; fly?: boolean; /** loads only when it is seen */ late?: boolean }) {
  const img = <img {...sharp("3d", `${name}.webp`, shownAt(className))} width={320} height={320} loading={late ? "lazy" : undefined} className={`art select-none object-contain ${className}`} />;
  return fly ? <ViewTransition name={`art-${name}`} default="none" share="morph">{img}</ViewTransition> : img;
}

/** The 3D picture of a word. */
export const Pic = ({ icon, className = "size-14" }: { icon: string; className?: string }) => <img {...sharp("emoji", picFile(icon), shownAt(className))} width={320} height={320} loading="lazy" className={`art select-none object-contain ${className}`} />;
