"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { readings } from "@/content/readings";
import { useGo } from "@/lib/going";
import { LEVELS, makeQuiz, shuffle, STEP } from "@/lib/practice";
import { answer } from "@/lib/progress";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { update } from "@/lib/useProgress";
import { chime } from "@/lib/voice";
import { fill, turn } from "./Arena";
import { Art } from "./Art";
import { Count } from "./Count";
import { Essay } from "./Essay";
import { Icon } from "./Icon";
import { picked } from "./Lesson";
import { PageHead } from "./PageHead";
import { Top, type PracticeWord } from "./Practice";
import { useLevel } from "./PracticeHome";
import { Setup, type Way } from "./Setup";
import { Speak } from "./Speak";

/** Pairs on one screen, and how many of the words are learned in pairs; the rest come as questions, so every word is asked once. */
const PAIRS = 3, IN_PAIRS = 12;
const mark = (word: string, right: boolean) => update((p) => answer(p, word, right, Date.now()));

/** A lesson of the road map: words, then a text with statements, then an essay for those who want one. */
export function StepLesson({ t, back, locale }: { t: Ui; back: string; locale: Lang }) {
  const asked = useAsked(), level = LEVELS.find((l) => l === asked?.get("level")) ?? "A1", step = /^[1-5]$/.test(asked?.get("step") ?? "") ? Number(asked!.get("step")) : 1, way = (["read", "listen"] as const).find((w) => w === asked?.get("way")), found = useLevel(asked ? level : null);
  const all = useMemo(() => (found ?? []).map(([word, uz, ru]) => ({ word, meaning: locale === "ru" ? ru || uz : uz || ru })), [found, locale]);
  if (!asked) return null;
  if (!way) return <div className="mx-auto max-w-xl"><PageHead title={fill(t.lessonN, step)} art={level} back="/journey" backLabel={back} /><Setup level={level} step={step} t={t} /></div>;
  if (!found) return <div className="grid min-h-[60dvh] place-items-center"><Art name={level} className="float size-36" /></div>;
  const words = all.slice((step - 1) * STEP, step * STEP);
  return words.length < PAIRS ? <div className="py-10 text-center"><Art name="lens" className="mx-auto size-36" /><p className="mt-4 text-soft">{t.noNet}</p><button type="button" className="btn mt-5" onClick={() => location.reload()}>{t.again}</button></div>
    : <Run key={`${level}${step}${way}`} level={level} step={step} way={way} essay={asked.get("essay") === "1"} words={words} others={all.map((w) => w.meaning)} t={t} locale={locale} />;
}

type Quiz = { prompt: string; options: string[]; correct: number };
function Run({ level, step, way, essay, words, others, t, locale }: { level: (typeof LEVELS)[number]; step: number; way: Way; essay: boolean; words: PracticeWord[]; others: string[]; t: Ui; locale: Lang }) {
  const router = useGo(), text = readings[level][step - 1], [plan] = useState(() => { // two words of one screen never share a meaning
    const mixed = shuffle(words), rounds: PracticeWord[][] = []; let rest = mixed;
    while (rounds.length < IN_PAIRS / PAIRS) { const round: PracticeWord[] = []; for (const w of rest) if (round.length < PAIRS && !round.some((r) => r.meaning === w.meaning)) round.push(w); if (round.length < PAIRS) break; rounds.push(round); rest = rest.filter((w) => !round.includes(w)); }
    return { rounds, quiz: makeQuiz(rest.map((w) => ({ prompt: w.word, answer: w.meaning })), rest.length, Math.random, others) as Quiz[] };
  });
  const [at, setAt] = useState(0), [right, setRight] = useState(0), [read, setRead] = useState<number | null>(null), games = plan.rounds.length + plan.quiz.length, all = games + 1 + (essay ? 1 : 0), leave = () => router.push("/journey");
  const next = () => { scrollTo(0, 0); setAt(at + 1); }, count = (n: number) => setRight((r) => r + n);
  if (at >= all) return <Finish level={level} step={step} right={right} total={words.length} read={read ?? 0} says={text.says.length} t={t} />;
  return (
    <div className="mx-auto max-w-xl">
      <Top share={at / all} count={`${at + 1}/${all}`} t={t} leave={leave} />
      {at < plan.rounds.length ? <Pairs key={at} words={plan.rounds[at]} t={t} done={(n) => { count(n); next(); }} />
        : at < games ? <Pick key={at} q={plan.quiz[at - plan.rounds.length]} t={t} done={(ok) => { count(ok ? 1 : 0); next(); }} />
        : at === games ? <Text key="text" title={text.title} text={text.text} says={text.says} way={way} t={t} done={(n) => { setRead(n); next(); }} />
        : <Essay key="essay" level={level} topic={text.essay} words={words.map((w) => w.word)} t={t} locale={locale} done={next} />}
    </div>
  );
}

