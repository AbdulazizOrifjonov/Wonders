"use client";
import { useEffect, useRef, useState } from "react";
import { saveTeacher, teacherChoice, voiceChoice } from "@/lib/choice";
import { SEX, type Look } from "@/lib/looks";
import { PEOPLE, person, type Who } from "@/lib/readers";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import type { Speaker } from "@/lib/useFace";
import { hush, tell } from "@/lib/voice";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";
import { Person } from "./Live";
import { LIGHT, Looks } from "./Looks";

/** Five bars that move while a voice is heard. */
export const Bars = ({ className = "" }: { className?: string }) => <span aria-hidden className={`flex h-5 items-center gap-[3px] ${className}`}>{[0, 1, 2, 3, 4].map((i) => <span key={i} className="wave h-full w-[3px] rounded-full bg-current" style={{ "--i": i } as React.CSSProperties} />)}</span>;

const AT = { uz: 0, ru: 1, en: 2 } as const, ALL = Object.keys(PEOPLE) as Who[];
/** Any of the eighteen people can be the teacher, each with three voices. Choosing one brings the voice that a girl or a boy used last; a press on
    a voice chooses it and lets you hear how it sounds, in any of the three languages. The chosen person stays in sight and says it with their own lips. */
export function Voices({ t, locale }: { t: Ui; locale: Lang }) {
  const [lang, setLang] = useState<Lang>(locale), [who, setWho] = useState<Who>("madina"), [heard, setHeard] = useState<{ who: Who; state: "wait" | "on" } | null>(null), [silent, setSilent] = useState(false);
  const used = useRef<Record<"f" | "m", Who>>({ f: "madina", m: "sardor" }), [teacher, setTeacher] = useState<Look | null>(null), face = useRef<Speaker | null>(null);
  useEffect(() => { const w = voiceChoice(); used.current[person(w).sex] = w; setWho(w); setTeacher(teacherChoice()); return hush; }, []);
  const hear = async (w: Who, by = teacher!) => {
    if (heard?.who === w && by === teacher) { hush(); return setHeard(null); }
    saveTeacher(by, w); used.current[SEX[by]] = w; setWho(w); setTeacher(by); setHeard({ who: w, state: "wait" }); setSilent(false); let cut = false;
    const good = await tell([{ text: person(w).sample[lang], lang }], { who: w, piece: () => setHeard((h) => { cut = h?.who !== w; return cut ? h : { who: w, state: "on" }; }), mouth: (open, round, _, wide, bite) => face.current?.talk(open, round, wide, bite) });
    setHeard((h) => { if (h?.who === w && !cut) { if (!good) setSilent(true); return null; } return h; });
  };
  return (
    <div>
      <div className={`sticky top-(--head,.75rem) z-1 overflow-hidden rounded-3xl shadow-[0_18px_30px_-22px_#0b2f83] ${LIGHT}`}>{teacher ? <Person name={teacher} hold={face} mood={heard ? "explain" : "hello"} className="mt-3 h-48 sm:h-60" /> : <div className="mt-3 h-48 sm:h-60" />}</div>
      <p className="mt-3 mb-2 flex items-baseline justify-between gap-3"><b className="font-semibold">{t.pickTeacher}</b>{teacher && <span key={teacher} className="rise text-right text-sm text-soft">{t[`look_${teacher}`]}</span>}</p>
      {teacher && <><Looks value={teacher} onPick={(l) => void hear(used.current[SEX[l]], l)} group="teacher" t={t} />
        <p className="mt-6 mb-2 font-semibold">{t.pickVoice}</p>
        <LangSwitch value={lang} onPick={(l) => { hush(); setHeard(null); setLang(l); }} label={t.language} />
        <ul key={SEX[teacher]} className="mt-3 grid gap-2.5">{ALL.filter((w) => person(w).sex === SEX[teacher]).map((w, i) => { const p = person(w), on = w === who, now = heard?.who === w ? heard.state : null; return (
          <li key={w} className="rise" style={{ "--i": i } as React.CSSProperties}><button type="button" aria-pressed={on} onClick={() => void hear(w)} className={`tap flex h-full w-full items-center gap-3 rounded-3xl border-[1.5px] p-3 pl-4 text-left ${on ? "border-fill bg-tint dark:border-sky" : "border-line bg-card"}`}>
            <span className="min-w-0 flex-1"><b className="flex items-center gap-1.5 text-lg font-semibold">{p.name}{on && <span className="pop"><Icon name="check" className="size-5 text-blue" /></span>}</b><span className="block text-sm leading-snug">{p.about[AT[locale]]}</span><span lang={lang} className="mt-1 line-clamp-2 text-sm leading-snug text-soft">{p.sample[lang].split(/(?<=[.!?]) /).slice(2).join(" ")}</span></span>
            <span className={`grid size-11 shrink-0 place-items-center rounded-full ${now ? "bg-fill text-white" : "bg-tint text-blue"} ${on && !now ? "bg-card!" : ""}`}>{now === "on" ? <Bars className="h-4" /> : now === "wait" ? <Icon name="arrows-clockwise" className="size-5 animate-spin" /> : <Icon name="speaker-high" className="size-5" />}</span></button></li>); })}</ul></>}
      {silent && <p role="alert" className="mt-3 rounded-2xl bg-tint p-3.5 text-sm">{t.voiceNoneHere}</p>}
      <p className="mt-4 flex gap-2.5 text-sm leading-relaxed text-soft"><Icon name="info" className="mt-0.5 size-5 shrink-0" />{t.voiceNet}</p>
    </div>
  );
}
