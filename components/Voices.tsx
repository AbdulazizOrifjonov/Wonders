"use client";
import { useEffect, useRef, useState } from "react";
import { saveTeacher, teacherChoice, voiceChoice } from "@/lib/choice";
import type { ModelName } from "@/lib/models";
import { isFace, PEOPLE, person, TEACHERS, type Teacher, type Who } from "@/lib/readers";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import type { Stage } from "@/lib/useStage";
import { hush, tell } from "@/lib/voice";
import { Art } from "./Art";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";
import { Live } from "./Live";

/** Five bars that move while a voice is heard. */
export const Bars = ({ className = "" }: { className?: string }) => <span aria-hidden className={`flex h-5 items-center gap-[3px] ${className}`}>{[0, 1, 2, 3, 4].map((i) => <span key={i} className="wave h-full w-[3px] rounded-full bg-current" style={{ "--i": i } as React.CSSProperties} />)}</span>;

const AT = { uz: 0, ru: 1, en: 2 } as const, ALL = Object.keys(PEOPLE) as Who[], NAMES = { robotGirl: "botGirl", robot: "botBoy", personScarf: "faceGirl", personDoppi: "faceBoy" } as const satisfies Record<Teacher, keyof Ui>;
/** Four teachers, two robots and two people, with three voices each. Choosing one brings the voice it used last; a press on
    a voice chooses it and lets you hear how it sounds, in any of the three languages. A person says it with their own lips. */
export function Voices({ t, locale }: { t: Ui; locale: Lang }) {
  const [lang, setLang] = useState<Lang>(locale), [who, setWho] = useState<Who>("madina"), [heard, setHeard] = useState<{ who: Who; state: "wait" | "on" } | null>(null), [silent, setSilent] = useState(false);
  const used = useRef<Record<Teacher, Who>>({ robotGirl: "madina", robot: "sardor", personScarf: "nilufar", personDoppi: "sardor" }), [bot, setBot] = useState<Teacher>("robotGirl"), face = useRef<Stage | null>(null);
  useEffect(() => { const w = voiceChoice(), b = teacherChoice(); used.current[b] = w; setWho(w); setBot(b); return hush; }, []);
  const hear = async (w: Who, b = bot, l = lang) => {
    if (heard?.who === w && b === bot && l === lang) { hush(); return setHeard(null); }
    saveTeacher(b, w); used.current[b] = w; setWho(w); setBot(b); setHeard({ who: w, state: "wait" }); setSilent(false); let cut = false;
    const good = await tell([{ text: person(w).sample[l], lang: l }], { who: w, piece: () => setHeard((h) => { cut = h?.who !== w; return cut ? h : { who: w, state: "on" }; }), mouth: (open, round, _, wide, bite) => face.current?.talk(open, round, wide, bite) });
    setHeard((h) => { if (h?.who === w && !cut) { if (!good) setSilent(true); return null; } return h; });
  };
  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5">{(Object.keys(NAMES) as Teacher[]).map((b) => { const on = b === bot, talks = !!heard && on; return (
        <button key={b} type="button" aria-pressed={on} onClick={() => void hear(used.current[b], b)} className={`tap relative flex flex-col items-center overflow-hidden rounded-3xl border-[1.5px] px-2 pt-2 pb-3 ${on ? "border-fill bg-tint dark:border-sky" : "border-line bg-card"}`}>
          <span className={`transition-transform duration-500 ease-out ${on ? "" : "scale-85"}`}>{on && isFace(b) ? <Live name={b} hold={face} mood={talks ? "explain" : "hello"} className="size-32 sm:size-40" /> : <span className={`block ${talks ? "sway" : ""}`}><Art name={b} className="size-32 sm:size-40" /></span>}</span>
          <b className="flex min-h-7 items-center gap-1.5 text-lg font-semibold">{t[NAMES[b]]}{on && <span className="pop"><Icon name="check" className="size-5 text-blue" /></span>}</b></button>); })}</div>
      <LangSwitch value={lang} onPick={(l) => { hush(); setHeard(null); setLang(l); }} label={t.language} className="mt-4" />
      <ul key={bot} className="mt-3 grid gap-2.5">{ALL.filter((w) => person(w).sex === TEACHERS[bot]).map((w, i) => { const p = person(w), on = w === who, now = heard?.who === w ? heard.state : null; return (
        <li key={w} className="rise" style={{ "--i": i } as React.CSSProperties}><button type="button" aria-pressed={on} onClick={() => void hear(w)} className={`tap flex h-full w-full items-center gap-3 rounded-3xl border-[1.5px] p-3 text-left ${on ? "border-fill bg-tint dark:border-sky" : "border-line bg-card"}`}>
          <Art name={isFace(bot) ? bot : (p.look as ModelName)} className="size-16 shrink-0" />
          <span className="min-w-0 flex-1"><b className="flex items-center gap-1.5 text-lg font-semibold">{p.name}{on && <span className="pop"><Icon name="check" className="size-5 text-blue" /></span>}</b><span className="block text-sm leading-snug">{p.about[AT[locale]]}</span><span lang={lang} className="mt-1 line-clamp-2 text-sm leading-snug text-soft">{p.sample[lang].split(/(?<=[.!?]) /).slice(2).join(" ")}</span></span>
          <span className={`grid size-11 shrink-0 place-items-center rounded-full ${now ? "bg-fill text-white" : "bg-tint text-blue"} ${on && !now ? "bg-card!" : ""}`}>{now === "on" ? <Bars className="h-4" /> : now === "wait" ? <Icon name="arrows-clockwise" className="size-5 animate-spin" /> : <Icon name="speaker-high" className="size-5" />}</span></button></li>); })}</ul>
      {silent && <p role="alert" className="mt-3 rounded-2xl bg-tint p-3.5 text-sm">{t.voiceNoneHere}</p>}
      <p className="mt-4 flex gap-2.5 text-sm leading-relaxed text-soft"><Icon name="info" className="mt-0.5 size-5 shrink-0" />{t.voiceNet}</p>
    </div>
  );
}
