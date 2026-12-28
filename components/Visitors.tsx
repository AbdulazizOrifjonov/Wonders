"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminText } from "@/content/admin";
import { admin, type Answers } from "@/lib/admin";
import { money } from "@/lib/plans";
import { Bone } from "./Bones";
import { Icon } from "./Icon";
import { isHere } from "./PersonCard";
import { agoText } from "./Users";

type List = Answers["guests"];
const SHORT = 6;

/** Every phone and computer that has opened Wonders, those who were here last first, also without a username. `short`: only the first few. `round` grows when the panel is read anew, `beat` when somebody has come or gone. */
export function Visitors({ a, locale, short, round, beat, total, today, fresh, onAll }: { a: AdminText; locale: "uz" | "ru" | "en"; short?: boolean; round: number; beat: number; /** all that ever came */ total: number; today: number; fresh: number; onAll?: () => void }) {
  const [got, setGot] = useState<List | string | null>(null), [busy, setBusy] = useState(false), turn = useRef(0), list = got && typeof got === "object" ? got : null;
  const load = useCallback(async (from = 0) => {
    const mine = from ? ++turn.current : turn.current, next = await admin("guests", { from }); if (mine !== turn.current) return;
    setGot((was) => { const old = was && typeof was === "object" ? was.guests : null; if (typeof next === "string") return old ? was : next; if (!old) return next; const [first, then] = from ? [old, next.guests] : [next.guests, old]; return { ...next, guests: [...first, ...then.filter((g) => !first.some((x) => x.id === g.id))] }; }); // the pages that were opened stay open
  }, []);
  useEffect(() => void load(), [load, round, beat]);
  const kinds = { android: "Android", apple: "iPhone, iPad", windows: "Windows", other: a.kindOther }, ways = { app: a.wayApp, home: a.wayHome, tab: a.wayTab }, tongues = { uz: a.inUz, ru: a.inRu, en: a.inEn }, low = (s: string) => (locale === "en" ? s : s.toLowerCase()), rows = list ? (short ? list.guests.slice(0, SHORT) : list.guests) : [], lost = list ? total - list.all : 0;
  return (
    <section className="tile p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h2 className="text-lg font-semibold">{short ? a.lately : a.visitors}</h2><p aria-live="polite" className="font-medium text-blue tabular-nums">{a.todayN.replace("{n}", money(today)).replace("{m}", money(fresh))}</p></div>
      {!short && <p className="mt-1 max-w-[70ch] text-sm text-soft text-pretty">{a.visitorsNote}</p>}
      {!got ? <div aria-busy className="bones mt-5 space-y-5">{[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-4"><Bone className="size-12 shrink-0 rounded-full" /><span className="flex-1 space-y-2.5"><Bone className="h-4 w-2/5" /><Bone className="h-3 w-3/5" /></span></div>)}</div>
        : !list ? <p role="alert" className="mt-5 text-bad">{a.net}</p> : !rows.length ? <p className="mt-5 text-soft">{a.nobodyCame}</p> : (
          <ul className="mt-2 divide-y divide-line">{rows.map((g) => { const ago = list.now - g.seen, here = isHere(ago); return (
            <li key={g.id} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3.5 py-3 sm:px-2">
              <span className="relative grid size-12 place-items-center rounded-full bg-tint text-blue"><Icon name={g.kind === "windows" || g.kind === "other" ? "desktop" : "device-mobile"} />{here && <span aria-hidden className="absolute right-0 bottom-0 size-3.5 rounded-full border-2 border-card bg-good" />}</span>
              <span className="min-w-0"><span className="flex flex-wrap items-center gap-x-2 gap-y-1"><b className="font-semibold">{g.kind ? kinds[g.kind] : a.kinds}</b>{g.fresh && <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-semibold text-white">{a.isNew}</span>}</span><span className="block text-sm text-soft text-pretty">{g.way && g.tongue ? [ways[g.way], low(tongues[g.tongue]), g.named && a.hasName].filter(Boolean).join(", ") : a.noHow}</span></span>
              <span className={`text-right text-sm whitespace-nowrap ${here ? "font-medium text-good" : "text-soft"}`}>{agoText(ago, a)}</span>
            </li>); })}</ul>)}
      {short ? list && list.all > SHORT && <a href="#users" onClick={onAll} className="btn btn-soft mt-4 w-full">{a.everybody}</a>
        : list && (list.guests.length < list.all ? <button type="button" disabled={busy} aria-busy={busy} onClick={async () => { setBusy(true); await load(list.guests.length); setBusy(false); }} className="btn btn-soft mt-4 w-full">{a.more}</button> : lost > 0 && <p className="mt-4 border-t border-line pt-4 text-sm text-soft text-pretty">{a.older.replace("{n}", money(lost))}</p>)}
    </section>
  );
}
