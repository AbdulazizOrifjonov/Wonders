"use client";
import { wordPage } from "@/lib/names";
import type { Lang } from "@/lib/text";
import { openWord, wantWord } from "@/lib/wordView";

/** A link to the page of a word. A plain press opens it at once on top of this page; a new tab, or a browser without scripts, gets the page itself. */
export function WordLink({ word, of = "en", sub, ...rest }: { word: string; of?: Lang; sub?: string } & Omit<React.ComponentProps<"a">, "href">) {
  return <a {...rest} data-own href={wordPage(word, of)} onPointerDown={() => { wantWord(word, of).catch(() => {}); }} onClick={(e) => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); openWord({ word, of, sub }); }} />;
}