function Pairs({ words, t, done }: { words: PracticeWord[]; t: Ui; done: (right: number) => void }) {
  const [meanings] = useState(() => shuffle(words)), [mine, setMine] = useState<[side: 0 | 1, i: number] | null>(null), [solved, setSolved] = useState<string[]>([]), [slips, setSlips] = useState<string[]>([]), [wrong, setWrong] = useState<string | null>(null);
  const tap = (side: 0 | 1, i: number) => { // either side may be chosen first
    setWrong(null); if (!mine || mine[0] === side) return setMine(mine?.[1] === i && mine[0] === side ? null : [side, i]);
    const word = words[side ? mine[1] : i], other = meanings[side ? i : mine[1]]; setMine(null);
    if (word.word !== other.word) { setWrong(`${word.word} ${other.word}`); chime(false); if (!slips.includes(word.word)) setSlips([...slips, word.word]); return; }
    mark(word.word, !slips.includes(word.word)); const now = [...solved, word.word]; setSolved(now); chime(true); if (now.length === words.length) setTimeout(() => done(words.length - slips.length), 700);
  };
  const side = (list: PracticeWord[], s: 0 | 1) => <div className="space-y-3">{list.map((w, i) => { const ok = solved.includes(w.word), on = mine?.[0] === s && mine[1] === i, bad = wrong?.split(" ")[s] === w.word; return <button key={`${w.word}${bad}`} type="button" lang={s ? undefined : "en"} disabled={ok} aria-pressed={on} onClick={() => tap(s, i)} style={turn(i)} className={`${bad ? "shake" : "rise"} min-h-24 w-full rounded-3xl border-2 border-b-5 px-3 py-3 text-lg leading-tight font-semibold text-balance break-words transition-[border-color,background-color,transform] enabled:active:translate-y-0.5 ${ok ? "border-good bg-good/12 text-good" : on ? "border-deep bg-fill text-white" : bad ? "border-bad bg-card" : "border-line bg-card enabled:hover:border-sky"}`}>{s ? w.meaning : w.word}</button>; })}</div>;
  return <><h1 className="rise mb-6 text-center text-2xl font-bold">{t.matchThem}</h1><div className="grid grid-cols-2 gap-3 sm:gap-5">{side(words, 0)}{side(meanings, 1)}</div></>;
}

function Pick({ q, t, done }: { q: Quiz; t: Ui; done: (right: boolean) => void }) {
  const [mine, setMine] = useState<number | null>(null), shown = mine !== null;
  return (
    <>
      <h1 className="rise text-center text-lg text-soft">{t.pickRight}</h1>
      <p lang="en" className="rise flex min-h-32 items-center justify-center gap-4 text-center text-3xl font-bold break-words sm:text-4xl">{q.prompt}<Speak text={q.prompt} label={t.listen2} /></p>
      <div className="grid grid-cols-1 gap-3">{q.options.map((o, i) => <button key={o} type="button" disabled={shown} onClick={() => { setMine(i); mark(q.prompt, i === q.correct); chime(i === q.correct); }} style={turn(i + 1)} className={`rise flex min-h-15 items-center gap-3 rounded-2xl border-2 border-b-4 px-5 py-3 text-left text-lg font-medium ${picked(shown, i === q.correct, i === mine)}`}><span className="flex-1">{o}</span>{shown && (i === q.correct || i === mine) && <Icon name={i === q.correct ? "check" : "x"} className="pop size-6" />}</button>)}</div>
      <div className="mt-6 min-h-14">{shown && <button type="button" autoFocus className="btn pop min-h-14 w-full text-lg" onClick={() => done(mine === q.correct)}>{t.onward}<Icon name="arrow-right" className="size-5" /></button>}</div>
    </>
  );
}

