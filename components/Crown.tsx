"use client";
import { useRef } from "react";
import { sharp } from "@/lib/art";
import { useStage } from "@/lib/useStage";

/** The live crystal crown. It turns slowly; a drag or a press gives it a push. */
export function Crown({ label, className = "" }: { label: string; className?: string }) {
  const { canvas, show, live } = useStage(["crown"], { spin: 0.55, size: 1.34, floor: -9 }), from = useRef<number | null>(null);
  return (
    <button type="button" aria-label={label} onClick={() => show.current?.push(5)} className={`relative cursor-grab touch-pan-y active:cursor-grabbing ${className}`}
      onPointerDown={(e) => { from.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerUp={() => (from.current = null)} onPointerCancel={() => (from.current = null)}
      onPointerMove={(e) => { if (from.current !== null) { show.current?.push((e.clientX - from.current) * 0.05); from.current = e.clientX; } }}>
      <span aria-hidden className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,#8fbaff70,transparent)]" />
      {!live && <img {...sharp("3d", "crown.webp", "240px")} className="pop absolute inset-0 m-auto h-[78%] object-contain" />}
      <canvas ref={canvas} aria-hidden className={`absolute inset-0 size-full transition-opacity duration-500 ${live ? "" : "opacity-0"}`} />
    </button>
  );
}
