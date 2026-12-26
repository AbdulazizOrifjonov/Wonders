import { fileOf, picFile, sharp, SHOT, shownAt } from "@/lib/art";
import type { ModelName } from "@/lib/models";
import type { Look } from "@/lib/looks";
import { Icon } from "./Icon";

/** What lies in public/3d: the objects of lib/models.ts, and the people. */
export type Picture = ModelName | Look;
/** A 3D object of Wonders. (It used to fly from the card to the page behind it. For that React held the new page back until its pictures had come, up to a second.) */
export function Art({ name, className = "", late = false }: { name: Picture; className?: string; /** loads only when it is seen */ late?: boolean }) {
  return <img {...sharp("3d", fileOf(name), shownAt(className))} width={320} height={320} loading={late ? "lazy" : undefined} className={`art select-none object-contain ${className}`} />;
}

/** A 3D object that turns to the right without end and gently rises and sinks. It is a small moving picture, so the phone has nothing to calculate;
    whoever asked for less motion sees it stand still. */
export function Turning({ name, className = "" }: { name: "crown"; className?: string }) {
  return (
    <span aria-hidden className={`pop block ${className}`}><picture className="bob block">
      <source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcSet={`/3d/${name}Turning.avif${SHOT["3d"]}`} />
      <img src={`/3d/160/${name}.webp${SHOT["3d"]}`} alt="" draggable={false} width={200} height={168} className="art h-auto w-full select-none object-contain" />
    </picture></span>
  );
}

/** The 3D picture of a word; a person, or a word that has no thing to show, gets an icon of public/icons.svg on a light tile. */
export const Pic = ({ icon, className = "size-14" }: { icon: string; className?: string }) => /^[a-z]/.test(icon) ? <span aria-hidden className={`grid shrink-0 place-items-center rounded-[24%] bg-linear-to-b from-tint to-haze text-blue dark:to-tint ${className}`}><Icon name={icon} className="size-[64%]" /></span> : <img {...sharp("emoji", picFile(icon), shownAt(className))} width={320} height={320} loading="lazy" className={`art select-none object-contain ${className}`} />;
