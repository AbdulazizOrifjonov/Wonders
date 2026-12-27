"use client";
import { useEffect, useRef, useState } from "react";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";

type Reader = { detect: (from: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const EVERY = 180, WIDE = 640; // milliseconds between two looks, and how wide the looked-at picture is at most
/** The camera over the whole screen, until it reads a QR code that `onText` accepts. The phone's own reader is asked first; not every one has it, so a small one of ours looks too. */
export function QrScan({ t, hint, onText, onClose }: { t: Pick<Ui, "close" | "camWait" | "camBlocked" | "camNone" | "scanWrong">; hint: string; onText: (text: string) => boolean; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), video = useRef<HTMLVideoElement>(null), [seen, setSeen] = useState(true), [state, setState] = useState<"wait" | "on" | "blocked" | "none">("wait"), [wrong, setWrong] = useState(false), take = useRef(onText); take.current = onText;
  useEffect(() => { if (!box.current!.open) box.current!.showModal(); const look = () => setSeen(!document.hidden); document.addEventListener("visibilitychange", look); return () => document.removeEventListener("visibilitychange", look); }, []);
  useEffect(() => {
    if (!seen) return; let stream: MediaStream | undefined, gone = false, timer: ReturnType<typeof setTimeout> | undefined; setState("wait");
    const watch = async (v: HTMLVideoElement) => {
      const jsqr = import("jsqr").then((m) => m.default, () => null), Own = (window as { BarcodeDetector?: new (o: object) => Reader }).BarcodeDetector, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!; let own: Reader | null = null; try { own = Own ? new Own({ formats: ["qr_code"] }) : null; } catch { /* it reads no QR codes */ }
      const look = async () => {
        if (gone) return; let text = "";
        if (v.videoWidth) {
          if (own) try { text = (await own.detect(v))[0]?.rawValue ?? ""; } catch { own = null; }
          if (!text) { const read = await jsqr, k = Math.min(1, WIDE / Math.max(v.videoWidth, v.videoHeight)); if (read) { c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); g.drawImage(v, 0, 0, c.width, c.height); text = read(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "dontInvert" })?.data ?? ""; } }
        }
        if (gone) return; if (text && take.current(text)) { navigator.vibrate?.(40); return onClose(); } if (text) setWrong(true); timer = setTimeout(look, EVERY);
      }; void look();
    };
    if (!navigator.mediaDevices?.getUserMedia) return setState("none");
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } }).then(async (s) => {
      if (gone) return s.getTracks().forEach((x) => x.stop()); stream = s; const v = video.current!; v.srcObject = s; await v.play().catch(() => {}); if (gone) return; setState("on"); void watch(v);
    }, (e: DOMException) => { if (!gone) setState(e.name === "NotAllowedError" ? "blocked" : "none"); });
    return () => { gone = true; clearTimeout(timer); stream?.getTracks().forEach((x) => x.stop()); };
  }, [seen]); // eslint-disable-line react-hooks/exhaustive-deps -- the camera starts once for every time the page is seen
  return (
    <dialog ref={box} aria-label={hint} onClose={onClose} className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#050b1c] p-0 text-white">
      <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
      <div className="camera relative flex h-full flex-col px-5 pt-[calc(1rem+var(--up))] pb-[calc(1.75rem+var(--down))]">
        <header className="relative z-10 flex min-h-14 items-center justify-between gap-2"><button type="button" aria-label={t.close} title={t.close} onClick={onClose} className="round bg-[#050b1c]/70 text-white hover:bg-[#050b1c]"><Icon name="x" /></button>
          <p role="status" className={`min-w-0 rounded-3xl px-4 py-2 text-center text-sm leading-snug font-medium text-balance ${state === "on" ? "bg-[#050b1c]/70" : ""}`}>{state === "on" && (wrong ? t.scanWrong : hint)}</p><span className="w-11 shrink-0" /></header>
        <div className="grid min-h-0 flex-1 place-items-center">{state === "on" ? <span aria-hidden className="camera-frame aspect-square w-full max-w-80" /> : <p role="status" className="max-w-sm p-6 text-center text-lg text-balance">{state === "wait" ? t.camWait : state === "blocked" ? t.camBlocked : t.camNone}</p>}</div>
      </div>
    </dialog>
  );
}
