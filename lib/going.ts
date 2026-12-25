"use client";
import { useRouter } from "next/navigation";
import { useMemo } from "react";

/** The page is about to change without a press on a link: components/Between.tsx hears of it and shows the outline of the next page if that one takes long. */
export const going = (href: string) => { dispatchEvent(new CustomEvent("going", { detail: href })); };
/** The router of Next.js, which tells of it. */
export function useGo() {
  const r = useRouter();
  return useMemo(() => ({ back: () => r.back(), push: (href: string) => { going(href); r.push(href); }, replace: (href: string, how?: { scroll?: boolean }) => { going(href); r.replace(href, how); } }), [r]);
}
