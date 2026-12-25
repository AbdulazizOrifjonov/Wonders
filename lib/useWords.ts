"use client";
import { useEffect, useState } from "react";
import { api } from "./net";
import type { Progress, Saved } from "./progress";

const known = new Map<string, Saved>();
/** Words with their translations; null while the missing ones are on their way from the dictionary. */
export function useWords(words: string[], p: Progress): Saved[] | null {
  const [, again] = useState(0);
  for (const s of [...p.saved, ...p.groups.flatMap((g) => g.words)]) if ((s.uz || s.ru) && !known.has(s.word)) known.set(s.word, s);
  const need = words.filter((w) => !known.has(w)), key = need.join("\n");
  useEffect(() => {
    if (!key) return;
    let gone = false;
    const ask = key.split("\n").slice(0, 1000);
    api("/api/words", { method: "POST", body: JSON.stringify({ words: ask }) }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
      .then((found: Saved[]) => { for (const f of found) known.set(f.word, f); for (const w of ask) if (!known.has(w)) known.set(w, { word: w, uz: "", ru: "" }); if (!gone) again((n) => n + 1); });
    return () => { gone = true; };
  }, [key]);
  return need.length ? null : words.map((w) => known.get(w)!);
}
export const meaning = (w: { uz: string; ru: string }, locale: string) => (locale === "ru" ? w.ru || w.uz : w.uz || w.ru);
