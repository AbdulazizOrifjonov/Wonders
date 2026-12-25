"use client";
import { useEffect, useRef, useState } from "react";
import { deaf, listen, type Listening, type ListenTrouble } from "@/lib/listen";
import { moodOf, type Mood } from "@/lib/mood";
import { phone } from "@/lib/phone";
import { captions, chosen, cry, isBye, question, result, short, spoken, verdict, type Say } from "@/lib/speech";
import type { Stage } from "@/lib/useStage";
import type { Lang } from "@/lib/text";
import type { Answered } from "@/lib/turns";
import type { Locale } from "@/lib/tutor";
import type { Ui } from "@/lib/ui";
import { useBot } from "@/lib/useBot";
import { chime, hush, tell } from "@/lib/voice";
import { keep, meaning, optionLook, type Question } from "./Answer";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";
import { Live } from "./Live";
import { trouble as why } from "./Mic";
import { Sheet } from "./Sheet";
import { Bars, Voices } from "./Voices";

type Phase = "listen" | "think" | "speak" | "rest";
type Game = { items: Question[]; at: number; good: number; mine: number | null };
/** The language an answer of the quiz is said in. */
const tongue = (q: Question, locale: Locale): Lang => (q.options.every((o) => /^[A-Z].*[.?!]$/.test(o)) ? "en" : q.options.some((o) => /[\u0400-\u04ff]/.test(o)) ? "ru" : locale === "ru" ? "ru" : "uz");

/** A conversation by voice over the whole screen: the teacher listens, thinks, answers aloud and listens again.
    `run` numbers the flow: whatever comes back late from an interrupted one is ignored. */
