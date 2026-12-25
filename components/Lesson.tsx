"use client";
import { useEffect, useState } from "react";
import type { Topic } from "@/content/topics";
import { sameAnswer } from "@/lib/practice";
import type { Ui } from "@/lib/ui";
import { meaning } from "@/lib/useWords";
import { canSpeak, hush, tell } from "@/lib/voice";
import { Art, Pic } from "./Art";
import { Icon } from "./Icon";
import { SaveWord } from "./SaveWord";
import { Speak } from "./Speak";
import { WordLink } from "./WordLink";

export const picked = (shown: boolean, right: boolean, mine: boolean) => (shown && right ? "border-good bg-good/12 text-good" : shown && mine ? "shake border-bad bg-bad/12 text-bad" : "border-line bg-card enabled:hover:border-sky");

export function Lesson({ topic, t, locale }: { topic: Topic; t: Ui; locale: "uz" | "ru" | "en" }) {
  const tabs = [["words", t.tabWords, "book-open-text"], ["listening", t.tabListening, "headphones"], ["reading", t.tabReading, "article"], ["speaking", t.tabSpeaking, "microphone"], ["essay", t.tabEssay, "text-aa"]] as const;
  const [tab, setTab] = useState<(typeof tabs)[number][0]>("words");
  return (
    <>
      <div role="tablist" className="no-bar mb-6 flex overflow-x-auto border-b-[1.5px] border-line">{tabs.map(([id, label, icon]) => (
        <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`relative flex shrink-0 grow items-center justify-center gap-2 px-4 py-3 font-medium transition-colors ${tab === id ? "text-blue" : "text-soft hover:text-ink"}`}><Icon name={icon} className="size-5" />{label}
          <span aria-hidden className={`absolute inset-x-3 -bottom-[1.5px] h-1 rounded-t-full bg-fill transition-transform duration-400 ease-out dark:bg-sky ${tab === id ? "" : "scale-x-0"}`} /></button>))}</div>
      <div key={tab} role="tabpanel">
        {tab === "words" && <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">{topic.words.map((w, i) => (
          <li key={w.en} className="tile tap rise relative flex items-center gap-4 p-4 sm:p-5" style={{ "--i": i } as React.CSSProperties}><Pic icon={w.icon} className="size-18 sm:size-20" />
            <span className="min-w-0 flex-1"><WordLink word={w.en} sub={meaning(w, locale)} className="block text-xl font-semibold after:absolute after:inset-0 sm:text-2xl">{w.en}</WordLink><span className="text-soft">{locale === "en" ? `${w.uz}, ${w.ru}` : meaning(w, locale)}</span></span>
            <span className="relative flex flex-col gap-2"><Speak text={w.en} label={t.listen2} /><SaveWord word={{ word: w.en, uz: w.uz, ru: w.ru }} save={t.save} saved={t.saved} /></span></li>))}</ul>}
        {tab === "listening" && <Listening topic={topic} t={t} />}
        {tab === "reading" && <Reading topic={topic} t={t} />}
        {tab === "speaking" && <div className="space-y-4">{topic.speaking.map((s, i) => <div key={s.question} className="tile rise p-6" style={{ "--i": i } as React.CSSProperties}><p className="flex gap-3 text-xl font-semibold"><Icon name="question" className="mt-0.5 size-6 text-blue" />{s.question}</p><p className="my-4 max-w-[70ch] leading-relaxed">{s.answer}</p><Speak wide text={s.answer} label={t.play} /></div>)}</div>}
        {tab === "essay" && <div className="tile rise p-6 leading-relaxed sm:p-9"><p className="mb-5 text-xl font-semibold text-balance">{topic.essay.task}</p><div className="max-w-[70ch] space-y-4">{topic.essay.text.map((p) => <p key={p}>{p}</p>)}</div></div>}
      </div>
    </>
  );
}

