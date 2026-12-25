"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePlace } from "@/lib/usePlace";
import { PageBones } from "./Bones";

const same = (path: string) => (path === "/home" ? "/" : path);
/** Stands around every page. Most pages are on the device before anybody presses, and change at once; when one is not, its outline answers the press instead of a page that seems to be stuck. */
export function Between({ children }: { children: React.ReactNode }) {
  const path = usePlace(), [next, setNext] = useState<{ from: string; to: string } | null>(null), to = next?.from === path ? next.to : null, at = useRef(0), was = useRef<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, off: ReturnType<typeof setTimeout>; setNext(null);
    const go = (href: string) => {
      const u = new URL(href, location.href); clearTimeout(timer); clearTimeout(off); if (u.origin !== location.origin || same(u.pathname) === same(path)) return;
      timer = setTimeout(() => { setNext({ from: path, to: same(u.pathname) }); off = setTimeout(() => setNext(null), 12_000); }, 170);
    };
    const hear = (e: Event) => go((e as CustomEvent<string>).detail);
    const press = (e: MouseEvent) => { const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null; if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank" || a.hasAttribute("download") || a.dataset.own !== undefined || a.pathname.startsWith("/app/")) return; go(a.href); };
    addEventListener("going", hear); document.addEventListener("click", press); return () => { clearTimeout(timer); clearTimeout(off); removeEventListener("going", hear); document.removeEventListener("click", press); };
  }, [path]);
  // Nothing came: the page that was left stands where it was.
  useLayoutEffect(() => { if (to) { at.current = scrollY; was.current = path; scrollTo(0, 0); } else if (was.current === path) scrollTo(0, at.current); if (!to) was.current = null; }, [to, path]);
  return <>{to && <PageBones path={to} />}<div className={to ? "hidden" : "contents"}>{children}</div></>;
}
