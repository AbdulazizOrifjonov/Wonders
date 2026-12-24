import { JourneyMap } from "@/components/JourneyMap";
import { PageHead } from "@/components/PageHead";
import { places } from "@/content/places";
import { levelWords } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export default async function Journey() {
  const { t, locale } = await getText();
  return <><PageHead title={t.journey} lead={t.journeyLead} art="globe" /><JourneyMap t={t} stops={places.map(({ level, name }) => ({ level, place: name[locale], words: levelWords(level).map((w) => w.word) }))} /></>;
}
