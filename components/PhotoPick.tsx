"use client";
import { useEffect, useRef, useState } from "react";
import { openable } from "@/lib/heic";
import { inside, shrink, type Place } from "@/lib/photo";
import type { Ui } from "@/lib/ui";
import { setPhoto, useMe } from "@/lib/useMe";
import { Icon } from "./Icon";

/** Chooses the learner's own picture: from the phone or the camera, then moved and enlarged inside a round window. The picture itself never leaves the phone, only the small copy does. */
export function PhotoPick({ t, small }: { t: Ui; /** a side matter in a form, not the first button of the window */ small?: boolean }) {
  const me = useMe(), file = useRef<HTMLInputElement>(null), img = useRef<HTMLImageElement>(null), hand = useRef<{ x: number; y: number; from: Place } | null>(null);
  const [src, setSrc] = useState<string | null>(null), [size, setSize] = useState<[number, number] | null>(null), [place, setPlace] = useState<Place>({ zoom: 1, x: 0, y: 0 }), [state, setState] = useState<"open" | "bad" | null>(null), turn = useRef(0);
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  /** Every kind of picture is welcome (lib/heic.ts). */
  const take = async (f?: File) => { if (!f) return; const mine = ++turn.current; setState("open"); setSize(null); setPlace({ zoom: 1, x: 0, y: 0 }); const good = await openable(f); if (mine !== turn.current) return; setState(good ? null : "bad"); if (good) setSrc(URL.createObjectURL(good)); };
  const move = (next: Place) => { if (size) setPlace(inside(...size, next)); }, wide = size ? size.map((s) => (s / Math.min(...size)) * 100) : [100, 100];
  if (src) return (
    <div className="w-full text-center">
      <div className="relative mx-auto size-64 touch-none overflow-hidden rounded-full border-4 border-fill bg-tint select-none dark:border-sky" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hand.current = { x: e.clientX, y: e.clientY, from: place }; }} onPointerUp={() => { hand.current = null; }} onPointerCancel={() => { hand.current = null; }}
        onPointerMove={(e) => { const h = hand.current, w = e.currentTarget.clientWidth; if (h) move({ zoom: place.zoom, x: h.from.x + (e.clientX - h.x) / w, y: h.from.y + (e.clientY - h.y) / w }); }} onWheel={(e) => move({ ...place, zoom: place.zoom - e.deltaY / 500 })}>
        <img ref={img} src={src} alt="" draggable={false} onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} onError={() => { setSrc(null); setState("bad"); }} className="absolute top-1/2 left-1/2 max-w-none" style={{ width: `${wide[0]}%`, height: `${wide[1]}%`, transform: `translate(-50%, -50%) translate(${place.x * (10000 / wide[0])}%, ${place.y * (10000 / wide[1])}%) scale(${place.zoom})` }} /></div>
      <p className="mx-auto mt-3 max-w-xs text-sm text-soft">{t.photoMove}</p>
      <label className="mx-auto mt-3 flex max-w-xs items-center gap-3"><Icon name="magnifying-glass" className="size-5 text-blue" /><input type="range" aria-label={t.photoZoom} min={1} max={4} step={0.02} value={place.zoom} onChange={(e) => move({ ...place, zoom: Number(e.target.value) })} className="h-8 w-full accent-fill" /></label>
      <div className="mt-4 flex justify-center gap-3"><button type="button" className="btn" disabled={!size} onClick={() => { setPhoto(shrink(img.current!, place)); setSrc(null); }}><Icon name="check" className="size-5" />{t.save2}</button><button type="button" className="btn btn-soft" onClick={() => setSrc(null)}>{t.callBack}</button></div>
    </div>
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      {me.photo && <img src={me.photo} alt="" className={`${small ? "size-11" : "size-20"} rounded-full border-2 border-line object-cover`} />}
      <button type="button" className={small ? "chip" : "btn"} disabled={state === "open"} onClick={() => file.current?.click()}><Icon name="camera" className="size-5" />{me.photo ? t.photoNew : t.photoAdd}</button>
      {me.photo && <button type="button" className="chip text-bad" onClick={() => setPhoto(null)}><Icon name="trash" className="size-5" />{t.photoDrop}</button>}
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
      {state && <p role={state === "bad" ? "alert" : "status"} className={`w-full ${state === "bad" ? "text-bad" : "text-soft"}`}>{state === "bad" ? t.photoBad : t.photoOpen}</p>}
    </div>
  );
}
