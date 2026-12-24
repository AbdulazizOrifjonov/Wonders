"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { answer, makeGroup, type Saved } from "@/lib/progress";
import type { Part } from "@/lib/turns";
import type { Locale } from "@/lib/tutor";
import type { Ui } from "@/lib/ui";
import { update } from "@/lib/useProgress";
import { Art } from "./Art";
import { Icon } from "./Icon";
import { SaveWord } from "./SaveWord";
import { Speak } from "./Speak";

/** **bold** and lines that start with a bullet; everything else is plain text. */
function Rich({ text }: { text: string }) {
  return <div className="space-y-1.5 leading-relaxed">{text.split("\n").filter((l) => l.trim()).map((line, i) => { const point = /^\s*[•-]\s+/.test(line); return (
    <p key={i} className={point ? "flex gap-2.5" : ""}>{point && <span aria-hidden className="mt-[.6em] size-1.5 shrink-0 rounded-full bg-fill dark:bg-sky" />}<span className="min-w-0 break-words">{line.replace(/^\s*[•-]\s+/, "").split(/\*\*(.+?)\*\*/g).map((x, n) => (n % 2 ? <b key={n} className="font-semibold">{x}</b> : x))}</span></p>); })}</div>;
}

export const meaning = (w: Saved, locale: Locale) => (locale === "ru" ? w.ru || w.uz : w.uz || w.ru);
function Cards({ title, words, t, locale }: { title: string; words: Saved[]; t: Ui; locale: Locale }) {
  const router = useRouter();
  const make = () => { let name = ""; update((p) => { const made = makeGroup(p, title, words); name = made.name; return made.next; }); router.push(`/practice?group=${encodeURIComponent(name)}&play=cards`); };
  return (
    <div>
      <ul className="divide-y divide-line rounded-2xl border-[1.5px] border-line">{words.map((w, i) => <li key={w.word} className="rise flex items-center gap-2 py-1.5 pr-2 pl-4" style={{ "--i": Math.min(i, 8) } as React.CSSProperties}><span className="min-w-0 flex-1"><b className="font-semibold">{w.word}</b><span className="block text-sm text-soft">{meaning(w, locale)}</span></span><Speak text={w.word} label={t.listen2} /><SaveWord word={w} save={t.save} saved={t.saved} /></li>)}</ul>
      {words.length > 1 && <button type="button" onClick={make} className="btn mt-3 w-full sm:w-auto"><Icon name="cards-three" className="size-5" />{t.makeCards.replace("{n}", String(words.length))}</button>}
    </div>
  );
}

export type Question = { ask: string; options: string[]; right: number };
/** Only words go into the learner's results, not whole sentences about a rule. */
export const keep = (q: Question, ok: boolean) => { if (/^[\w' -]+$/.test(q.ask)) update((p) => answer(p, q.ask, ok, Date.now())); };
export const optionLook = (q: Question, i: number, mine: number | null) => (mine === null ? "border-line bg-card enabled:hover:border-sky" : i === q.right ? "border-good bg-good/12" : i === mine ? "border-bad bg-bad/10 shake" : "border-line opacity-55");
export function Quiz({ items, t, onAnswer }: { items: Question[]; t: Ui; onAnswer?: (ok: boolean) => void }) {
  const [at, setAt] = useState(0), [mine, setMine] = useState<number | null>(null), [good, setGood] = useState(0), q = items[at], shown = mine !== null;
  if (!q) return <p className="pop flex items-center gap-3 rounded-2xl bg-tint p-4 font-display text-lg font-semibold"><Art name={good === items.length ? "trophy" : "target"} className="size-14" />{t.quizScore.replace("{n}", String(good)).replace("{m}", String(items.length))}</p>;
  return (
    <div>
      <p className="mb-3 flex items-baseline justify-between gap-3"><b key={at} className="rise text-lg font-semibold">{q.ask}</b><span className="shrink-0 text-sm text-soft">{at + 1}/{items.length}</span></p>
      <div className="grid gap-2 sm:grid-cols-2">{q.options.map((o, i) => <button key={`${at}${o}`} type="button" disabled={shown} onClick={() => { const ok = i === q.right; setMine(i); if (ok) setGood(good + 1); keep(q, ok); onAnswer?.(ok); }} className={`flex min-h-12 items-center gap-2 rounded-2xl border-2 border-b-4 px-4 py-2 text-left transition-[border-color,opacity] ${optionLook(q, i, mine)}`}><span className="flex-1">{o}</span>{shown && (i === q.right || i === mine) && <span className="pop"><Icon name={i === q.right ? "check" : "x"} className="size-5" /></span>}</button>)}</div>
      {shown && <button type="button" autoFocus onClick={() => { setMine(null); setAt(at + 1); }} className="btn pop mt-3">{t.next}<Icon name="arrow-right" className="size-5" /></button>}
    </div>
  );
}

/** One part of the teacher's answer. */
export function Piece({ part, t, locale, onAnswer }: { part: Part; t: Ui; locale: Locale; onAnswer?: (ok: boolean) => void }) {
  if (part.kind === "text") return <Rich text={part.text} />;
  if (part.kind === "cards") return <Cards title={part.title} words={part.words} t={t} locale={locale} />;
  if (part.kind === "quiz") return <Quiz items={part.items} t={t} onAnswer={onAnswer} />;
  if (part.kind === "fix") return <div className="rounded-2xl border-[1.5px] border-line p-4"><p className="flex gap-2.5 text-soft"><Icon name="x" className="mt-0.5 size-5 shrink-0 text-bad" /><s className="min-w-0 break-words">{part.wrong}</s></p><p className="mt-2 flex items-start gap-2.5 font-semibold"><Icon name="check" className="mt-0.5 size-5 shrink-0 text-good" /><span className="min-w-0 flex-1 break-words">{part.right}</span><span className="-my-2"><Speak text={part.right} label={t.listen2} /></span></p></div>;
  if (part.kind === "link") return <button type="button" className="chip" onClick={() => { if (part.href.startsWith("/")) location.assign(part.href); else window.open(part.href, "_blank", "noopener"); }}>{part.label}<Icon name="arrow-right" className="size-4" /></button>;
  return <ul className="space-y-2">{part.items.map(([en, own]) => <li key={en} className="flex items-center gap-3 rounded-2xl bg-tint py-2 pr-2 pl-4"><span className="min-w-0 flex-1"><span className="block font-medium">{en}</span>{own && <span className="block text-sm text-soft">{own}</span>}</span><Speak text={en} label={t.listen2} /></li>)}</ul>;
}
