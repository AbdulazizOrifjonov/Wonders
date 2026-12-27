"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useGo } from "@/lib/going";
import { dated } from "@/lib/day";
import { asksPlan, greets, planAsked } from "@/lib/first";
import { week } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { useMe } from "@/lib/useMe";
import { useNow } from "@/lib/useNow";
import { useProgress } from "@/lib/useProgress";
import { fill } from "./Arena";
import { Art } from "./Art";
import { Icon } from "./Icon";
import { way } from "./Install";
import { Ring } from "./Ring";

/** The learner's plan, or the way to make one. A newcomer in the installed app is asked by itself, once. */
export function PlanCard({ t, className = "" }: { t: Ui; className?: string }) {
  const p = useProgress(), me = useMe(), now = useNow(), router = useGo(), { plan } = p, today = week(p, now)[6].count, short = (s: string) => (s === "zero" ? "0" : s === "master" ? t.lvl_master : s);
  const fresh = !plan && !p.cards.length && !p.saved.length && !p.games;
  useEffect(() => { if (!fresh || way() !== "none" || greets(p, me.user) || !asksPlan()) return; planAsked(); router.replace("/start"); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the app opens
  return (
    <Link href="/start" className={`tile tap rise flex items-center gap-3 p-4 sm:gap-4 sm:pr-5 ${className}`}>
      {plan ? <Ring share={today / p.goal} width={9} className="size-16 shrink-0 sm:size-18"><Art name="target" className="size-10 sm:size-11" /></Ring> : <Art name="target" className="size-16 shrink-0 sm:size-18" />}
      <span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{plan ? `${t.planYours}: ${short(plan.level)} → ${short(plan.goal)}` : t.planTitle}</b><span className="mt-0.5 block text-soft text-pretty">{plan ? `${fill(t.planToday, today, { m: String(p.goal) })} · ${t.planUntil.replace("{date}", dated(Date.parse(`${plan.until}T12:00:00`)))}` : t.planCard}</span></span><Icon name="caret-right" className="size-5 text-soft" /></Link>
  );
}
