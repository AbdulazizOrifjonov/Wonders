"use client";
import { fileOf, sharp, shownAt } from "@/lib/art";
import type { Look } from "@/lib/looks";
import { useBot } from "@/lib/useBot";
import { LIGHT } from "./Looks";

/** One of the people in a round window; `className` gives the size. */
export const Round = ({ name, className = "", late }: { name: Look; className?: string; late?: boolean }) => (
  <span className={`inline-block shrink-0 overflow-hidden rounded-full ${LIGHT} ${className}`}><img {...sharp("3d", fileOf(name), shownAt(className))} width={320} height={320} loading={late ? "lazy" : undefined} className="art size-full translate-y-[4%] scale-110 object-contain select-none" /></span>
);
/** The picture of the chosen teacher. */
export const BotArt = (look: { className?: string; late?: boolean }) => <Round name={useBot()} {...look} />;
