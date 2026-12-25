"use client";
import { useEffect, useRef, useState } from "react";
import { visible } from "@/lib/photo";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";

/** The camera over the whole screen, with a frame and a round shutter. It takes as many pictures as the learner wants; `last` is the newest one, shown small beside the shutter. */
export function Camera({ t, last, onShot, onClose }: { t: Ui; last?: string; onShot: (picture: File) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), video = useRef<HTMLVideoElement>(null), [back, setBack] = useState(true), [seen, setSeen] = useState(true), [state, setState] = useState<"wait" | "on" | "blocked" | "none">("wait"), [many, setMany] = useState(false), [shots, setShots] = useState(0);
  useEffect(() => {
    if (!box.current!.open) box.current!.showModal();
    const look = () => setSeen(!document.hidden); document.addEventListener("visibilitychange", look); return () => document.removeEventListener("visibilitychange", look);
  }, []);
  useEffect(() => {
    if (!seen) return; // the phone takes the camera away from a page in the background: it is given back and opened anew
    let stream: MediaStream | undefined, gone = false; setState("wait");
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: back ? "environment" : "user" }, width: { ideal: 2560 }, height: { ideal: 1440 } } }).then(async (s) => {
      if (gone) return s.getTracks().forEach((x) => x.stop());
      stream = s; video.current!.srcObject = s; await video.current!.play().catch(() => {}); if (gone) return; setState("on");
      const all = await navigator.mediaDevices.enumerateDevices(); if (!gone) setMany(all.filter((d) => d.kind === "videoinput").length > 1);
    }, (e: DOMException) => { if (!gone) setState(e.name === "NotAllowedError" ? "blocked" : "none"); });
    return () => { gone = true; stream?.getTracks().forEach((x) => x.stop()); };
  }, [back, seen]);
  const shoot = () => {
    const v = video.current!; if (!v.videoWidth) return;
    const { left, top, width, height } = visible(v.videoWidth, v.videoHeight, v.clientWidth, v.clientHeight), c = document.createElement("canvas"); c.width = width; c.height = height; c.getContext("2d")!.drawImage(v, left, top, width, height, 0, 0, width, height);
    c.toBlob((b) => { if (b) { onShot(new File([b], `camera-${Date.now()}.jpg`, { type: "image/jpeg" })); setShots((n) => n + 1); } }, "image/jpeg", 0.92);
  };
  const glass = "round bg-[#050b1c]/70 text-white hover:bg-[#050b1c]";
  return (
    <dialog ref={box} aria-label={t.camShoot} onClose={onClose} className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#050b1c] p-0 text-white">
      <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
      <div className="camera relative flex h-full flex-col px-5 pt-[calc(1rem+var(--up))] pb-[calc(1.75rem+var(--down))]">
        <header className="relative z-10 flex min-h-14 items-center justify-between gap-2">
          <button type="button" aria-label={t.close} title={t.close} onClick={onClose} className={glass}><Icon name="x" /></button>
          <p role="status" className={`min-w-0 rounded-3xl px-4 py-2 text-center text-sm leading-snug font-medium text-balance ${state === "on" ? "bg-[#050b1c]/70" : ""}`}>{state === "on" && (shots ? t.camTaken.replace("{n}", String(shots)) : t.camHint)}</p>
          {many ? <button type="button" aria-label={t.camSwap} title={t.camSwap} onClick={() => setBack(!back)} className={glass}><Icon name="camera-rotate" /></button> : <span className="w-11 shrink-0" />}
        </header>
        <div className="grid min-h-0 flex-1 place-items-center pt-4 pb-6">{state === "on" ? <span aria-hidden className="camera-frame size-full max-w-4xl" /> : <p role="status" className="max-w-sm p-6 text-center text-lg text-balance">{state === "wait" ? t.camWait : state === "blocked" ? t.camBlocked : t.camNone}</p>}</div>
        <footer className="relative z-10 mx-auto grid w-full max-w-md grid-cols-3 items-center">
          <span>{shots > 0 && last && <span key={shots} className="pop relative block size-14"><img src={last} alt="" className="size-full rounded-2xl border-2 border-white object-cover" /><b className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-fill text-sm">{shots}</b></span>}</span>
          <button type="button" aria-label={t.camShoot} title={t.camShoot} disabled={state !== "on"} onClick={shoot} className="grid size-20 place-items-center justify-self-center rounded-full border-4 border-white transition-transform active:scale-90 disabled:opacity-40"><span className="size-15 rounded-full bg-white" /></button>
          {shots > 0 && <button type="button" onClick={onClose} className="btn pop justify-self-end">{t.ready}</button>}
        </footer>
      </div>
      {shots > 0 && <span key={shots} aria-hidden className="flash absolute inset-0 bg-white" />}
    </dialog>
  );
}
