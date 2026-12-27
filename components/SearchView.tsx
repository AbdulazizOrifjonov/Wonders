"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, OWN } from "@/lib/net";
import type { Answer, Hit } from "@/lib/dictionary";
import { posName } from "@/lib/names";
import { remember } from "@/lib/progress";
import { bring, quick } from "@/lib/quick";
import { queryLangs, type Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { useListen } from "@/lib/useListen";
import { update, useProgress } from "@/lib/useProgress";
import { Art } from "./Art";
import { RowBones } from "./Bones";
import { FarWords } from "./FarWords";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";
import { hearing, Mic, trouble } from "./Mic";
import { SaveWord } from "./SaveWord";
import { Speak } from "./Speak";
import { WordRow } from "./WordRow";

type Found = { q: string; lang: Lang | null } & Answer;
const EMPTY: Found = { q: "", lang: null, hits: [], near: [], split: false, far: false };
/** Answers of the server, for coming back and for letters taken away again. */
const kept = new Map<string, Answer>();
type Words = Ui & Record<"placeholder" | "none" | "noNet" | "tryAgain" | "fixedNote" | "piecesNote" | "sentenceCard" | "noneHint" | "noTranslation" | "results" | "search", string>;

/** Translations into the language chosen in the settings; without one, the English meaning. An Uzbek or a Russian headword needs no translation
    into itself: the other languages stand there. */
const meaning = (h: Hit, locale: Lang) => h.head === "en" ? (locale === "en" ? h.gloss : h[locale].join(", ") || h.gloss)
  : (h.head !== locale && h[locale].join(", ")) || (["en", "ru", "uz"] as const).filter((l) => l !== h.head).map((l) => h[l].slice(0, 3).join(", ")).filter(Boolean).join(" · ");

export function SearchView({ t, locale }: { t: Words; locale: Lang }) {
  const { recent } = useProgress(), asked = useAsked()?.get("q")?.trim().slice(0, 80) ?? "", field = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState(asked), [full, setFull] = useState(EMPTY), [ready, setReady] = useState(false), [lost, setLost] = useState<string | null>(null), [again, setAgain] = useState(0);
  const [picked, setPicked] = useState<Lang | null>(null); // nobody chose yet: the language is worked out from the word
  const ear = useListen((text) => setQ(text));
  useEffect(() => { if (matchMedia("(pointer: fine)").matches) field.current?.focus(); }, []);
  useEffect(() => { void bring(locale).then(() => setReady(true)); }, [locale]);
  // The page writes its own address, and on a slow phone it hears of that a few letters later: an address it wrote itself never changes the field. A link to another word does.
  const wrote = useRef<string[]>([]), [came, setCame] = useState(asked);
  if (came !== asked) { setCame(asked); const at = wrote.current.lastIndexOf(asked); if (at < 0) setQ(asked); else wrote.current.splice(0, at + 1); }
  const ask = q.trim(), mine = full.q === ask && full.lang === picked;
  // The whole dictionary is on the server. Until its answer is here, the everyday words inside the browser stand there at once.
  const fast = useMemo(() => (ready && ask ? quick(ask, picked) : []), [ready, ask, picked]), found: Found = mine ? full : !ask ? EMPTY : fast.length ? { ...EMPTY, q: ask, lang: picked, hits: fast } : full;
  useEffect(() => {
    const there = () => { if (location.pathname !== "/search") return; if (new URLSearchParams(location.search).get("q")?.trim() === ask) return; wrote.current.push(ask); history.replaceState(null, "", ask ? `/search?q=${encodeURIComponent(ask)}` : "/search"); };
    if (!ask) { if (location.search) there(); return; }
    const key = `${picked ?? ""}:${ask}`, take = (answer: Answer) => { setFull({ q: ask, lang: picked, ...answer }); there(); }, old = kept.get(key); if (old) return take(old);
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await api(`/api/search?q=${encodeURIComponent(ask)}&ui=${locale}${picked ? `&lang=${picked}` : ""}`, { signal: stop.signal });
        if (res.ok) { const answer: Answer = await res.json(); if (kept.size > 300) kept.clear(); if (!res.headers.has(OWN)) kept.set(key, answer); take(answer); } else setLost(ask);
      } catch (e) { if (!stop.signal.aborted) { console.error(e); setLost(ask); } }
    }, 110);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [ask, picked, locale, again]); // eslint-disable-line react-hooks/exhaustive-deps
  const lang = picked ?? (q.trim() ? (found.q === q.trim() && found.hits[0]?.lang) || queryLangs(q)[0] : locale);
  const keep = () => { if (found.q) update((p) => remember(p, found.q)); };
  const cards = [["/library/scan", "camera", t.scanCard], ["/translate?voice=1", "voice", t.voiceCard], ["/translate", "talk", t.sentenceCard]] as const;
  const hint = found.near.length > 0 && <p className="mb-3 flex flex-wrap items-center gap-2 text-soft">{t.didYouMean}{found.near.slice(0, 3).map((w) => <button key={w} type="button" onClick={() => setQ(w)} className="chip">{w}</button>)}</p>;
  const close = found.near.length > 0 && <div className="rise pt-4 text-center"><p className="text-soft">{t.didYouMean}</p><p className="mt-3 flex flex-wrap justify-center gap-2">{found.near.map((w) => <button key={w} type="button" onClick={() => setQ(w)} className="chip text-lg">{w}</button>)}</p></div>;
  return (
    <div className="flex min-h-[calc(100dvh-8rem-var(--up)-var(--down))] flex-col lg:min-h-[calc(100dvh-5rem)]">
      <h1 className="sr-only">{t.search}</h1>
      <div className="flex-1">
        {!q.trim() ? <>
          <ul className="grid grid-cols-3 gap-3 sm:gap-5">{cards.map(([href, art, title], i) => <li key={href} className="rise" style={{ "--i": i } as React.CSSProperties}><Link href={href} className="tile tap relative flex h-full flex-col items-center gap-2 overflow-hidden p-3 pt-5 text-center text-sm leading-tight font-semibold sm:flex-row sm:p-5 sm:text-left sm:text-lg"><span className="ribbon">{t.isNew}</span><Art name={art} className="size-16 sm:size-20" />{title}</Link></li>)}</ul>
          {recent.length > 0 && <section className="mt-7"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">{t.recent}</h2><button type="button" onClick={() => update((p) => ({ ...p, recent: [] }))} className="font-medium text-blue hover:underline">{t.clear}</button></div>
            <ul className="flex flex-wrap gap-2">{recent.map((r, i) => <li key={r} className="pop" style={{ "--i": i } as React.CSSProperties}><button type="button" onClick={() => setQ(r)} className="chip"><Icon name="magnifying-glass" className="size-4 text-soft" />{r}</button></li>)}</ul></section>}
          <div className="py-8 text-center"><Art name="lens" className="float mx-auto size-48" /><h2 className="rise mt-3 text-xl font-semibold sm:text-2xl" style={{ "--i": 3 } as React.CSSProperties}>{t.searchTitle}</h2><p className="rise mx-auto mt-2 max-w-md text-soft text-balance" style={{ "--i": 4 } as React.CSSProperties}>{t.searchHint}</p></div>
        </> : found.hits.length > 0 ? <>
          <p className="mb-3 text-soft text-pretty" role="status">{found.fixed ? t.fixedNote.replace("{q}", found.q).replace("{w}", found.fixed) : found.split ? <>{t.piecesNote} <Link href="/translate" className="font-medium text-blue underline underline-offset-4">{t.sentenceCard}</Link></> : <>{found.hits.length} {t.results}</>}</p>
          {mine && !found.split && hint}
          <ul className="grid grid-cols-1 gap-3" onClickCapture={keep}>{found.hits.map((h) => (
            <WordRow key={h.id} word={h.word} of={h.head} note={posName(h.pos, locale)} badge={h.level ?? "–"} sub={meaning(h, locale) || t.noTranslation}><Speak text={h.word} lang={h.head} label={t.listen2} />{h.head === "en" && <span className="hidden sm:block"><SaveWord word={{ word: h.word, uz: h.uz[0] ?? "", ru: h.ru[0] ?? "" }} save={t.save} saved={t.saved} /></span>}</WordRow>))}</ul>
          {mine && found.far && <><FarWords q={found.q} t={t} locale={locale} /></>}
        </> : !mine ? (lost === ask ? <div className="rise py-10 text-center" role="alert"><Art name="ask" className="float mx-auto size-40" /><p className="mt-4 text-lg font-medium text-balance">{t.noNet}</p><button type="button" onClick={() => { setLost(null); setAgain((n) => n + 1); }} className="btn mt-5">{t.tryAgain}</button></div> : !ear.on && <RowBones n={5} />) : <>
          {close}
          <FarWords q={found.q} t={t} locale={locale} none={<div className="rise py-10 text-center"><Art name="ask" className="float mx-auto size-40" /><p className="mt-4 text-xl font-semibold">{t.none}</p>{!found.near.length && <p className="mt-2 text-soft">{t.noneHint}</p>}</div>} />
        </>}
      </div>
      <form role="search" className={`sticky bottom-[calc(5.5rem+var(--down))] z-20 mt-6 lg:bottom-6 ${found.hits.length ? "shade" : ""}`} onSubmit={(e) => { e.preventDefault(); keep(); if (matchMedia("(pointer: coarse)").matches) field.current?.blur(); scrollTo({ top: 0 }); }}>
        {ear.trouble && <p role="alert" className="pop mb-2 flex items-start gap-2 rounded-2xl border-[1.5px] border-line bg-card px-4 py-3 text-bad"><Icon name="warning-circle" className="mt-0.5 size-5" />{trouble(ear.trouble, t)}</p>}
        <div className="flex items-center gap-1.5 rounded-3xl border-2 border-line bg-card p-2 pl-4 shadow-[0_16px_40px_-14px_#0b3a9c80] transition-colors focus-within:border-fill sm:gap-2 sm:pl-5 dark:focus-within:border-sky">
          <Icon name="magnifying-glass" className="size-6 text-blue" />
          <input ref={field} value={q} maxLength={80} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" placeholder={hearing(ear, t) || t.placeholder} aria-label={t.placeholder} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-lg placeholder:text-soft" />
          {q && !ear.on && <button type="button" aria-label={t.clear} onClick={() => { setQ(""); setPicked(null); field.current?.focus(); }} className="round pop bg-transparent"><Icon name="x" className="size-5" /></button>}
          <Mic on={ear.on} busy={ear.busy || ear.opening} onClick={() => { if (!ear.on) setQ(""); ear.toggle(lang, { look: "words" }); }} t={t} />
          <LangSwitch fold value={lang} onPick={setPicked} label={t.searchLang} />
        </div>
      </form>
    </div>
  );
}
