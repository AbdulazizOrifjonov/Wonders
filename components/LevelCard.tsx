"use client";
import Link from "next/link";
import { useProgress } from "@/lib/useProgress";
import type { Ui } from "@/lib/ui";
import { Art } from "./Art";
import { Icon } from "./Icon";

/** The way to the level test, on the home page until somebody has taken it; then the profile shows the level. */
export function LevelCard({ t, className = "" }: { t: Ui; className?: string }) {
  if (useProgress().test) return null;
  return <Link href="/level" className={`shine tap rise relative flex items-center gap-3 overflow-hidden rounded-3xl bg-linear-to-r from-[#1450c4] to-[#2f7bf5] p-4 text-white sm:gap-4 sm:pr-5 ${className}`}><Art name="ask" className="size-16 shrink-0 sm:size-18" /><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{t.levelTitle}</b><span className="mt-0.5 block text-white/85 text-pretty">{t.levelCard}</span></span><Icon name="caret-right" className="size-5" /></Link>;
}
