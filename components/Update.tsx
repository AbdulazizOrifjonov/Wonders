"use client";
import { useEffect } from "react";
import { RELEASE } from "@/content/release";
import { written } from "@/lib/day";
import type { Ui } from "@/lib/ui";
import { seen, update, useUpdate } from "@/lib/useUpdate";
import { fill } from "./Arena";
import { Dot } from "./Dot";
import { Icon } from "./Icon";
import { Renew } from "./Renew";

type Of = { t: Ui; locale: "uz" | "ru" | "en" };
/** "27-dekabr, 17:40" */
const moment = (at: number, l: Of["locale"]) => `${written(at, l)}, ${new Date(at).toTimeString().slice(0, 5)}`;
const Spin = () => <Icon name="arrows-clockwise" className="size-5 animate-spin" />;

/** At the top of the profile, where the red point leads: a newer version is there, or the app has just renewed itself, and what it brings. */
export function UpdateCard({ t, locale }: Of) {
  const { newer, done, mine, step } = useUpdate(), own = done && !newer; useEffect(() => { if (own) seen(); }, [own]);
  if (!newer && !done) return null;
  const load = step === "load", what = (newer?.what ?? RELEASE)[locale];
  return (
    <section role="status" className="tile rise mt-7 p-5 sm:p-6">
      <div className="flex items-center gap-4"><span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-tint"><Icon name={newer ? "arrows-clockwise" : "check"} className="size-8 text-blue" /></span><div className="min-w-0 flex-1"><h2 className="text-xl leading-tight font-semibold">{newer ? t.updNew : t.updDone}</h2><p className="mt-0.5 text-sm text-soft">{moment(newer?.at ?? mine, locale)}</p></div></div>
      <ul className="mt-4 space-y-2.5">{what.map((x) => <li key={x} className="flex gap-2.5 leading-snug"><Icon name="check" className="mt-0.5 size-5 shrink-0 text-good" /><span className="min-w-0 text-pretty">{x}</span></li>)}</ul>
      {newer && <button type="button" onClick={update} disabled={load} className="btn mt-5 w-full text-lg">{load ? <Spin /> : <Icon name="arrows-clockwise" className="size-5" />}{load ? t.updLoad : t.freshGo}</button>}
      {newer && step === "fail" && <p className="mt-3 text-sm text-bad">{t.updFail}</p>}
    </section>
  );
}
/** Among the other lines of the profile, always there. */
export function UpdateRow({ t, locale }: Of) {
  const { newer, mine, step, dot, old } = useUpdate(), load = step === "load";
  return (
    <>
      <li className="tile flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 py-2 pr-3 pl-5 text-lg sm:gap-x-4">
        <span className="relative shrink-0"><Icon name="arrows-clockwise" className="size-7 text-blue" />{dot && <Dot />}</span>
        <span className="flex-[1_1_6.7rem] leading-tight">{t.updateApp}<span role="status" className={`mt-0.5 block text-sm ${step === "fail" ? "text-bad" : "text-soft"}`}>{load ? t.updLoad : step === "fail" ? t.updFail : newer ? t.updNew : step === "same" ? t.updSame : mine ? fill(t.updMine, moment(mine, locale)) : ""}</span></span>
        <button type="button" onClick={update} disabled={load} aria-label={t.updateApp} className={`btn ml-auto shrink-0 px-4 text-base ${newer ? "" : "btn-soft"}`}>{load ? <Spin /> : t.freshGo}</button>
      </li>
      {old && <li className="tile p-5"><Renew t={t} /></li>}
    </>
  );
}
