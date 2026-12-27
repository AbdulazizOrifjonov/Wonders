"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

const EDGE = 96; // so little of the page above a panel looks like a mistake
/** A panel over the dimmed page: from the bottom on a phone, in the middle on a computer. `full`: a phone gives it the whole screen from the first moment, for a long window or one with fields
    to fill in. Any other one gets the whole screen as soon as it would nearly fill it, and keeps it until it closes. `--head` is the height of its title, which stays above what is scrolled. */
export function Sheet({ open, onClose, title, close, full: whole, children }: { open: boolean; onClose: () => void; title: string; close: string; full?: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null), inside = useRef<HTMLDivElement>(null), [tall, setTall] = useState(false), full = whole || tall;
  useEffect(() => { const d = box.current!; if (open && !d.open) d.showModal(); else if (!open && d.open) d.close(); }, [open]);
  useEffect(() => { if (!open || whole) return; setTall(false); const o = new ResizeObserver(() => { if (inside.current && inside.current.offsetHeight > innerHeight - EDGE) setTall(true); }); o.observe(inside.current!); return () => o.disconnect(); }, [open, whole]);
  return (
    <dialog ref={box} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} className={`mx-auto mt-auto mb-0 w-full max-w-xl overflow-y-auto overscroll-contain bg-card p-0 text-ink sm:my-auto sm:max-h-[92dvh] sm:rounded-[2rem] ${full ? "h-dvh max-h-none max-sm:max-w-none sm:h-auto" : "max-h-[calc(100dvh-var(--up))] rounded-t-[2rem]"}`}>
      <div ref={inside} className={`p-6 pb-[calc(1.5rem+var(--down))] sm:p-7 ${full ? "max-sm:pt-0 max-sm:[--head:calc(4.25rem+var(--up))]" : ""}`}><div className={`flex items-center justify-between gap-4 ${full ? "max-sm:sticky max-sm:top-0 max-sm:z-10 max-sm:-mx-6 max-sm:mb-3 max-sm:bg-card max-sm:px-6 max-sm:pt-[calc(.75rem+var(--up))] max-sm:pb-3 sm:mb-5" : "mb-5"}`}><h2 className="text-xl font-semibold">{title}</h2><button type="button" aria-label={close} onClick={onClose} className="round"><Icon name="x" className="size-5" /></button></div>{children}</div>
    </dialog>
  );
}
