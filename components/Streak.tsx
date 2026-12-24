"use client";
import Link from "next/link";
import { streak } from "@/lib/progress";
import { useProgress } from "@/lib/useProgress";
import { Art } from "./Art";
import { Count } from "./Count";

/** The pill at the top right of the home page. */
export function Streak({ label }: { label: string }) {
  const p = useProgress();
  return <Link href="/profile" className="tile tap flex items-center gap-2 rounded-full py-1.5 pr-4 pl-2 font-semibold sm:pr-5"><Art name="flame" className="size-8" /><Count to={streak(p, Date.now())} /><span className="sr-only font-normal text-soft sm:not-sr-only">{label}</span></Link>;
}