export function LiveTalk({ t, locale, lang, setLang, ask, cancel, onClose }: { t: Ui; locale: Locale; lang: Lang; setLang: (lang: Lang) => void; ask: (question: string, spoken?: boolean) => Promise<Answered | null>; cancel: () => void; onClose: () => void }) {
  const bot = useBot(), box = useRef<HTMLDialogElement>(null), robot = useRef<Stage | null>(null), run = useRef(0), ear = useRef<Listening | null>(null), quiet = useRef(0), typed = useRef(false), nodded = useRef(0), game = useRef<Game | null>(null), speech = useRef(lang), close = useRef(onClose);
  const [phase, setPhase] = useState<Phase>("speak"), [mood, setMood] = useState<Mood>("hello"), [mine, setMine] = useState(""), [line, setLine] = useState(""), [said, setSaid] = useState(0), [turn, setTurn] = useState<Answered | null>(null), [play, setPlay] = useState<Game | null>(null), [trouble, setTrouble] = useState<ListenTrouble | null>(null), [typing, setTyping] = useState(false), [draft, setDraft] = useState(""), [voices, setVoices] = useState(false), [mute, setMute] = useState(false);
  speech.current = lang; close.current = onClose;
  const put = (g: Game | null) => { game.current = g; setPlay(g); };

  /** Stops everything and opens a new flow. */
  const halt = () => { ear.current?.drop(); ear.current = null; hush(); cancel(); robot.current?.talk(0, 0); return ++run.current; };
  const rest = () => { setPhase("rest"); setMood("calm"); };
  const say = async (items: Say[], id: number) => {
    if (items.length) { const all = short(items), lines = captions(all); let now = lines[0], shown = -1; setPhase("speak");
      const heard = await tell(all, { piece: (s, i) => { if (run.current !== id) return; now = lines[i]; shown = -1; setLine(now.line); setSaid(now.before); if (s.mood) setMood(s.mood); }, mouth: (open, round, share, wide, bite) => { if (run.current !== id) return; robot.current?.talk(open, round, wide, bite); const n = now.before + Math.min(now.words, Math.floor(share * now.words) + 1); if (n !== shown) { shown = n; setSaid(n); } } });
      if (run.current === id) { setMute(!heard); await new Promise((r) => setTimeout(r, 220)); } // the last sound must not reach the microphone
    }
    return run.current === id;
  };
  const hear = (id: number) => {
    if (run.current !== id) return; if (typed.current) return rest(); // whoever types goes on typing until the microphone is pressed
    const cannot = deaf(); if (cannot) { setTrouble(cannot); setTyping(true); return rest(); }
    const g = game.current; setPhase("listen"); setMood("listen"); setMine(""); setTrouble(null); chime(true);
    ear.current = listen(g ? tongue(g.items[g.at], locale) : speech.current, {
      text: (heard) => { if (run.current !== id) return; setMine(heard); if (Date.now() - nodded.current > 900) { nodded.current = Date.now(); robot.current?.nod(); } },
      busy: () => { if (run.current === id) setPhase("think"); },
      end: (heard, bad) => {
        if (run.current !== id) return; ear.current = null;
        if (heard) { quiet.current = 0; setMine(heard); chime(false); void take(heard, id); }
        else if (bad && bad !== "quiet") { setTrouble(bad); setTyping(true); rest(); }
        else if (++quiet.current < 2) hear(id); else { quiet.current = 0; rest(); }
      },
    }, { look: g ? "raw" : "sentence" });
  };
  const next = async (g: Game, id: number) => { put(g); if (await say(question(g.items[g.at], locale), id)) hear(id); };
  const judge = async (i: number, id: number) => {
    const g = game.current; if (!g || g.mine !== null) return;
    const q = g.items[g.at], ok = i === q.right, after = { ...g, mine: i, good: g.good + Number(ok) }; put(after); keep(q, ok); setMood(ok ? "proud" : "sorry");
    if (!(await say(ok ? cry("right", locale) : [...cry("wrong", locale), ...verdict(q.options[q.right], locale)], id))) return;
    if (g.at + 1 < g.items.length) return next({ ...after, at: g.at + 1, mine: null }, id);
    put(null); if (await say(result(after.good, g.items.length, locale), id)) hear(id);
  };
  const take = async (heard: string, id: number) => {
    if (isBye(heard)) { if (await say(cry("bye", locale), id)) close.current(); return; }
    const g = game.current;
    if (g) { const i = chosen(heard, g.items[g.at].options); if (i >= 0) return judge(i, id); if (heard.split(/\s+/).length < 4) { if (await say([{ text: t.liveAgain, lang: locale, mood: "explain" }], id)) hear(id); return; } put(null); } // more than a few words are a new question, not an answer
    setPhase("think"); setMood("think"); setLine(""); setTurn(null);
    let hum: Promise<boolean> | undefined; const slow = setTimeout(() => { if (run.current === id) hum = tell(cry("wait", locale), { mouth: (o, r, _, wide, bite) => robot.current?.talk(o, r, wide, bite) }); }, 2500);
    const got = await ask(heard, true); clearTimeout(slow); if (hum && run.current === id) await Promise.race([hum, new Promise((r) => setTimeout(r, 2000))]); /* "Hmm, let me think" is not cut off in the middle */ if (run.current !== id || !got) return;
    setTurn(got); const feel = moodOf(got), quiz = got.parts.find((p) => p.kind === "quiz"), words = got.bad ? [{ text: got.bad === "busy" ? t.tutorBusy : t.tutorError, lang: locale, mood: "sorry" } as Say] : spoken(got, locale);
    if (!(await say([...(got.engine === "own" && (feel === "sorry" || (feel === "happy" && got.parts.some((p) => p.kind === "cards"))) ? cry(feel, locale) : []), ...words], id))) return;
    if (quiz?.kind === "quiz" && quiz.items.length) await next({ items: quiz.items, at: 0, good: 0, mine: null }, id); else hear(id);
  };
  const press = () => { typed.current = false; if (phase === "listen") { quiet.current = 9; ear.current?.stop(); } else hear(halt()); };

  useEffect(() => {
    const d = box.current!; if (!d.open) d.showModal();
    const id = ++run.current; void say(cry("hello", locale), id).then((on) => { if (on) hear(id); });
    let awake: { release(): Promise<void> } | undefined; phone()?.awake(true); navigator.wakeLock?.request("screen").then((w) => { awake = w; }, () => {}); // a phone must not fall asleep in the middle of a talk
    const away = () => { if (document.hidden) { halt(); rest(); } }; document.addEventListener("visibilitychange", away);
    return () => { document.removeEventListener("visibilitychange", away); void awake?.release().catch(() => {}); phone()?.awake(false); halt(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const q = play?.items[play.at], cards = turn?.parts.flatMap((p) => (p.kind === "cards" ? p.words : [])).slice(0, 10) ?? [], fixed = turn?.parts.find((p) => p.kind === "fix"), status = { listen: t.liveListen, think: `${t.thinking}...`, speak: t.liveSpeak, rest: t.liveRest }[phase];
  return (
    <dialog ref={box} aria-label={t.live} onClose={(e) => { if (e.target === e.currentTarget) onClose(); }} className="talk m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden p-0 text-white">
      <div className="mx-auto flex h-full max-w-3xl flex-col px-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center gap-2"><h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{t.live}</h2>
          <LangSwitch value={lang} onPick={(l) => { setLang(l); speech.current = l; if (phase === "listen" && !play) hear(halt()); }} label={t.voiceLang} className="bg-white/15! [&_button[aria-pressed=false]]:text-white/75" />
          <button type="button" aria-label={t.voiceAi} title={t.voiceAi} onClick={() => { halt(); rest(); setVoices(true); }} className="round bg-white/15 text-white"><Icon name="user-sound" className="size-5" /></button></header>

        <button type="button" aria-label={phase === "speak" ? t.liveCut : t.voiceStart} onClick={press} className="relative isolate min-h-0 w-full flex-1 cursor-pointer outline-offset-[-3px]">
          <span aria-hidden className={`pointer-events-none absolute inset-0 -z-10 m-auto aspect-square h-[72%] max-w-full rounded-full bg-sky/10 transition-transform duration-500 ease-out ${phase === "listen" ? "halo scale-110 after:bg-white/15!" : phase === "speak" ? "scale-105" : "scale-90"}`} />
          <Live name={bot} mood={mood} hold={robot} size={1.04} bust={1.22} floor={-1.62} shade={0.4} className="size-full" />
        </button>

        <div className="flex min-h-28 flex-col items-center justify-end gap-2 text-center">
          {mine && <p className="rise max-w-xl rounded-3xl bg-white/14 px-4 py-2 text-balance break-words">{mine}</p>}
          <p aria-live="polite" className="max-w-2xl text-xl leading-snug font-semibold text-balance sm:text-2xl">{phase === "speak" && line ? line.split(/\s+/).map((w, i) => <span key={i} className={`transition-opacity duration-200 ${i < said ? "" : "opacity-45"}`}>{w} </span>) : <span className="font-medium text-white/80">{status}</span>}</p>
        </div>

        {q ? <div className="mt-3"><p className="mb-2 flex items-baseline justify-between gap-3"><b key={play.at} className="rise text-lg font-semibold">{q.ask}</b><span className="shrink-0 text-sm text-white/75">{play.at + 1}/{play.items.length}</span></p>
            <div className={`grid gap-2 text-ink sm:grid-cols-2 ${q.options.every((o) => o.length < 15) ? "grid-cols-2" : ""}`}>{q.options.map((o, i) => <button key={`${play.at}${o}`} type="button" disabled={play.mine !== null} onClick={() => void judge(i, halt())} className="rounded-2xl bg-card"><span className={`flex min-h-12 items-center gap-3 rounded-2xl border-2 border-b-4 px-3 py-1.5 text-left transition-[border-color,opacity] ${optionLook(q, i, play.mine)}`}><span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-sm font-semibold text-blue">{i + 1}</span>{o}</span></button>)}</div></div>
          : fixed?.kind === "fix" ? <p className="rise mt-3 flex items-center justify-center gap-2 rounded-2xl bg-white/14 px-4 py-3 text-lg font-semibold"><Icon name="check" className="size-5" />{fixed.right}</p>
          : cards.length > 0 && <ul className="no-bar mt-3 flex gap-2 overflow-x-auto">{cards.map((w, i) => <li key={w.word} className="rise shrink-0 rounded-2xl bg-white/14 px-4 py-2" style={{ "--i": i } as React.CSSProperties}><b className="block font-semibold">{w.word}</b><span className="text-sm text-white/80">{meaning(w, locale)}</span></li>)}</ul>}
        {mute && <p className="mt-3 rounded-2xl bg-white/14 px-4 py-2 text-sm">{t.voiceNoneHere}</p>}
        {trouble && <p role="alert" className="mt-3 rounded-2xl bg-white/14 px-4 py-2 text-sm">{why(trouble, t)}</p>}
        {typing && <form className="rise mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const text = draft.trim(); if (!text) return; setDraft(""); setMine(text); typed.current = true; void take(text, halt()); }}><input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500} placeholder={t.liveType} aria-label={t.liveType} className="min-h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[#0a1b40] outline-none placeholder:text-[#4d5f88]" /><button aria-label={t.send} disabled={!draft.trim()} className="round size-12 bg-white disabled:opacity-60"><Icon name="paper-plane-tilt" className="size-5 text-fill" /></button></form>}

        <footer className="mt-4 flex items-center justify-center gap-6">
          <button type="button" aria-pressed={typing} aria-label={t.liveType} title={t.liveType} onClick={() => setTyping(!typing)} className={`round size-14 ${typing ? "bg-white text-fill" : "bg-white/15 text-white"}`}><Icon name="keyboard" className="size-6" /></button>
          <button type="button" aria-label={phase === "listen" ? t.voiceStop : phase === "speak" ? t.liveCut : t.voiceStart} onClick={press} className={`round relative isolate size-20 ${phase === "listen" ? "halo bg-white text-fill" : "bg-fill text-white ring-2 ring-white/40"}`}>{phase === "listen" ? <Bars className="h-8" /> : phase === "think" ? <span aria-hidden className="flex items-center gap-1.5">{[0, 1, 2].map((d) => <span key={d} className="wave size-2.5 rounded-full bg-white" style={{ "--i": d * 2 } as React.CSSProperties} />)}</span> : <Icon name="microphone" className="size-9" />}</button>
          <button type="button" aria-label={t.liveEnd} title={t.liveEnd} onClick={onClose} className="round size-14 bg-[#d6294a] text-white"><Icon name="phone-disconnect" className="size-6" /></button>
        </footer>
      </div>
      <Sheet open={voices} onClose={() => { if (!voices) return; setVoices(false); hear(halt()); }} title={t.voiceAi} close={t.close}>{voices && <Voices t={t} locale={locale} />}</Sheet>
    </dialog>
  );
}
