"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { wordPage, type WordUi } from "@/lib/names";
import type { Lang } from "@/lib/text";
import { usePlace } from "@/lib/usePlace";
import { closeWord, scrolled, useShown, useWord, watchBack, type Shown } from "@/lib/wordView";
import { Art } from "./Art";
import { WordArticle } from "./WordArticle";

const plain = (path: string) => { try { return decodeURIComponent(path); } catch { return path; } };

/** Around every page: shows the pressed word in its place (components/WordLink.tsx) without asking a server for a new page. */
export function WordHost({ children, t, locale }: { children: React.ReactNode; t: WordUi; locale: Lang }) {
  const word = useShown(), path = usePlace(), under = useRef({ path: "", seen: false }), here = !!word && plain(path) === plain(wordPage(word.word, word.of)), was = useRef<Shown | null>(null);
  // The address follows the press a moment later. Once it has been there and moves on, somebody has gone to another page.
  const show = word && (here || was.current !== word) ? word : null;
  useEffect(watchBack, []);
  useEffect(() => { if (word && here) was.current = word; else if (word && was.current === word) closeWord(); });
  // What lay under the word comes back as it was, without its entrance; the next page has one again.
  useEffect(() => { if (show) under.current.seen = true; else if (under.current.path !== path) under.current = { path, seen: false }; });
  useLayoutEffect(() => { if (show) scrollTo(0, 0); else { const y = scrolled(); if (y !== undefined) scrollTo(0, y); } }, [show]);
  return <>{show && <Opened key={`${show.of}:${show.word}`} word={show} t={t} locale={locale} />}<div className={show ? "hidden" : under.current.seen && under.current.path === path ? "still" : undefined}>{children}</div></>;
}

function Opened({ word, t, locale }: { word: Shown; t: WordUi; locale: Lang }) {
  const { page, failed, again } = useWord(word);
  if (page === null) return <div className="rise py-16 text-center"><Art name="ask" className="float mx-auto size-44" /><h1 className="mt-5 font-display text-2xl font-bold">{t.none}</h1><p className="mt-2 mb-6 text-soft">{t.noneHint}</p><button type="button" onClick={() => history.back()} className="btn">{t.back}</button></div>;
  return <><WordArticle word={word.word} of={word.of} sub={word.sub} page={page} t={t} locale={locale} onBack={() => history.back()} />{failed && <p role="alert" className="mx-auto mt-4 max-w-3xl text-center text-bad"><button type="button" onClick={again} className="chip">{t.failed}</button></p>}</>;
}
