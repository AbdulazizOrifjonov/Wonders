"use client";
import { useEffect, useRef } from "react";
import { Icon } from "./Icon";

/** A panel over the dimmed page: from the bottom on a phone, in the middle on a computer. */
export function Sheet({ open, onClose, title, close, children }: { open: boolean; onClose: () => void; title: string; close: string; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; if (open && !d.open) d.showModal(); else if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={box} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} className="mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-card p-0 text-ink sm:my-auto sm:rounded-[2rem]">
      <div className="p-6 pb-[calc(1.5rem+var(--down))] sm:p-7"><div className="mb-5 flex items-center justify-between gap-4"><h2 className="font-display text-xl font-semibold">{title}</h2><button type="button" aria-label={close} onClick={onClose} className="round"><Icon name="x" className="size-5" /></button></div>{children}</div>
    </dialog>
  );
}
