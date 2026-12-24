"use client";
import { useEffect, useRef, useState } from "react";

/** A long list comes in parts, so that its page opens as fast as a short one: the first rows at once, the next ones well before the reader gets to them. Put `end` on an element right after the rows. */
export function useMore(total: number, first = 20, step = 60) {
  const [n, setN] = useState(first), end = useRef<HTMLLIElement>(null), more = n < total;
  useEffect(() => {
    if (!more || !end.current) return;
    const watch = new IntersectionObserver((seen) => { if (seen.some((x) => x.isIntersecting)) setN((v) => v + step); }, { rootMargin: "1200px" });
    watch.observe(end.current); return () => watch.disconnect();
  }, [more, n, step]);
  return { n, more, end };
}
