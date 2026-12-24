"use client";
import { useEffect, useRef, useState } from "react";
import type { ModelName } from "@/lib/models";
import { dueCards, makeQuiz, shuffle, type Question } from "@/lib/practice";
import { answer, sets, type SetName } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { update, useProgress } from "@/lib/useProgress";
import { meaning, useWords } from "@/lib/useWords";
import { Art } from "./Art";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { picked } from "./Lesson";
import { Ring } from "./Ring";
import { Speak } from "./Speak";

export type PracticeWord = { word: string; meaning: string };
export type Kind = "cards" | "quiz" | "match";
type Game = { words: PracticeWord[]; t: Ui; again: () => void; leave: () => void };
const mark = (word: string, right: boolean) => update((p) => answer(p, word, right, Date.now()));

/** `pool` comes from the dictionary; without it the learner's own list or group is practised. `mix` adds the saved words. */
export function Practice({ pool, set, group, mix, others, locale, t, play }: { pool: PracticeWord[] | null; set?: SetName; group?: string; mix: boolean; others: string[]; locale: "uz" | "ru" | "en"; t: Ui; play?: Kind }) {
  const progress = useProgress();
  const [game, setGame] = useState<{ kind: Kind; words: PracticeWord[]; run: number } | null>(null);
  const names = set ? sets(progress, Date.now())[set] : group ? (progress.groups.find((g) => g.name === group)?.words ?? []).map((w) => w.word) : mix ? progress.saved.map((s) => s.word) : [];
  const own = useWords(names, progress)?.map((w) => ({ word: w.word, meaning: meaning(w, locale) })).filter((w) => w.meaning);
  const all = [...new Map([...(pool ?? []), ...(own ?? [])].map((w) => [w.word, w])).values()];
  const start = (kind: Kind) => {
    const due = new Set(dueCards(progress.cards, Date.now()).map((c) => c.id)), seen = new Set(progress.cards.map((c) => c.id));
    const order = (w: PracticeWord) => (due.has(w.word) ? 0 : seen.has(w.word) ? 2 : 1); // due, then new, then resting
    setGame((g) => ({ kind, words: shuffle(all).sort((a, b) => order(a) - order(b)).slice(0, kind === "match" ? 5 : 10), run: (g?.run ?? 0) + 1 }));
  };
  const begun = useRef(!play), count = all.length;
  useEffect(() => { if (play && count && !begun.current) { begun.current = true; start(play); } }, [play, count]); // eslint-disable-line react-hooks/exhaustive-deps
  if (game) {
    const props = { words: game.words, t, again: () => start(game.kind), leave: () => setGame(null) };
    return game.kind === "cards" ? <Cards key={game.run} {...props} /> : game.kind === "quiz" ? <Quiz key={game.run} {...props} others={others} /> : <Match key={game.run} {...props} />;
  }
  if (!all.length) return <div className="rise py-10 text-center text-soft"><Art name="lens" className="float mx-auto mb-4 size-36" /><p>{own ? t.noWords : "…"}</p></div>;
  return (
    <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-3 sm:gap-5">{([["cards", t.cards, "cards"], ["quiz", t.quiz, "target"], ["match", t.match, "links"]] as [Kind, string, ModelName][]).map(([kind, label, art], i) => (
      <button key={kind} type="button" onClick={() => start(kind)} disabled={kind === "match" && all.length < 2} className="tile tap rise flex items-center gap-5 p-5 text-left disabled:opacity-50 sm:flex-col sm:p-7 sm:text-center" style={{ "--i": i + 1 } as React.CSSProperties}><Art name={art} className="size-22 sm:size-36" /><b className="text-xl font-semibold">{label}</b></button>))}
    </div>
  );
}

/** Close button and the bar that grows with every answer. */
function Top({ share, count, t, leave }: { share: number; count: string; t: Ui; leave: () => void }) {
  return <div className="mb-7 flex items-center gap-4"><button type="button" aria-label={t.close} onClick={leave} className="round bg-card"><Icon name="x" className="size-5" /></button><span className="h-3 flex-1 overflow-hidden rounded-full bg-tint"><span className="block h-full origin-left rounded-full bg-fill transition-transform duration-700 ease-out dark:bg-sky" style={{ transform: `scaleX(${share})` }} /></span><span className="text-soft">{count}</span></div>;
}

function Done({ right, total, t, again, leave }: { right: number; total: number } & Omit<Game, "words">) {
  const good = right / total >= 0.7;
  return (
    <div role="status" className="tile mx-auto max-w-xl p-8 text-center sm:p-10">
      <div className="relative mx-auto w-fit">{good && Array.from({ length: 12 }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className={`burst size-6 ${i % 2 ? "fill-sky" : "fill-fill"}`} style={{ "--a": `${i * 30}deg` } as React.CSSProperties}><path d="M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10" /></svg>)}<Ring share={right / total} width={5} className="pop size-52"><Art name={good ? "trophy" : "star"} className="float size-32" /></Ring></div>
      <h2 className="rise mt-5 font-display text-2xl font-bold" style={{ "--i": 4 } as React.CSSProperties}>{good ? t.bravo : t.goodStart}</h2>
      <p className="rise mt-2 text-lg text-soft" style={{ "--i": 6 } as React.CSSProperties}>{t.score}: <b className="font-semibold text-ink"><Count to={right} />/{total}</b></p>
      <div className="rise mt-6 flex flex-wrap justify-center gap-3" style={{ "--i": 8 } as React.CSSProperties}><button className="btn" onClick={again}>{t.again}</button><button className="btn btn-soft" onClick={leave}>{t.close}</button></div>
    </div>
  );
}

