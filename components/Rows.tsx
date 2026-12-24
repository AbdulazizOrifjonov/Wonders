"use client";
import { useMore } from "@/lib/useMore";
import { Speak } from "./Speak";
import { WordRow } from "./WordRow";

/** A numbered list of words with their translations. */
export function Rows({ words, label }: { words: [word: string, sub: string][]; label: string }) {
  const { n, more, end } = useMore(words.length);
  return <ol className="grid grid-cols-1 gap-3 lg:grid-cols-2">{words.slice(0, n).map(([word, sub], i) => <WordRow key={word} word={word} badge={i + 1} turn={i} sub={sub}><Speak text={word} label={label} /></WordRow>)}{more && <li ref={end} aria-hidden className="h-px" />}</ol>;
}
