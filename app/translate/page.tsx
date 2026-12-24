import { PageHead } from "@/components/PageHead";
import { Translator } from "@/components/Translator";
import { MAX_TEXT } from "@/lib/gloss";
import { getText } from "@/lib/i18n";
export default async function Translate({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { t, locale } = await getText(), voice = (await searchParams).voice === "1";
  return <><PageHead title={voice ? t.voiceCard : t.translator} lead={voice ? t.voiceLead : t.translatorLead} art={voice ? "voice" : "talk"} back="/" backLabel={t.back} /><Translator t={t} locale={locale} max={MAX_TEXT} clear={t.clear} voice={voice} key={String(voice)} /></>;
}
