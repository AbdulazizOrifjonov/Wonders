import { picFile, sharp, shownAt } from "@/lib/art";
import type { ModelName } from "@/lib/models";

/** A 3D object of Wonders. (It used to fly from the card to the page behind it. For that React held the new page back until its pictures had come, up to a second.) */
export function Art({ name, className = "", late = false }: { name: ModelName; className?: string; /** loads only when it is seen */ late?: boolean }) {
  return <img {...sharp("3d", `${name}.webp`, shownAt(className))} width={320} height={320} loading={late ? "lazy" : undefined} className={`art select-none object-contain ${className}`} />;
}

/** The 3D picture of a word. */
export const Pic = ({ icon, className = "size-14" }: { icon: string; className?: string }) => <img {...sharp("emoji", picFile(icon), shownAt(className))} width={320} height={320} loading="lazy" className={`art select-none object-contain ${className}`} />;