function Listening({ topic, t }: { topic: Topic; t: Ui }) {
  const { title, script, gaps } = topic.listening;
  const [given, setGiven] = useState<string[]>(() => gaps.map(() => ""));
  const [checked, setChecked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState(true);
  useEffect(() => { setVoice("AudioContext" in window || canSpeak()); return hush; }, []);
  const play = () => {
    if (playing) { hush(); return setPlaying(false); }
    setPlaying(true); void tell([{ text: script, lang: "en" }], { rate: 0.9 }).then(() => setPlaying(false));
  };
  const right = gaps.filter((g, i) => sameAnswer(given[i], g.answer)).length;
  return (
    <form className="tile rise p-5 sm:p-8" onSubmit={(e) => { e.preventDefault(); setChecked(true); }}>
      <div className="flex items-center gap-5"><div className="min-w-0 flex-1"><h2 className="text-2xl font-semibold text-balance">{title}</h2>
        {voice ? <button type="button" className="btn mt-4" onClick={play}><Icon name={playing ? "stop" : "play"} className="size-5" />{playing ? t.stop : t.play}</button> : <p className="mt-4 text-bad">{t.noVoice}</p>}</div><Art name="headphones" className={`size-28 sm:size-36 ${playing ? "float" : ""}`} /></div>
      <p className="mt-6 mb-4 text-soft">{t.oneWord}</p>
      <ol className="space-y-4">{gaps.map((g, i) => { const ok = sameAnswer(given[i], g.answer); return (
        <li key={g.before} className="leading-loose">{i + 1}. {g.before} <input aria-label={`${i + 1}`} value={given[i]} disabled={checked} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(e) => setGiven(given.map((v, n) => (n === i ? e.target.value : v)))}
          className={`w-36 rounded-xl border-[1.5px] bg-paper px-3 py-1 transition-colors focus:border-fill dark:focus:border-sky ${checked ? (ok ? "border-good text-good" : "shake border-bad text-bad") : "border-line"}`} />{checked && !ok && <b className="pop ml-2 inline-block text-good">{g.answer}</b>}{/^\w/.test(g.after) ? " " : ""}{g.after}</li>); })}</ol>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        {checked ? <><button type="button" className="btn" onClick={() => { setGiven(gaps.map(() => "")); setChecked(false); }}>{t.again}</button><p role="status" className="pop text-lg font-semibold">{t.score}: {right}/{gaps.length}</p></> : <button className="btn">{t.check}</button>}
      </div>
      {(checked || !voice) && <details className="mt-6"><summary className="inline-flex items-center gap-2 font-semibold text-blue"><Icon name="caret-right" className="chevron size-4" />{t.showScript}</summary><p className="mt-3 max-w-[70ch] leading-relaxed">{script}</p></details>}
    </form>
  );
}

function Reading({ topic, t }: { topic: Topic; t: Ui }) {
  const { title, text, questions } = topic.reading;
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const done = Object.keys(chosen).length === questions.length;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.2fr_1fr]">
      <article className="tile rise space-y-4 p-6 leading-relaxed sm:p-8 lg:sticky lg:top-6"><h2 className="text-2xl font-semibold text-balance">{title}</h2>{text.map((p) => <p key={p}>{p}</p>)}</article>
      <div className="space-y-4">{questions.map((q, i) => (
        <fieldset key={q.ask} className="tile rise p-5" style={{ "--i": i + 1 } as React.CSSProperties}><legend className="float-left mb-3 font-semibold">{i + 1}. {q.ask}</legend>
          <div className="clear-both space-y-2">{q.options.map((o, n) => { const shown = chosen[i] !== undefined; return <button key={o} type="button" disabled={shown} onClick={() => setChosen({ ...chosen, [i]: n })} className={`block w-full rounded-2xl border-[1.5px] px-4 py-2.5 text-left transition-colors ${picked(shown, n === q.correct, n === chosen[i])}`}>{o}</button>; })}</div>
        </fieldset>))}
        {done && <p role="status" className="pop flex flex-wrap items-center gap-4 text-lg font-semibold">{t.score}: {questions.filter((q, i) => chosen[i] === q.correct).length}/{questions.length}<button className="btn" onClick={() => setChosen({})}>{t.again}</button></p>}
      </div>
    </div>
  );
}
