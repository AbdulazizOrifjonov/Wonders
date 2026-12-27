"use client";
import Link from "next/link";
import { dated } from "@/lib/day";
import type { Fight } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { castOf } from "@/lib/cast";
import { photoOf } from "@/lib/useMe";
import { Gift } from "./Arena";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";

/** Games that are over; a press calls the same person again. */
export function Fights({ list, t }: { list: Fight[]; t: Ui }) {
  return (
    <ul className="space-y-3">{list.map((f) => { const even = f.mine === f.theirs && !f.won; return (
      <li key={f.id}><Link href={f.how === "party" ? "/battle?go=party" : f.how === "bot" ? `/battle?go=bot${castOf(f.user) ? `&who=${castOf(f.user)}` : ""}` : `/battle?go=friend&to=${f.user}`} className="tile tap flex items-center gap-3 p-3 pr-4">{f.how === "party" ? <span className="grid size-13 shrink-0 place-items-center rounded-full bg-tint"><Icon name="users" className="size-7 text-blue" /></span> : <Avatar photo={f.how === "bot" ? null : photoOf(f)} look={f.look} className="size-13" />}
        <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{f.how === "party" ? t.party : f.name || `@${f.user}`}</b><span className={`text-sm font-semibold ${f.won ? "text-good" : even ? "text-soft" : "text-bad"}`}>{f.won ? t.wonIt : even ? t.evenIt : t.lostIt}</span><span className="text-sm text-soft"> · {f.how === "bot" ? `${t.aiPlayer} · ` : ""}{dated(f.at)}</span></span>
        <span className="flex flex-col items-end"><b className="text-xl font-bold whitespace-nowrap tabular-nums">{f.mine} : {f.theirs}</b>{!!f.stars && <Gift n={f.stars} className="text-sm" />}</span></Link></li>); })}</ul>
  );
}
