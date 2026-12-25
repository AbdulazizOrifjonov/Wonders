"use client";
import { useEffect, useRef } from "react";
import { money } from "@/lib/plans";

/** A number that counts up to its value. The text is written straight to the page, so React renders once. */
export function Count({ to, className }: { to: number; className?: string }) {
  const box = useRef<HTMLSpanElement>(null), shown = useRef(0);
  useEffect(() => {
    const from = shown.current, start = performance.now();
    const put = (n: number) => { shown.current = n; if (box.current) box.current.textContent = money(n); };
    if (from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) return put(to);
    let frame = requestAnimationFrame(function tick(now) {
      const part = Math.min(1, (now - start) / 900);
      put(Math.round(from + (to - from) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <span ref={box} className={`tabular-nums ${className ?? ""}`} suppressHydrationWarning>{0}</span>;
}
