"use client";
import { useState } from "react";
import { addGroup, toggleInGroup, toggleSaved, type Saved } from "@/lib/progress";
import type { Ui } from "@/lib/ui";

type Words = Pick<Ui, "toGroup" | "close" | "groupName" | "create">;
import { update, useProgress } from "@/lib/useProgress";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

export function SaveWord({ word, save, saved, wide = false }: { word: Saved; save: string; saved: string; wide?: boolean }) {
  const on = useProgress().saved.some((s) => s.word === word.word);
  return <button type="button" aria-pressed={on} aria-label={wide ? undefined : `${on ? saved : save}: ${word.word}`} onClick={() => update((p) => toggleSaved(p, word))} className={wide ? "chip" : "round"}>
    <span key={String(on)} className={on ? "pop" : ""}><Icon name={on ? "bookmark-on" : "bookmark-simple"} className="size-5" /></span>{wide && (on ? saved : save)}</button>;
}

/** Field that makes a new group; used on the word page and in "My words". */
export function NewGroup({ t, onDone }: { t: Words; onDone?: (name: string) => void }) {
  const [name, setName] = useState("");
  return <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = name.trim(); if (!n) return; update((p) => addGroup(p, n)); setName(""); onDone?.(n.slice(0, 40)); }}>
    <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={t.groupName} aria-label={t.groupName} className="min-w-0 flex-1 rounded-2xl border-[1.5px] border-line bg-paper px-4 focus:border-sky" /><button className="btn" disabled={!name.trim()}>{t.create}</button></form>;
}

export function GroupWord({ word, t }: { word: Saved; t: Words }) {
  const [open, setOpen] = useState(false);
  const { groups } = useProgress();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="chip"><Icon name="folder-simple" className="size-5" />{t.toGroup}</button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.toGroup} close={t.close}>
        <ul className="mb-4 space-y-2">{groups.map((g) => { const on = g.words.some((w) => w.word === word.word); return (
          <li key={g.name}><button type="button" aria-pressed={on} onClick={() => update((p) => toggleInGroup(p, g.name, word))} className="flex w-full items-center gap-3 rounded-2xl border-[1.5px] border-line px-4 py-3 text-left transition-colors hover:border-sky aria-pressed:bg-tint"><Icon name={on ? "check" : "plus"} className="size-5 text-blue" /><b className="flex-1 truncate font-semibold">{g.name}</b><span className="text-soft">{g.words.length}</span></button></li>); })}</ul>
        <NewGroup t={t} onDone={(name) => update((p) => toggleInGroup(p, name, word))} />
      </Sheet>
    </>
  );
}
