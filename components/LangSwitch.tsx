"use client";
import { LANGS, type Lang } from "@/lib/text";

/** EN / UZ / RU with a pill that slides under the chosen one. On a phone it can fold into one button that goes round. */
export function LangSwitch({ value, onPick, label, fold = false, className = "" }: { value: Lang; onPick: (lang: Lang) => void; label: string; fold?: boolean; className?: string }) {
  return (
    <>
      {fold && <button type="button" aria-label={`${label}: ${value}`} onClick={() => onPick(LANGS[(LANGS.indexOf(value) + 1) % 3])} className="round overflow-hidden bg-fill font-semibold text-white uppercase sm:hidden"><span key={value} className="pop">{value}</span></button>}
      <div role="group" aria-label={label} className={`relative grid-cols-3 rounded-2xl bg-tint p-1 text-sm font-semibold ${fold ? "hidden sm:grid" : "grid"} ${className}`}>
        <span aria-hidden className="absolute inset-y-1 left-1 w-[calc((100%-.5rem)/3)] rounded-xl bg-fill transition-transform duration-300 ease-out" style={{ transform: `translateX(${LANGS.indexOf(value) * 100}%)` }} />
        {LANGS.map((l) => <button key={l} type="button" aria-pressed={value === l} onClick={() => onPick(l)} className={`relative min-h-10 min-w-10 rounded-xl px-2 uppercase transition-colors duration-300 sm:px-3 ${value === l ? "text-white" : "text-soft hover:text-ink"}`}>{l}</button>)}
      </div>
    </>
  );
}
