"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useGo } from "@/lib/going";
import { api } from "@/lib/net";
import { moodOf, type Mood } from "@/lib/mood";
import { cry, spoken } from "@/lib/speech";
import { LANGS, type Lang } from "@/lib/text";
import { grow, sofar, unmarked, type Answered, type Turn } from "@/lib/turns";
import type { Locale } from "@/lib/tutor";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { useBot } from "@/lib/useBot";
import { useListen } from "@/lib/useListen";
import { useProgress } from "@/lib/useProgress";
import type { Speaker } from "@/lib/useFace";
import { hush, tell, wake } from "@/lib/voice";
import { Piece } from "./Answer";
import { Icon } from "./Icon";
import { Person } from "./Live";
import { hearing, Mic, trouble } from "./Mic";
import { Sheet } from "./Sheet";
import { Bars, Voices } from "./Voices";

const LiveTalk = dynamic(() => import("./LiveTalk").then((m) => m.LiveTalk), { ssr: false });
const KEY = "wonders.tutor", ALOUD = "wonders.aloud", MAX = 1500;
const ICONS = ["cards-three", "book-open-text", "question", "pencil-simple", "lightbulb", "translate"];

export function Tutor({ t, locale, starters }: { t: Ui; locale: Locale; starters: string[] }) {
  const bot = useBot(), first = useAsked()?.get("ask")?.slice(0, 200);
  const progress = useProgress(), router = useGo();
  const [turns, setTurns] = useState<Turn[] | null>(null), [text, setText] = useState(""), [busy, setBusy] = useState(false), [lang, setLang] = useState<Lang>(locale);
  const [live, setLive] = useState(false), [voices, setVoices] = useState(false), [aloud, setAloud] = useState(false), [reading, setReading] = useState(-1), [feel, setFeel] = useState<Mood>("calm");
  const box = useRef<HTMLTextAreaElement>(null), head = useRef<HTMLElement>(null), asking = useRef<HTMLLIElement>(null), stop = useRef<AbortController | null>(null), asked = useRef(false), speaker = useRef<Speaker | null>(null), speakWith = (open: number, round: number, _share: number, wide: number, bite: number) => speaker.current?.talk(open, round, wide, bite), reads = useRef(0), calm = useRef<ReturnType<typeof setTimeout>>(undefined), past = useRef<Turn[]>([]);
  const ear = useListen((heard, done) => { setText(heard.slice(0, MAX)); if (done) box.current?.focus(); });

  useEffect(() => {
    let old: Turn[] = []; try { old = JSON.parse(sessionStorage.getItem(KEY) ?? "[]"); setAloud(localStorage.getItem(ALOUD) === "on"); } catch { /* start afresh */ } old = (Array.isArray(old) ? old : []).map((x) => ("parts" in x ? { ...x, parts: x.parts.map((p) => (p.kind === "text" ? { ...p, text: unmarked(p.text) } : p)) } : x)); past.current = old; setTurns(old);
    return () => { stop.current?.abort(); stop.current = null; clearTimeout(calm.current); hush(); };
  }, []);
  useEffect(() => { if (turns && !busy) try { sessionStorage.setItem(KEY, JSON.stringify(turns.slice(-40))); } catch { /* full or private */ } }, [turns, busy]);
  // Down to the end, but never past the learner's own question: a long answer is read from its start.
  useEffect(() => { const q = asking.current; if (!live && turns?.length && q) scrollTo({ top: Math.min(document.documentElement.scrollHeight - innerHeight, q.getBoundingClientRect().top + scrollY - 24 - (head.current?.offsetHeight ?? 0)), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [turns, live]);
  useEffect(() => { const b = box.current; if (b) { b.style.height = "auto"; b.style.height = `${Math.min(b.scrollHeight, 160)}px`; } }, [text]);

  /** Shows a feeling; after a while the speaker is calm again. */
  const show = (mood: Mood, seconds = 5) => { setFeel(mood); clearTimeout(calm.current); calm.current = setTimeout(() => setFeel("calm"), seconds * 1000); };
  const cancel = () => { if (!stop.current) return; stop.current.abort(); stop.current = null; setBusy(false); setTurns((all) => { const x = all?.at(-1); return x && "parts" in x && !x.parts.length && !x.bad ? all!.slice(0, -1) : all; }); };
  /** Sends a question and returns the whole answer; null when it was stopped. */
  const ask = async (question: string, spoken = false): Promise<Answered | null> => {
    const message = question.trim().slice(0, MAX); if (!message || stop.current) return null;
    const mine = (stop.current = new AbortController()), before = past.current; let turn: Answered = { parts: [], next: [] };
    const put = (next: Answered) => { if (stop.current !== mine) return; turn = next; setTurns((all) => [...(all ?? []).slice(0, -1), next]); };
    setBusy(true); setTurns((all) => [...(all ?? []), { me: message }, turn]);
    try {
      const got = await api("/api/tutor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, spoken, past: sofar(before), recent: [...new Set([...progress.missed, ...progress.saved.map((w) => w.word)])].slice(0, 20) }), signal: mine.signal });
      if (!got.ok || !got.body) put({ ...turn, bad: got.status === 409 ? "busy" : "error" });
      else { const reader = got.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = "";
        for (;;) { const { value, done } = await reader.read(); if (done) break; const lines = (rest + value).split("\n"); rest = lines.pop()!; for (const line of lines) if (line) put(grow(turn, JSON.parse(line))); } }
    } catch { if (!mine.signal.aborted) put({ ...turn, bad: "error" }); }
    if (stop.current !== mine) return null;
    past.current = [...before, { me: message }, turn].slice(-12); stop.current = null; setBusy(false); return turn;
  };
  /** Reads an answer aloud with its feelings; a second press stops it. */
  const read = async (turn: Answered, i: number) => {
    if (reading === i) { reads.current++; hush(); setReading(-1); return show("calm"); }
    const mine = ++reads.current; setReading(i);
    await tell(spoken(turn, locale), { piece: (s) => show(s.mood ?? "explain", 60), mouth: speakWith });
    if (reads.current === mine) { setReading(-1); show(moodOf(turn), 2); }
  };
  const send = async (question: string) => {
    if (!question.trim() || stop.current) return;
    const i = (turns?.length ?? 0) + 1; ear.drop(); hush(); if (aloud) wake(); setText("");
    const got = await ask(question); if (!got) return; show(moodOf(got)); if (aloud && !got.bad) void read(got, i);
  };
  const marked = (ok: boolean) => { show(ok ? "proud" : "sorry", 3); speaker.current?.nod(); if (aloud) void tell(cry(ok ? "right" : "wrong", locale), { mouth: speakWith }); };
  useEffect(() => { if (first && turns && !asked.current) { asked.current = true; router.replace("/tutor", { scroll: false }); void send(first); } }, [first, turns]); // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = () => { cancel(); hush(); ear.drop(); past.current = []; setTurns([]); setText(""); setFeel("calm"); try { sessionStorage.removeItem(KEY); } catch { /* nothing kept */ } void fetch("/api/tutor", { method: "DELETE" }).catch(() => {}); box.current?.focus(); };
  const speakOut = () => { const on = !aloud; setAloud(on); if (on) wake(); else hush(); try { localStorage.setItem(ALOUD, on ? "on" : "off"); } catch { /* for this page only */ } };
  const open = () => { hush(); ear.drop(); wake(); setLive(true); };

  const chat = !!turns?.length, answers = (turns ?? []).filter((x) => "parts" in x), engine = answers.findLast((x) => x.engine)?.engine, final = turns?.at(-1);
  const chips = !busy && final && "parts" in final ? final.next : [], mood: Mood = ear.on ? "listen" : busy ? "think" : feel;
  const face = (className: string) => (live ? <div className={className} /> : <Person name={bot} mood={mood} hold={speaker} className={className} />); // one 3D scene at a time: the live talk has its own
  const status = busy ? `${t.thinking}...` : hearing(ear, t) ? hearing(ear, t) : reading >= 0 ? t.liveSpeak : t.tutorAsk;
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8.5rem-var(--up)-var(--down))] max-w-3xl flex-col lg:min-h-[calc(100dvh-4.5rem)]">
      {chat ? <header ref={head} className="tile sticky top-[calc(.5rem+var(--up))] z-20 mb-4 flex items-center gap-2 py-1.5 pr-3 pl-1 sm:gap-3 sm:pr-4">{face("size-24 shrink-0 sm:size-28")}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5"><div className="min-w-32 flex-1"><h1 className="text-lg leading-tight font-bold sm:text-2xl">{t.tutor}</h1><p role="status" className="text-sm text-soft sm:text-base">{status}</p></div>
            <div className="flex gap-1.5 sm:gap-2"><button type="button" onClick={open} aria-label={t.live} title={t.live} className="round bg-fill text-white"><Icon name="waveform" className="size-5" /></button><button type="button" onClick={speakOut} aria-pressed={aloud} aria-label={t.aloud} title={t.aloud} className={`round ${aloud ? "bg-fill text-white" : ""}`}><Icon name={aloud ? "speaker-high" : "speaker-slash"} className="size-5" /></button><button type="button" onClick={() => { hush(); setVoices(true); }} aria-label={t.voiceAi} title={t.voiceAi} className="round"><Icon name="user-sound" className="size-5" /></button><button type="button" onClick={fresh} aria-label={t.newTalk} title={t.newTalk} className="round"><Icon name="arrows-clockwise" className="size-5" /></button></div></div></header>
        : <header className="my-auto pt-2 pb-6 text-center">{face("mx-auto size-60 sm:size-72")}<h1 className="rise mt-1 text-3xl font-bold sm:text-4xl">{t.tutor}</h1><p className="rise mx-auto mt-3 max-w-lg text-soft text-balance" style={{ "--i": 1 } as React.CSSProperties}>{t.tutorLead}</p>
          <div className="rise mt-5 flex flex-wrap justify-center gap-3" style={{ "--i": 2 } as React.CSSProperties}><button type="button" onClick={open} className="btn"><Icon name="waveform" className="size-5" />{t.live}</button><button type="button" onClick={() => setVoices(true)} className="btn btn-soft"><Icon name="user-sound" className="size-5" />{t.voiceAi}</button></div>
          <ul className="mt-7 grid gap-3 text-left sm:grid-cols-2">{starters.map((s, i) => <li key={s} className="rise" style={{ "--i": i + 3 } as React.CSSProperties}><button type="button" onClick={() => void send(s)} className="tile tap flex min-h-15 w-full items-center gap-3 px-4 py-2 text-left"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-blue"><Icon name={ICONS[i % ICONS.length]} className="size-5" /></span><span className="min-w-0 flex-1">{s}</span></button></li>)}</ul></header>}

      {chat && <ol aria-live="polite" className="flex-1 space-y-4">{turns.map((turn, i) => "me" in turn
        ? <li key={i} ref={i >= turns.length - 2 ? asking : undefined} className="rise ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-lg bg-fill px-5 py-3 break-words whitespace-pre-wrap text-white">{turn.me}</li>
        : <li key={i} className="rise tile rounded-tl-lg p-4 sm:p-5">
          {turn.parts.length > 0 ? <div className="space-y-4">{turn.parts.map((part, n) => <div key={part.id ?? n} className="rise" style={{ "--i": turn.engine === "own" ? n * 2 : 0 } as React.CSSProperties}><Piece part={part} t={t} locale={locale} onAnswer={marked} /></div>)}</div>
            : !turn.bad && busy && i === turns.length - 1 && <span aria-hidden className="flex h-6 items-center gap-1.5">{[0, 1, 2].map((d) => <span key={d} className="wave size-2.5 rounded-full bg-sky" style={{ "--i": d * 2 } as React.CSSProperties} />)}</span>}
          {turn.parts.length > 0 && !(busy && i === turns.length - 1) && <button type="button" aria-pressed={reading === i} onClick={() => void read(turn, i)} className="mt-3 -mb-1 inline-flex min-h-10 items-center gap-2 rounded-full pr-2 text-sm font-semibold text-blue">{reading === i ? <Bars className="h-4" /> : <Icon name="speaker-high" className="size-5" />}{reading === i ? t.stopIt : t.readAloud}</button>}
          {(turn.bad || turn.why) && <p className={`flex items-start gap-2 text-sm text-soft ${turn.parts.length ? "mt-4" : ""}`}><Icon name="info" className="mt-0.5 size-4 shrink-0" />{turn.bad ? (turn.bad === "busy" ? t.tutorBusy : t.tutorError) : turn.engine === "claude" ? t.whyCut : turn.why === "day" || turn.why === "limit" ? t.whyDay : t.whyFailed}</p>}
        </li>)}</ol>}

      <div className={`sticky bottom-[calc(4.1rem+var(--down))] z-20 mt-4 pt-2 pb-2 lg:bottom-0 lg:pb-4 ${chat ? "shade" : ""}`}>
        {chips.length > 0 && <ul className="no-bar mb-3 flex gap-2 overflow-x-auto">{chips.map((s, i) => <li key={s} className="rise shrink-0" style={{ "--i": i } as React.CSSProperties}><button type="button" onClick={() => void send(s)} className="chip bg-card">{s}</button></li>)}</ul>}
        {ear.trouble && <p role="alert" className="mb-2 rounded-2xl bg-card px-4 py-2 text-sm text-bad">{trouble(ear.trouble, t)}</p>}
        <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="rounded-[1.75rem] border-[1.5px] border-line bg-card p-2 shadow-[0_18px_40px_-20px_#0b2f8380] focus-within:border-sky"><div className="flex items-end gap-2">
          <button type="button" aria-label={`${t.voiceLang}: ${lang}`} title={t.voiceLang} onClick={() => setLang(LANGS[(LANGS.indexOf(lang) + 1) % 3])} className="round overflow-hidden font-semibold uppercase"><span key={lang} className="pop">{lang}</span></button>
          <textarea ref={box} rows={1} value={text} maxLength={MAX} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }} placeholder={hearing(ear, t) || t.tutorField} aria-label={t.tutorField} className="max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 leading-normal outline-none" />
          <Mic on={ear.on} busy={ear.busy || ear.opening} onClick={() => { hush(); ear.toggle(lang, { long: true, before: text }); }} t={t} />
          {busy ? <button type="button" aria-label={t.stopIt} title={t.stopIt} onClick={cancel} className="round bg-fill text-white"><Icon name="stop" className="size-5" /></button>
            : <button aria-label={t.send} title={t.send} disabled={!text.trim()} className="round bg-fill text-white transition-opacity disabled:opacity-45"><Icon name="paper-plane-tilt" className="size-5" /></button>}
          </div><p className="px-3 pt-1.5 pb-0.5 text-center text-xs text-soft">{engine === "claude" ? t.tutorClaude : engine === "own" ? t.tutorOwn : t.tutorNote}</p>
        </form>
      </div>
      <Sheet open={voices} onClose={() => setVoices(false)} title={t.voiceAi} close={t.close} full>{voices && <Voices t={t} locale={locale} />}</Sheet>
      {live && <LiveTalk t={t} locale={locale} lang={lang} setLang={setLang} ask={ask} cancel={cancel} onClose={() => setLive(false)} />}
    </div>
  );
}
