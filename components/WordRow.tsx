import Link from "next/link";
import type { Lang } from "@/lib/text";
import { wordPage } from "@/lib/ui";

/** One word in a list: number or level at the left, translation below, buttons at the right. */
export function WordRow({ word, of = "en", sub, badge, note, turn = 0, children }: { word: string; /** the language of the word */ of?: Lang; sub: string; badge?: React.ReactNode; note?: string; turn?: number; children?: React.ReactNode }) {
  return (
    <li className="tile tap rise relative flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5" style={{ "--i": Math.min(turn, 12) } as React.CSSProperties}>
      {badge !== undefined && <span className="grid h-9 min-w-9 shrink-0 place-items-center rounded-xl bg-tint px-1.5 text-sm font-semibold text-blue">{badge}</span>}
      <span className="min-w-0 flex-1"><Link href={wordPage(word, of)} className="text-lg font-semibold break-words after:absolute after:inset-0 after:rounded-3xl">{word}</Link>{note && <i className="ml-2 text-sm text-soft">{note}</i>}<span className="line-clamp-2 break-words text-soft">{sub}</span></span>
      {children && <span className="relative flex gap-2">{children}</span>}
    </li>
  );
}
