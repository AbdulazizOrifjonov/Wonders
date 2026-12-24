"use client";
import { useEffect, useRef, useState } from "react";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";

/** A live camera with a frame and a round shutter. It takes as many pictures as the learner wants. */
export function Camera({ t, onShot, onClose }: { t: Ui; onShot: (picture: File) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null), [back, setBack] = useState(true), [state, setState] = useState<"wait" | "on" | "blocked" | "none">("wait"), [many, setMany] = useState(false), [shots, setShots] = useState(0);
  useEffect(() => {
    let stream: MediaStream | undefined, gone = false; setState("wait");
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: back ? "environment" : "user" }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(async (s) => {
      if (gone) return s.getTracks().forEach((x) => x.stop());
      stream = s; video.current!.srcObject = s; await video.current!.play().catch(() => {}); setState("on");
      setMany((await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput").length > 1);
    }, (e: DOMException) => { if (!gone) setState(e.name === "NotAllowedError" ? "blocked" : "none"); });
    return () => { gone = true; stream?.getTracks().forEach((x) => x.stop()); };
  }, [back]);
  const shoot = () => {
    const v = video.current!, c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((b) => { if (b) { onShot(new File([b], `camera-${Date.now()}.jpg`, { type: "image/jpeg" })); setShots((n) => n + 1); } }, "image/jpeg", 0.92);
  };
  return (
    <div className="relative overflow-hidden rounded-3xl bg-navy text-white">
      <video ref={video} playsInline muted className="aspect-[4/3] w-full object-cover sm:aspect-video" />
      {state === "on" && <><span aria-hidden className="camera-frame absolute inset-[7%]" /><span key={shots} aria-hidden className={shots ? "flash absolute inset-0 bg-white" : ""} /></>}
      {state !== "on" && <p role="status" className="absolute inset-0 grid place-items-center p-8 text-center">{state === "wait" ? t.camWait : state === "blocked" ? t.camBlocked : t.camNone}</p>}
      <div className="flex items-center justify-between p-4">
        {many ? <button type="button" aria-label={t.camSwap} title={t.camSwap} onClick={() => setBack(!back)} className="round bg-white/15 text-white hover:bg-white/25"><Icon name="camera-rotate" /></button> : <span className="w-11" />}
        <button type="button" aria-label={t.camShoot} disabled={state !== "on"} onClick={shoot} className="grid size-18 place-items-center rounded-full border-4 border-white transition-transform active:scale-90 disabled:opacity-40"><span className="size-13 rounded-full bg-white" /></button>
        <button type="button" onClick={onClose} className="btn border-white/0 bg-white text-deep hover:bg-tint">{shots ? `${t.ready} (${shots})` : t.close}</button>
      </div>
    </div>
  );
}
