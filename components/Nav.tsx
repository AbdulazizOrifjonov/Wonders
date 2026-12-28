"use client";
import Link from "next/link";
import { useState } from "react";
import { useMe } from "@/lib/useMe";
import { useNameDue } from "@/lib/useNameDue";
import { usePosts } from "@/lib/useNews";
import { usePlace } from "@/lib/usePlace";
import { useUpdate } from "@/lib/useUpdate";
import { Dot } from "./Dot";
import { Icon } from "./Icon";

export type NavLink = { href: string; label: string; icon: string; /** only in the wide menu: a phone has room for five */ wide?: true };
/** Pages that belong to a section but live at another address. */
const INSIDE: [prefix: string, section: string][] = [["/library", "/library"], ["/practice", "/library"], ["/search", "/search"], ["/word", "/search"], ["/battle", "/battle"], ["/journey", "/journey"], ["/lesson", "/journey"], ["/start", "/profile"], ["/level", "/profile"], ["/profile", "/profile"], ["/settings", "/profile"], ["/sources", "/profile"], ["/support", "/profile"], ["/install", "/profile"], ["/admin", "/profile"], ["/tutor", "/tutor"]];

export function Nav({ links, news, name, post }: { links: NavLink[]; /** what the red point at the profile says: a new version, a username that is still to be chosen, or something the owner has written */ news: string; name: string; post: string }) {
  const path = usePlace(), { photo } = useMe(), { dot } = useUpdate(), due = useNameDue(), { unread } = usePosts(), [pressed, press] = useState({ from: "", to: "" }); // the pill answers the finger, the page follows
  const section = pressed.from === path ? pressed.to : (INSIDE.find(([prefix]) => path.startsWith(prefix))?.[1] ?? "/home");
  const at = links.findIndex((l) => l.href === section), small = links.filter((l) => !l.wide).findIndex((l) => l.href === section);
  return (
    <nav className="relative grid flex-1 grid-cols-5 lg:block lg:flex-none">
      {/* The light pill glides to the open section; it is moved by CSS, so a loading page cannot make it stutter. */}
      <span aria-hidden className={`absolute top-0 left-0 grid h-full w-1/5 place-items-center transition-[transform,opacity] duration-300 ease-out [transform:translateX(calc(var(--small)*100%))] lg:h-14 lg:w-full lg:[transform:translateY(calc(var(--at)*4rem))] ${small < 0 ? "max-lg:opacity-0" : ""} ${at < 0 ? "lg:opacity-0" : ""}`} style={{ "--at": Math.max(0, at), "--small": Math.max(0, small) } as React.CSSProperties}><span className="h-13 w-[97%] rounded-2xl bg-tint lg:size-full" /></span>
      {links.map(({ href, label, icon, wide }) => (
        <Link key={href} href={href} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (href === "/home" && path === "/") { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); } /* the app opened here */ else press({ from: path, to: href }); }} aria-current={href === section ? "page" : undefined}
          className={`relative ${wide ? "hidden lg:flex" : "flex"} min-w-0 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-medium transition-colors duration-300 lg:mb-2 lg:h-14 lg:flex-row lg:gap-4 lg:px-5 lg:py-0 lg:text-lg ${href === section ? "text-blue" : "text-soft hover:text-ink"}`}>
          <span className="relative">{photo && href === "/profile" ? <img src={photo} alt="" className={`size-6 rounded-full object-cover outline-2 lg:size-7 ${href === section ? "outline-fill dark:outline-sky" : "outline-line"}`} /> : <Icon name={icon} className="size-6 lg:size-7" />}{(dot || due || unread) && href === "/profile" && <Dot says={dot ? news : due ? name : post} />}</span><span className="max-w-full truncate max-[380px]:tracking-tight max-[340px]:text-[10px]">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