function Cards({ words, ...rest }: Game) {
  const { t, leave } = rest;
  const [at, setAt] = useState(0);
  const [turned, setTurned] = useState(false);
  const [right, setRight] = useState(0);
  if (at >= words.length) return <Done right={right} total={words.length} {...rest} />;
  const w = words[at];
  const next = (knew: boolean) => { mark(w.word, knew); if (knew) setRight(right + 1); setTurned(false); setAt(at + 1); };
  return (
    <div className="mx-auto max-w-xl text-center">
      <Top share={at / words.length} count={`${at + 1}/${words.length}`} t={t} leave={leave} />
      <button key={at} aria-label={turned ? w.meaning : w.word} onClick={() => setTurned(!turned)} className="flip rise h-72 w-full sm:h-80" data-turned={turned}>
        <span className="flip-in"><span className="flip-face tile font-display text-3xl font-bold break-words sm:text-4xl">{w.word}</span><span className="flip-face flip-back bg-linear-to-br from-navy to-fill text-3xl font-semibold text-white">{w.meaning}</span></span>
      </button>
      <div className="mt-6 flex min-h-12 items-center justify-center gap-3">
        {turned ? <><button className="btn btn-soft pop" onClick={() => next(false)}><Icon name="x" className="size-5" />{t.notYet}</button><button className="btn pop" onClick={() => next(true)}><Icon name="check" className="size-5" />{t.knew}</button></> : <><Speak text={w.word} label={t.listen2} /><button className="btn" onClick={() => setTurned(true)}>{t.turn}</button></>}
      </div>
    </div>
  );
}

function Quiz({ words, others, ...rest }: Game & { others: string[] }) {
  const { t, leave } = rest;
  const [questions] = useState<Question[]>(() => makeQuiz(words.map((w) => ({ prompt: w.word, answer: w.meaning })), 10, Math.random, others));
  const [at, setAt] = useState(0);
  const [mine, setMine] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  if (!questions.length) return <p className="text-soft">{t.noWords}</p>;
  if (at >= questions.length) return <Done right={right} total={questions.length} {...rest} />;
  const q = questions[at], shown = mine !== null;
  return (
    <div className="mx-auto max-w-xl">
      <Top share={(at + (shown ? 1 : 0)) / questions.length} count={`${at + 1}/${questions.length}`} t={t} leave={leave} />
      <div key={at}>
        <p className="rise flex min-h-36 items-center justify-center gap-4 text-center font-display text-3xl font-bold break-words sm:text-4xl">{q.prompt}<Speak text={q.prompt} label={t.listen2} /></p>
        <div className="grid gap-3">{q.options.map((o, i) => <button key={o} disabled={shown} onClick={() => { const ok = i === q.correct; setMine(i); mark(q.prompt, ok); if (ok) setRight(right + 1); }} style={{ "--i": i + 1 } as React.CSSProperties}
          className={`rise flex min-h-15 items-center gap-3 rounded-2xl border-2 border-b-4 px-5 py-3 text-left text-lg font-medium transition-[border-color,transform] enabled:active:translate-y-0.5 ${picked(shown, i === q.correct, i === mine)}`}><span className="flex-1">{o}</span>{shown && (i === q.correct || i === mine) && <span className="pop"><Icon name={i === q.correct ? "check" : "x"} className="size-6" /></span>}</button>)}</div>
      </div>
      <div className="mt-6 flex min-h-12 justify-end">{shown && <button autoFocus className="btn pop" onClick={() => { setMine(null); setAt(at + 1); }}>{t.next}<Icon name="arrow-right" className="size-5" /></button>}</div>
    </div>
  );
}

function Match({ words, ...rest }: Game) {
  const { t, leave } = rest;
  const [meanings] = useState(() => shuffle(words));
  const [word, setWord] = useState<string | null>(null);
  const [solved, setSolved] = useState<string[]>([]);
  const [slips, setSlips] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  if (solved.length === words.length) return <Done right={words.length - slips.length} total={words.length} {...rest} />;
  const pick = (m: PracticeWord) => {
    if (!word) return;
    // Two words can share a meaning, so the meaning is compared, not the word it was drawn with.
    if (words.find((w) => w.word === word)?.meaning === m.meaning) { mark(word, !slips.includes(word)); setSolved([...solved, word]); }
    else { setWrong(m.word); if (!slips.includes(word)) setSlips([...slips, word]); }
    setWord(null);
  };
  const used = solved.map((s) => words.find((w) => w.word === s)!.meaning);
  const tile = "rise min-h-16 w-full rounded-2xl border-2 border-b-4 px-3 py-3 text-lg font-medium transition-[border-color,background-color,opacity,transform] duration-300 disabled:scale-95 disabled:opacity-25 enabled:active:translate-y-0.5";
  const left = [...used];
  return (
    <div className="mx-auto max-w-2xl">
      <Top share={solved.length / words.length} count={`${solved.length}/${words.length}`} t={t} leave={leave} />
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <div className="space-y-3">{words.map((w, i) => <button key={w.word} disabled={solved.includes(w.word)} aria-pressed={word === w.word} onClick={() => { setWord(w.word); setWrong(null); }} style={{ "--i": i } as React.CSSProperties} className={`${tile} ${word === w.word ? "border-deep bg-fill text-white" : "border-line bg-card enabled:hover:border-sky"}`}>{w.word}</button>)}</div>
        <div className="space-y-3">{meanings.map((m, i) => { const at = left.indexOf(m.meaning); if (at >= 0) left.splice(at, 1); return <button key={`${m.word}${wrong === m.word}`} disabled={at >= 0} onClick={() => pick(m)} style={{ "--i": i } as React.CSSProperties} className={`${tile} bg-card ${wrong === m.word ? "shake border-bad" : "border-line enabled:hover:border-sky"}`}>{m.meaning}</button>; })}</div>
      </div>
    </div>
  );
}
