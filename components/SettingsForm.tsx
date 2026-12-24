"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { saveVoiceRate, voiceRate } from "@/lib/voice";
import { Icon } from "./Icon";
import { Install } from "./Install";
import { Speak } from "./Speak";
import { Voices } from "./Voices";

export function SettingsForm({ t, locale, theme, size, snow }: { t: Ui; locale: string; theme: string; size: number; snow: boolean }) {
  const router = useRouter();
  const [rate, setRate] = useState(1);
  const [big, setBig] = useState(size);
  useEffect(() => setRate(voiceRate()), []);
  const save = (name: string, value: string | number) => { document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`; router.refresh(); };
  const row = (icon: string, title: string, i: number, body: React.ReactNode, side?: React.ReactNode) => <section className="tile rise p-5 sm:p-6" style={{ "--i": i } as React.CSSProperties}><div className="flex items-center gap-3"><Icon name={icon} className="size-7 text-blue" /><h2 className="flex-1 text-lg font-semibold">{title}</h2>{side}</div>{body}</section>;
  const dark = theme === "dark";
  const toggle = (on: boolean, label: string, press: () => void) => <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={press} className={`h-9 w-16 rounded-full p-1 transition-colors duration-300 ${on ? "bg-fill" : "bg-line"}`}><span className={`block size-7 rounded-full bg-white shadow transition-transform duration-300 ease-out ${on ? "translate-x-7" : ""}`} /></button>;
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <Install t={t} />
      {row("globe-hemisphere-west", t.language, 0, <div className="mt-4 grid grid-cols-3 gap-2">{[["uz", "O'zbekcha"], ["ru", "Русский"], ["en", "English"]].map(([value, label]) => <button key={value} type="button" aria-pressed={locale === value} onClick={() => save("lang", value)} className="chip justify-center px-1">{label}</button>)}</div>)}
      {row("sun", `${t.theme}: ${dark ? t.dark : t.light}`, 1, null, toggle(dark, t.dark, () => save("theme", dark ? "light" : "dark")))}
      {row("snowflake", t.snow, 2, null, toggle(snow, t.snow, () => save("snow", snow ? "off" : "on")))}
      {row("text-aa", `${t.size}: ${big}%`, 3, <input type="range" aria-label={t.size} min={90} max={130} step={10} value={big} onChange={(e) => setBig(Number(e.target.value))} onPointerUp={() => save("size", big)} onKeyUp={() => save("size", big)} className="mt-5 block w-full accent-fill" />)}
      {row("gauge", `${t.rate}: ${rate.toFixed(1)}×`, 4, <input type="range" aria-label={t.rate} min={0.5} max={1.5} step={0.1} value={rate} className="mt-5 block w-full accent-fill" onChange={(e) => { const next = Number(e.target.value); setRate(next); saveVoiceRate(next); }} />, <Speak wide text="Every word is a new place." label={t.sample} />)}
      {row("user-sound", t.voiceAi, 5, <div className="mt-4"><Voices t={t} locale={locale as Lang} /></div>)}
    </div>
  );
}
