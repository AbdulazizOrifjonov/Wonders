"use client";
import Link from "next/link";
import { useState } from "react";
import { Pic } from "./Art";
import { Find } from "./Find";
import { Icon } from "./Icon";

export function TopicList({ topics, find, none }: { topics: { id: string; icon: string; title: string; sub: string; words: string[] }[]; find: string; none: string }) {
  const [q, setQ] = useState("");
  const ask = q.trim().toLowerCase(), shown = topics.filter((x) => !ask || [x.title, ...x.words].some((w) => w.toLowerCase().includes(ask)));
  return (
    <div className="mx-auto max-w-3xl">
      <Find value={q} set={setQ} label={find} />
      <ol className="space-y-3">{shown.map((x, i) => (
        <li key={x.id} className="rise" style={{ "--i": i } as React.CSSProperties}><Link href={`/topics/${x.id}`} className="tile tap flex items-center gap-4 px-4 py-3 sm:px-6"><span className="w-6 text-center font-display font-semibold text-blue">{topics.indexOf(x) + 1}</span><Pic icon={x.icon} className="size-14" /><span className="min-w-0 flex-1"><b className="block text-lg font-semibold sm:text-xl">{x.title}</b><span className="text-soft">{x.sub}</span></span><Icon name="caret-right" className="size-5 text-soft" /></Link></li>))}</ol>
      {!shown.length && <p className="py-10 text-center text-soft">{none}</p>}
    </div>
  );
}
