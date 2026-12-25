"use client";
import Link from "next/link";
import { useState } from "react";
import { STEP } from "@/lib/practice";
import type { Ui } from "@/lib/ui";
import { fill } from "./Arena";
import { Art } from "./Art";
import { Icon } from "./Icon";

export type Way = "read" | "listen";
/** What a lesson of the road map consists of: the words always, a text to read or to hear, and an essay for those who want one. */
export function Setup({ level, step, words = STEP, t }: { level: string; step: number; words?: number; t: Ui }) {
  const [way, setWay] = useState<Way>("read"), [essay, setEssay] = useState(false), box = "flex items-center gap-4 rounded-3xl border-[1.5px] p-3 pr-4 text-left";
  return (
    <>
      <p className="mb-4 flex flex-wrap gap-2"><span className="rounded-full bg-tint px-3.5 py-1.5 text-sm font-semibold text-blue">{fill(t.wordsN, words)}</span><span className="rounded-full bg-tint px-3.5 py-1.5 text-sm font-semibold text-blue">{level}</span></p>
      <div className="space-y-3">
        <div className={`${box} border-sky bg-tint`}><Art name="links" className="size-16 shrink-0" /><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{t.lessonPlay}</b><span className="block text-sm text-soft">{fill(t.lessonPlayText, words)}</span></span><span className="text-sm font-semibold text-blue">{t.mustDo}</span></div>
        <button type="button" role="switch" aria-checked={essay} onClick={() => setEssay(!essay)} className={`tap w-full ${box} ${essay ? "border-sky bg-tint" : "border-line"}`}><Art name="pen" className="size-16 shrink-0" /><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{t.lessonEssay}</b><span className="block text-sm text-soft">{t.lessonEssayText}</span></span><span className="flex flex-col items-end gap-1.5"><span className="text-sm text-soft">{t.mayDo}</span><span aria-hidden className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${essay ? "bg-fill" : "bg-soft/40"}`}><span className={`size-6 rounded-full bg-white shadow transition-transform ${essay ? "translate-x-5" : ""}`} /></span></span></button>
      </div>
      <fieldset className="mt-5"><legend className="mb-2.5 font-medium">{t.chooseWay}</legend><div className="grid grid-cols-2 gap-3">{([["read", "book", t.wayRead], ["listen", "headphones", t.wayListen]] as const).map(([id, art, label]) => <button key={id} type="button" aria-pressed={way === id} onClick={() => setWay(id)} className={`tap flex flex-col items-center gap-1 rounded-3xl border-[1.5px] border-b-5 p-3 transition-colors ${way === id ? "border-deep bg-fill text-white" : "border-line bg-card"}`}><Art name={art} className="size-20" /><b className="font-semibold">{label}</b></button>)}</div></fieldset>
      <Link href={`/lesson?level=${level}&step=${step}&way=${way}${essay ? "&essay=1" : ""}`} className="btn mt-6 min-h-14 w-full text-lg"><Icon name="play" className="size-5" />{t.beginGo}</Link>
    </>
  );
}