/** A text to read, or to hear with the words hidden, and statements about it: true, false, or not said in it. */
function Text({ title, text, says, way, t, done }: { title: string; text: string; says: (typeof readings)["A1"][number]["says"]; way: Way; t: Ui; done: (right: number) => void }) {
  const [at, setAt] = useState(0), [mine, setMine] = useState<(string | undefined)[]>(() => says.map(() => undefined)), [shown, setShown] = useState(false), full = mine.every(Boolean), right = says.filter((s, i) => s[1] === mine[i]).length;
  const choices = [["t", t.sayTrue], ["f", t.sayFalse], ["n", t.sayNone]] as const, say = says[at];
  const choose = (x: string) => { const now = mine.map((m, i) => (i === at ? x : m)); setMine(now); const next = [...now.keys()].map((k) => (at + 1 + k) % now.length).find((k) => !now[k]); if (next !== undefined) setTimeout(() => setAt(next), 320); };
  return (
    <>
      <h1 lang="en" className="rise text-2xl font-bold text-balance">{title}</h1>
      {way === "listen" && <div className="tile rise mt-4 flex flex-col items-center gap-3 p-5 text-center"><Art name="headphones" className="float size-24" /><p className="font-medium">{t.hearText}</p><div className="flex flex-wrap justify-center gap-2"><Speak text={text} label={t.listen2} wide icon="play" /><Speak text={text} label={t.slower} wide rate={0.8} /></div>{!shown && <p className="text-sm text-soft">{t.textAfter}</p>}</div>}
      {(way === "read" || shown) && <div className="tile rise mt-4 p-5 sm:p-6"><p lang="en" className="text-lg leading-relaxed text-pretty">{text}</p>{way === "read" && <div className="mt-4"><Speak text={text} label={t.listen2} wide /></div>}</div>}
      <section className="tile rise mt-4 p-5 sm:p-6" style={turn(1)}>
        <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{fill(t.questionN, at + 1, { m: String(says.length) })}</h2><div className="flex gap-1.5">{says.map((s, i) => <button key={s[0]} type="button" aria-label={fill(t.questionN, i + 1, { m: String(says.length) })} aria-current={i === at} onClick={() => setAt(i)} className={`grid size-10 place-items-center rounded-full border-2 font-semibold transition-colors ${shown ? (s[1] === mine[i] ? "border-good bg-good/12 text-good" : "border-bad bg-bad/12 text-bad") : mine[i] ? "border-fill bg-fill text-white" : "border-line"} ${i === at ? "ring-3 ring-sky/60" : ""}`}>{i + 1}</button>)}</div></div>
        <p key={at} lang="en" className="rise my-4 min-h-14 text-lg font-medium text-pretty">{say[0]}</p>
        <div className="grid grid-cols-1 gap-2.5">{choices.map(([id, label]) => <button key={id} type="button" disabled={shown} aria-pressed={mine[at] === id} onClick={() => choose(id)} className={`flex min-h-13 items-center gap-3 rounded-2xl border-2 border-b-4 px-4 text-left font-medium ${shown ? picked(true, id === say[1], id === mine[at]) : mine[at] === id ? "border-deep bg-fill text-white" : "border-line bg-card hover:border-sky"}`}><span className="flex-1">{label}</span>{shown && (id === say[1] || id === mine[at]) && <Icon name={id === say[1] ? "check" : "x"} className="size-5" />}</button>)}</div>
        <p className="mt-3 text-sm text-soft">{t.tfngHow}</p>
      </section>
      {shown && <p role="status" className="mt-4 text-center text-lg font-semibold">{t.score}: {right}/{says.length}</p>}
      <button type="button" disabled={!full} onClick={() => { if (shown) return done(right); setShown(true); setAt(Math.max(0, says.findIndex((s, i) => s[1] !== mine[i]))); chime(right >= says.length / 2); }} className="btn mt-4 min-h-14 w-full text-lg">{shown ? t.onward : t.seeAnswers}<Icon name="arrow-right" className="size-5" /></button>
    </>
  );
}

function Finish({ level, step, right, total, read, says, t }: { level: (typeof LEVELS)[number]; step: number; right: number; total: number; read: number; says: number; t: Ui }) {
  const after = step < 5 ? ([level, step + 1] as const) : LEVELS.indexOf(level) < 5 ? ([LEVELS[LEVELS.indexOf(level) + 1], 1] as const) : null, good = right >= total * 0.7;
  return (
    <div className="mx-auto max-w-xl text-center">
      <div className="relative mx-auto w-fit">{good && Array.from({ length: 12 }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className={`burst size-6 ${i % 2 ? "fill-sky" : "fill-fill"}`} style={{ "--a": `${i * 30}deg` } as React.CSSProperties}><path d="M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10" /></svg>)}<Art name={good ? "trophy" : "star"} className="pop size-44" /></div>
      <h1 role="status" className="rise mt-3 text-3xl font-bold">{t.lessonDone}</h1><p className="rise mt-1 text-soft">{level} · {fill(t.lessonN, step)}</p>
      <dl className="mt-6 grid grid-cols-2 gap-3">{([["cards", right, total, t.wordsPart], ["book", read, says, t.questionsPart]] as const).map(([art, n, of, label], i) => <div key={art} className="tile rise flex flex-col items-center p-4" style={turn(i + 2)}><Art name={art} className="size-18" /><dd className="order-1 mt-1 text-3xl font-bold"><Count to={n} /><span className="text-lg font-medium text-soft">/{of}</span></dd><dt className="order-2 text-soft">{label}</dt></div>)}</dl>
      <div className="mt-6 space-y-3">{after && <Link href={`/lesson?level=${after[0]}&step=${after[1]}`} className="btn min-h-14 w-full text-lg">{t.nextLesson}<Icon name="arrow-right" className="size-5" /></Link>}<Link href="/journey" className="btn btn-soft min-h-13 w-full"><Icon name="map-trifold" className="size-5" />{t.toMap}</Link></div>
    </div>
  );
}
