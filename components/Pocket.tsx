"use client";
import { useEffect, useState } from "react";
import { keepAll, saves, sizes, throwAway, useCanKeep, useKeep, wished, type Keep } from "@/lib/keep";
import type { Ui } from "@/lib/ui";
import { fill } from "./Arena";
import { Icon } from "./Icon";

const MB = 1e6, mb = (n: number) => String(Math.max(1, Math.round(n / MB)));
function useSizes(on: boolean) { const [size, set] = useState<{ all: number; camera: number } | null>(null); useEffect(() => { let gone = false; if (on) sizes().then((x) => { if (!gone) set(x); }, () => {}); return () => { gone = true; }; }, [on]); return size; }
/** How far the download is. */
function Going({ keep, t }: { keep: Keep; t: Ui }) {
  const share = keep.all ? keep.done / keep.all : 0;
  return <div className="mt-4"><div role="progressbar" aria-label={t.pocket} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} className="h-3 overflow-hidden rounded-full bg-tint"><span className="block h-full origin-left rounded-full bg-fill transition-transform duration-500 ease-out" style={{ transform: `scaleX(${Math.max(0.02, share)})` }} /></div>
    <p role="status" className="mt-2 text-sm text-soft tabular-nums">{keep.state === "waiting" ? t.pocketWait : keep.all ? fill(t.pocketGoing, mb(keep.done), { m: mb(keep.all) }) : t.pocketGoing.split(":")[0] + "…"}</p></div>;
}

/** In the settings: the copy for the time without internet, its size, its progress, and the way to remove it. */
export function Pocket({ t }: { t: Ui }) {
  const keep = useKeep(), here = useCanKeep(), size = useSizes(here); if (!here) return null;
  const going = keep.state === "loading" || keep.state === "waiting", ready = keep.state === "ready";
  return (
    <section className="tile rise p-5 sm:p-6">
      <div className="flex items-center gap-3"><Icon name="download-simple" className="size-7 text-blue" /><h2 className="flex-1 text-lg font-semibold">{t.pocket}</h2>{ready && <Icon name="check" className="size-6 text-good" />}</div>
      <p className="mt-2 text-soft text-pretty">{ready ? t.pocketReady : t.pocketText}</p>
      {going && <Going keep={keep} t={t} />}
      {keep.state === "full" && <p role="alert" className="mt-3 flex gap-2 text-bad"><Icon name="warning-circle" className="mt-0.5 size-5" />{t.pocketFull}</p>}
      {!going && !ready && <button type="button" onClick={() => keepAll()} className="btn mt-4 w-full sm:w-auto"><Icon name="download-simple" className="size-5" />{t.pocketGet}{size && ` (${fill(t.mb, mb(size.all))})`}</button>}
      {ready && !keep.camera && size && <button type="button" onClick={() => keepAll(true)} className="chip mt-4"><Icon name="camera" className="size-5" />{t.pocketCamera} (+{fill(t.mb, mb(size.camera))})</button>}
      <p className="mt-4 flex gap-2 text-sm text-soft"><Icon name="info" className="mt-0.5 size-4 shrink-0" />{t.pocketNeeds}</p>
      {(going || ready) && <button type="button" onClick={throwAway} className="mt-3 flex min-h-11 items-center gap-2 text-sm font-medium text-soft hover:text-bad"><Icon name="trash" className="size-5" />{t.pocketDrop}</button>}
    </section>
  );
}

/** On the profile, only when the copy cannot come by itself: there is no room, or the phone was told to save internet. */
export function PocketStuck({ t }: { t: Ui }) {
  const keep = useKeep(), here = useCanKeep(), size = useSizes(here), going = keep.state === "loading" || keep.state === "waiting", [asked, setAsked] = useState(false);
  if (!here || keep.state === "ready" || wished() === "no" || !(keep.state === "full" || asked || (saves() && !going))) return null;
  return (
    <section className="tile rise mt-7 p-5 text-left sm:p-6">
      <div className="flex items-start gap-4"><span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-tint"><Icon name="download-simple" className="size-7 text-blue" /></span><div className="min-w-0 flex-1"><h2 className="text-lg leading-tight font-semibold">{t.pocket}</h2><p role={keep.state === "full" ? "alert" : undefined} className="mt-1 text-soft text-pretty">{keep.state === "full" ? t.pocketFull : t.pocketSaves}</p></div></div>
      {going ? <Going keep={keep} t={t} /> : <button type="button" onClick={() => { setAsked(true); keepAll(true); }} className="btn mt-4 w-full sm:w-auto"><Icon name="download-simple" className="size-5" />{t.pocketGet}{size && ` (${fill(t.mb, mb(size.all + size.camera))})`}</button>}
    </section>
  );
}
