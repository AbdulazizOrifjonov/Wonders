import type { Lang } from "@/lib/text";
import { WordLink } from "./WordLink";

/** One word in a list: number or level at the left, translation below, buttons at the right. */
export function WordRow({ word, of = "en", sub, badge, note, turn, children }: { word: string; /** the language of the word */ of?: Lang; sub: string; badge?: React.ReactNode; note?: string; /** its turn in coming in; without one it is simply there */ turn?: number; children?: React.ReactNode }) {
  return (
    <li className={`tile tap ${turn !== undefined && turn < 12 ? "rise" : ""} relative flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5`} style={{ "--i": turn } as React.CSSProperties}>
      {badge !== undefined && <span className="grid h-9 min-w-9 shrink-0 place-items-center rounded-xl bg-tint px-1.5 text-sm font-semibold text-blue">{badge}</span>}
      <span className="min-w-0 flex-1"><WordLink word={word} of={of} sub={sub} className="text-lg font-semibold break-words after:absolute after:inset-0 after:rounded-3xl">{word}</WordLink>{note && <i className="ml-2 text-sm text-soft">{note}</i>}<span className="line-clamp-2 break-words text-soft">{sub}</span></span>
      {children && <span className="relative flex gap-2">{children}</span>}
    </li>
  );
}
