"use client";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { PageHead } from "./PageHead";
import { Translator } from "./Translator";

/** The translator; "?voice=1" opens it ready for speaking. */
export function TranslateHome({ t, back, locale, max }: { t: Ui; back: string; locale: string; max: number }) {
  const voice = useAsked()?.get("voice") === "1";
  return <><PageHead title={voice ? t.voiceCard : t.translator} lead={voice ? t.voiceLead : t.translatorLead} art={voice ? "voice" : "talk"} back="/" backLabel={back} /><Translator t={t} locale={locale} max={max} clear={t.clear} voice={voice} key={String(voice)} /></>;
}
