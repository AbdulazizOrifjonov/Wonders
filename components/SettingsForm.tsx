"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { saveLook, speakIn, useLook } from "@/lib/look";
import { useAway } from "@/lib/net";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { saveVoiceRate, voiceRate } from "@/lib/voice";
import { Icon } from "./Icon";
import { Pocket } from "./Pocket";
import { Speak } from "./Speak";
import { Voices } from "./Voices";

export function SettingsForm({ t, locale }: { t: Ui; locale: string }) {
  const { dark, size, snow } = useLook(), away = useAway();
  const [rate, setRate] = useState(1);
  const [moved, setBig] = useState<number | null>(null), big = moved ?? size;
  useEffect(() => setRate(voiceRate()), []);
  const row = (icon: string, title: string, i: number, body: React.ReactNode, side?: React.ReactNode) => <section className="tile rise p-5 sm:p-6" style={{ "--i": i } as React.CSSProperties}><div className="flex flex-wrap items-center gap-3"><Icon name={icon} className="size-7 text-blue" /><h2 className="flex-[1_1_6.5rem] text-lg leading-tight font-semibold">{title}</h2>{side}</div>{body}</section>;
  const toggle = (on: boolean, label: string, press: () => void) => <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={press} className={`h-9 w-16 rounded-full p-1 transition-colors duration-300 ${on ? "bg-fill" : "bg-line"}`}><span className={`block size-7 rounded-full bg-white shadow transition-transform duration-300 ease-out ${on ? "translate-x-7" : ""}`} /></button>;
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <Link href="/install" className="tile rise flex items-center gap-4 p-4 sm:p-5"><img src="/app/icon-192.png?v=3" alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl" /><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{t.installApp}</b><span className="mt-0.5 block text-sm text-soft">Android, iPhone, Windows, Mac</span></span><Icon name="caret-right" className="size-5 text-soft" /></Link>
      <Pocket t={t} />
      {row("globe-hemisphere-west", t.language, 0, <>{away && <p className="mt-2 text-sm text-soft">{t.awayLang}</p>}<div className="mt-4 flex flex-wrap gap-2">{[["uz", "O'zbekcha"], ["ru", "Русский"], ["en", "English"]].map(([value, label]) => <button key={value} type="button" aria-pressed={locale === value} disabled={away && locale !== value} onClick={() => speakIn(value)} className="chip flex-[1_1_auto] justify-center px-1 disabled:opacity-50 sm:flex-1">{label}</button>)}</div></>)}
      {row("sun", `${t.theme}: ${dark ? t.dark : t.light}`, 1, null, toggle(dark, t.dark, () => saveLook("theme", dark ? "light" : "dark")))}
      {row("snowflake", t.snow, 2, null, toggle(snow, t.snow, () => saveLook("snow", snow ? "off" : "on")))}
      {row("text-aa", `${t.size}: ${big}%`, 3, <input type="range" aria-label={t.size} min={90} max={130} step={10} value={big} onChange={(e) => setBig(Number(e.target.value))} onPointerUp={() => saveLook("size", big)} onKeyUp={() => saveLook("size", big)} className="mt-3 block h-8 w-full accent-fill" />)}
      {row("gauge", `${t.rate}: ${rate.toFixed(1)}×`, 4, <input type="range" aria-label={t.rate} min={0.5} max={1.5} step={0.1} value={rate} className="mt-3 block h-8 w-full accent-fill" onChange={(e) => { const next = Number(e.target.value); setRate(next); saveVoiceRate(next); }} />, <Speak wide text="Every word is a new place." label={t.sample} />)}
      {row("user-sound", t.voiceAi, 5, <div className="mt-4"><Voices t={t} locale={locale as Lang} /></div>)}
    </div>
  );
}
