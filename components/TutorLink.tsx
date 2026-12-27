"use client";
import Link from "next/link";
import { usePlace } from "@/lib/usePlace";
import { BotArt } from "./BotArt";

/** The way to the AI teacher: a card in the side menu, a round button above the phone menu. */
export function TutorLink({ title, text }: { title: string; text: string }) {
  const path = usePlace(), here = path === "/tutor", hide = here || ["/search", "/practice", "/premium", "/library/scan", "/translate", "/battle", "/start", "/level", "/lesson", "/admin"].some((p) => path.startsWith(p));
  return (
    <>
      <Link href="/tutor" aria-current={here ? "page" : undefined} className={`group relative mt-auto hidden items-center gap-3 overflow-hidden rounded-3xl bg-linear-to-br from-navy to-fill p-4 pr-3 text-white transition-transform duration-300 hover:-translate-y-1 lg:flex ${here ? "outline-3 outline-offset-2 outline-sky" : ""}`}>
        <span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{title}</b><span className="mt-1 block text-sm text-white/80">{text}</span></span>
        <BotArt late className="-my-3 size-20 shrink-0 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110" /></Link>
      {!hide && <Link href="/tutor" aria-label={title} className="pop absolute right-3 bottom-[calc(100%+.75rem)] grid size-16 place-items-center rounded-full bg-linear-to-br from-navy to-fill shadow-[0_14px_30px_-10px_#0b2f83cc] active:scale-95 lg:hidden"><BotArt className="size-14" /></Link>}
    </>
  );
}
