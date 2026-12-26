"use client";
import { useEffect, useRef, useState } from "react";
import { ESSAY_WORDS } from "@/content/readings";
import { MAX_ESSAY, used, wordCount } from "@/lib/essay";
import { api, useAway } from "@/lib/net";
import { received } from "@/lib/target";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { fill, turn } from "./Arena";
import { Rich } from "./Answer";
import { Art } from "./Art";
import { BotArt } from "./BotArt";
import { Icon } from "./Icon";

type Own = { was: string; now: string; note: string }[];
/** A short essay on the topic of the lesson. The AI answers with a mark and corrections; when it is busy the site's own check does what it can, and says so. */
export function Essay({ level, topic, words, t, locale, done }: { level: keyof typeof ESSAY_WORDS; topic: string; words: string[]; t: Ui; locale: Lang; done: () => void }) {
  const [text, setText] = useState(""), [state, setState] = useState<"write" | "wait" | "read" | "own" | "net">("write"), [marks, setMarks] = useState(""), [own, setOwn] = useState<Own>([]), stop = useRef<AbortController>(null), out = useRef<HTMLDivElement>(null);
  const away = useAway(), n = wordCount(text), need = ESSAY_WORDS[level], mine = used(text, words);
  useEffect(() => () => stop.current?.abort(), []);
  const check = async () => {
    const run = (stop.current = new AbortController()); let slips: Own | null = null; setState("wait"); setMarks(""); (document.activeElement as HTMLElement | null)?.blur(); setTimeout(() => out.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 150);
    const ask = async () => { const r = await api("/api/essay", { method: "POST", signal: run.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, topic, words, level, locale }) }); if (r.headers.get("Content-Type")?.includes("json")) { slips = r.ok ? (await r.json()).own : null; throw new Error("503"); } if (!r.ok) throw new Error(String(r.status)); return r; };
    try { await received(ask, (x) => { if (!run.signal.aborted) setMarks(x); }); if (!run.signal.aborted) setState("read"); }
    catch { if (run.signal.aborted) return; setMarks(""); if (slips) { setOwn(slips); setState("own"); } else setState("net"); }
  };
  return (
    <>
      <div className="flex items-center gap-4"><Art name="pen" className="size-20 shrink-0" /><div><h1 className="rise text-2xl font-bold">{t.lessonEssay}</h1><p className="text-soft">{t.essayTask}</p></div></div>
      <p lang="en" className="tile rise mt-3 p-4 text-lg font-medium text-pretty">{topic}</p>
      <p className="mt-4 mb-2 text-sm text-soft">{t.essayUse}</p><ul lang="en" className="no-bar flex gap-2 overflow-x-auto pb-1">{words.map((w) => { const on = mine.includes(w); return <li key={w} className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium ${on ? "bg-fill text-white" : "bg-tint"}`}>{on && <Icon name="check" className="size-4" />}{w}</li>; })}</ul>
      <textarea lang="en" value={text} maxLength={MAX_ESSAY} rows={8} aria-label={t.essayHere} placeholder={t.essayHere} readOnly={state === "wait"} onChange={(e) => setText(e.target.value)} className="mt-3 w-full resize-y rounded-3xl border-[1.5px] border-line bg-card p-4 text-lg leading-relaxed outline-none placeholder:text-soft/70 focus:border-sky" />
      <p className="mt-1 flex justify-between gap-3 text-sm text-soft"><span>{n > 0 && n < need ? fill(t.essayShort, need) : ""}</span><span className={`tabular-nums ${n >= need ? "font-semibold text-good" : ""}`}>{fill(t.essayLength, n, { m: String(need) })}</span></p>
      <div ref={out}>
        {state === "wait" && !marks && <p role="status" className="mt-4 flex items-center justify-center gap-3 font-medium"><BotArt className="float size-14" />{t.essayWait}</p>}
        {marks && <section aria-live="polite" className="tile rise mt-4 p-5 sm:p-6"><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Icon name="sparkle" className="size-5 text-blue" />{t.essayMarks}</h2><Rich text={marks} /></section>}
        {state === "own" && <section role="status" className="tile rise mt-4 p-5 sm:p-6"><p className="font-medium text-pretty">{away ? t.essayAway : t.essayOwn}</p>{own.length ? <ul className="mt-3 space-y-3">{own.map((x, i) => <li key={x.was} className="rise rounded-2xl bg-tint p-3.5" style={turn(i)}><s className="block text-bad">{x.was}</s><b className="block font-semibold text-good">{x.now}</b><span className="mt-1 block text-sm text-soft">{x.note}</span></li>)}</ul> : <p className="mt-2 text-soft">{t.essayNoSlips}</p>}<p className="mt-3 text-sm">{fill(t.essayUsed, mine.length)}</p></section>}
        {state === "net" && <p role="alert" className="mt-4 text-bad">{t.noNet}</p>}
      </div>
      <p className="mt-4 flex gap-2 text-sm text-soft"><Icon name="info" className="mt-0.5 size-4 shrink-0" />{t.essayNote}</p>
      <div className="mt-4 grid gap-3"><button type="button" disabled={n < need || state === "wait"} onClick={() => void check()} className={`btn min-h-14 w-full text-lg ${state === "read" || state === "own" ? "btn-soft" : ""}`}><Icon name="sparkle" className="size-5" />{t.essayCheck}</button><button type="button" onClick={done} className={`btn min-h-13 w-full ${state === "read" || state === "own" ? "" : "btn-soft"}`}>{state === "read" || state === "own" ? t.onward : t.skipIt}</button></div>
    </>
  );
}
