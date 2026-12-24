"use client";
import { useEffect, useRef, useState } from "react";
import { saveVoice, voiceChoice } from "@/lib/choice";
import type { ModelName } from "@/lib/models";
import { botOf, PEOPLE, person, type Bot, type Who } from "@/lib/readers";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { hush, tell } from "@/lib/voice";
import { Art } from "./Art";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";

/** Five bars that move while a voice is heard. */
export const Bars = ({ className = "" }: { className?: string }) => <span aria-hidden className={`flex h-5 items-center gap-[3px] ${className}`}>{[0, 1, 2, 3, 4].map((i) => <span key={i} className="wave h-full w-[3px] rounded-full bg-current" style={{ "--i": i } as React.CSSProperties} />)}</span>;

const AT = { uz: 0, ru: 1, en: 2 } as const, ALL = Object.keys(PEOPLE) as Who[];
/** Two robots, a girl and a boy, with three voices each. Choosing a robot brings the voice of it that was used last; a press on
    a voice chooses it and lets you hear how it sounds, in any of the three languages. */
export function Voices({ t, locale }: { t: Ui; locale: Lang }) {
  const [lang, setLang] = useState<Lang>(locale), [who, setWho] = useState<Who>("madina"), [heard, setHeard] = useState<{ who: Who; state: "wait" | "on" } | null>(null), [silent, setSilent] = useState(false);
  const used = useRef<Record<Bot, Who>>({ robotGirl: "madina", robot: "sardor" }), bot = botOf(who);
  useEffect(() => { const w = voiceChoice(); used.current[botOf(w)] = w; setWho(w); return hush; }, []);
  const hear = async (w: Who, l = lang) => {
    if (heard?.who === w && l === lang) { hush(); return setHeard(null); }
    saveVoice(w); used.current[botOf(w)] = w; setWho(w); setHeard({ who: w, state: "wait" }); setSilent(false); let cut = false;
    const good = await tell([{ text: person(w).sample[l], lang: l }], { who: w, piece: () => setHeard((h) => { cut = h?.who !== w; return cut ? h : { who: w, state: "on" }; }) });
    setHeard((h) => { if (h?.who === w && !cut) { if (!good) setSilent(true); return null; } return h; });
  };
  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5">{(["robotGirl", "robot"] as const).map((b) => { const on = b === bot, talks = !!heard && botOf(heard.who) === b; return (
        <button key={b} type="button" aria-pressed={on} onClick={() => void hear(used.current[b])} className={`tap relative flex flex-col items-center overflow-hidden rounded-3xl border-[1.5px] px-2 pt-2 pb-3 ${on ? "border-fill bg-tint dark:border-sky" : "border-line bg-card"}`}>
          <span className={`transition-transform duration-500 ease-out ${on ? "" : "scale-85"}`}><span className={`block ${talks ? "sway" : ""}`}><Art name={b} className="size-32 sm:size-40" /></span></span>
          <b className="flex min-h-7 items-center gap-1.5 text-lg font-semibold">{b === "robot" ? t.botBoy : t.botGirl}{on && <span className="pop"><Icon name="check" className="size-5 text-blue" /></span>}</b></button>); })}</div>
      <LangSwitch value={lang} onPick={(l) => { hush(); setHeard(null); setLang(l); }} label={t.language} className="mt-4" />
      <ul key={bot} className="mt-3 grid gap-2.5">{ALL.filter((w) => botOf(w) === bot).map((w, i) => { const p = person(w), on = w === who, now = heard?.who === w ? heard.state : null; return (
        <li key={w} className="rise" style={{ "--i": i } as React.CSSProperties}><button type="button" aria-pressed={on} onClick={() => void hear(w)} className={`tap flex h-full w-full items-center gap-3 rounded-3xl border-[1.5px] p-3 text-left ${on ? "border-fill bg-tint dark:border-sky" : "border-line bg-card"}`}>
          <Art name={p.look as ModelName} className="size-16 shrink-0" />
          <span className="min-w-0 flex-1"><b className="flex items-center gap-1.5 text-lg font-semibold">{p.name}{on && <span className="pop"><Icon name="check" className="size-5 text-blue" /></span>}</b><span className="block text-sm leading-snug">{p.about[AT[locale]]}</span><span lang={lang} className="mt-1 line-clamp-2 text-sm leading-snug text-soft">{p.sample[lang].split(/(?<=[.!?]) /).slice(2).join(" ")}</span></span>
          <span className={`grid size-11 shrink-0 place-items-center rounded-full ${now ? "bg-fill text-white" : "bg-tint text-blue"} ${on && !now ? "bg-card!" : ""}`}>{now === "on" ? <Bars className="h-4" /> : now === "wait" ? <Icon name="arrows-clockwise" className="size-5 animate-spin" /> : <Icon name="speaker-high" className="size-5" />}</span></button></li>); })}</ul>
      {silent && <p role="alert" className="mt-3 rounded-2xl bg-tint p-3.5 text-sm">{t.voiceNoneHere}</p>}
      <p className="mt-4 flex gap-2.5 text-sm leading-relaxed text-soft"><Icon name="info" className="mt-0.5 size-5 shrink-0" />{t.voiceNet}</p>
    </div>
  );
}
