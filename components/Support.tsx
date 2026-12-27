"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { phone } from "@/lib/phone";
import { empty, parse, type Progress } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { forgetCopy } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { BotArt } from "./BotArt";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

export type Question = { id: string; ask: string; answer: string; href?: string; go?: string };
export type Part = { id: string; title: string; icon: string; items: Question[] };

export function Support({ parts, t }: { parts: Part[]; t: Ui }) {
  const [find, setFind] = useState(""), q = find.trim().toLowerCase();
  const shown = parts.map((p) => ({ ...p, items: p.items.filter((x) => !q || `${x.ask} ${x.answer}`.toLowerCase().includes(q)) })).filter((p) => p.items.length);
  return (
    <div className="mx-auto max-w-3xl">
      <label className="rise flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] border-line bg-card px-4 focus-within:border-sky"><Icon name="magnifying-glass" className="size-6 text-blue" /><input value={find} onChange={(e) => setFind(e.target.value)} placeholder={t.helpFind} aria-label={t.helpFind} className="min-w-0 flex-1 bg-transparent outline-none" /></label>
      {shown.map((p, i) => (
        <section key={p.id} className={`mt-6 ${i > 1 ? "later" : "rise"}`} style={{ "--i": i + 1 } as React.CSSProperties}>
          <h2 className="mb-3 flex items-center gap-2 px-1 font-semibold"><Icon name={p.icon} className="size-5 text-blue" />{p.title}</h2>
          <div className="space-y-2">{p.items.map((x) => (
            <details key={x.id} id={x.id} open={!!q} className="tile"><summary className="flex min-h-14 items-center gap-3 px-5 py-3 text-lg font-medium"><span className="flex-1">{x.ask}</span><Icon name="caret-right" className="chevron size-5 shrink-0 text-soft" /></summary>
              <div className="px-5 pb-5"><p className="max-w-prose leading-relaxed text-soft">{x.answer}</p>{x.href && x.go && <Link href={x.href} className="chip mt-3">{x.go}<Icon name="arrow-right" className="size-4" /></Link>}</div></details>))}</div>
        </section>))}
      <Link href={`/tutor${q ? `?ask=${encodeURIComponent(find.trim())}` : ""}`} className="tile tap mt-6 flex items-center gap-3 overflow-hidden p-4 sm:gap-4 sm:p-5"><BotArt className="-my-2 size-16 shrink-0 sm:size-20" /><span className="min-w-0 flex-1"><b className="block text-xl font-semibold">{t.askTutor}</b><span className="text-soft">{t.tutorLead}</span></span><Icon name="caret-right" className="size-5 shrink-0 text-soft" /></Link>
      <MyData t={t} />
    </div>
  );
}

/** Copy, restore and delete everything this browser keeps. */
function MyData({ t }: { t: Ui }) {
  const progress = useProgress(), file = useRef<HTMLInputElement>(null);
  const [sure, setSure] = useState<"drop" | Progress | null>(null), [said, setSaid] = useState("");
  const save = () => { const name = `wonders-${new Date().toISOString().slice(0, 10)}.json`, text = JSON.stringify({ wonders: 1, ...progress }, null, 1); if (phone()) return phone()!.save(name, text); const a = document.createElement("a"), url = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  const load = async (f?: File) => { if (!f) return; const raw = f.size < 20_000_000 ? await f.text() : ""; let ours = false; try { ours = JSON.parse(raw)?.wonders === 1; } catch { /* not JSON */ } if (ours) setSure(parse(raw)); else setSaid(t.badFile); };
  const go = () => {
    if (sure === "drop") { update(() => empty); forgetCopy(); try { ["wonders.progress", "wonders.rate"].forEach((k) => localStorage.removeItem(k)); sessionStorage.removeItem("wonders.tutor"); } catch { /* nothing kept */ } void fetch("/api/tutor", { method: "DELETE" }).catch(() => {}); setSaid(t.dropped); }
    else if (sure) { update(() => sure); setSaid(t.loaded.replace("{n}", String(sure.saved.length)).replace("{m}", String(sure.groups.length))); }
    setSure(null);
  };
  const row = "flex min-h-18 w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-tint";
  return (
    <section id="data" className="later mt-8 scroll-mt-6">
      <h2 className="mb-3 flex items-center gap-2 px-1 font-semibold"><Icon name="folder-simple" className="size-5 text-blue" />{t.myData}</h2>
      <div className="tile divide-y divide-line overflow-hidden">
        <button type="button" onClick={save} className={row}><Icon name="download-simple" className="size-6 text-blue" /><span><b className="block font-semibold">{t.copyData}</b><span className="text-sm text-soft">{t.copyText}</span></span></button>
        <button type="button" onClick={() => file.current?.click()} className={row}><Icon name="upload-simple" className="size-6 text-blue" /><span><b className="block font-semibold">{t.loadData}</b><span className="text-sm text-soft">{t.loadText}</span></span></button>
        <button type="button" onClick={() => setSure("drop")} className={row}><Icon name="trash" className="size-6 text-bad" /><span><b className="block font-semibold text-bad">{t.dropData}</b><span className="text-sm text-soft">{t.dropText}</span></span></button>
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
      <p role="status" className="mt-3 px-1 font-medium">{said}</p>
      <Sheet open={sure !== null} onClose={() => setSure(null)} title={sure === "drop" ? t.dropData : t.loadData} close={t.close}>
        <p className="leading-relaxed">{sure === "drop" ? t.dropText : t.loadSure}</p>
        <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setSure(null)} className="btn btn-soft flex-1">{t.cancel}</button><button type="button" onClick={go} className={`btn flex-1 ${sure === "drop" ? "border-bad bg-bad hover:bg-bad" : ""}`}>{sure === "drop" ? t.dropGo : t.loadGo}</button></div>
      </Sheet>
    </section>
  );
}
