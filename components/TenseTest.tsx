"use client";
import { useState } from "react";
import { shuffle } from "@/lib/practice";
import type { Ui } from "@/lib/ui";
import { Quiz, type Question } from "./Answer";
import { Art } from "./Art";

/** Ten questions picked from the exercises of all tenses, new ones each time. */
export function TenseTest({ pool, t }: { pool: Question[]; t: Ui }) {
  const [run, setRun] = useState<{ n: number; items: Question[] } | null>(null), [done, setDone] = useState(0);
  const start = () => { setDone(0); setRun((r) => ({ n: (r?.n ?? 0) + 1, items: shuffle(pool.filter((q) => !r?.items.includes(q))).slice(0, 10) })); };
  return (
    <section className="tile rise overflow-hidden p-5 sm:p-7">
      <div className="flex items-center gap-4"><div className="flex-1"><h2 className="text-xl font-semibold sm:text-2xl">{t.tenseTest}</h2><p className="mt-1 text-soft">{t.tenseTestText}</p></div><Art name="target" className="size-20 shrink-0 sm:size-24" /></div>
      <div className="mt-4">{run && <Quiz key={run.n} items={run.items} t={t} onAnswer={() => setDone((d) => d + 1)} />}</div>
      {(!run || done === run.items.length) && <button type="button" onClick={start} className="btn mt-4">{run ? t.tenseTestMore : t.tenseTestGo}</button>}
    </section>
  );
}
