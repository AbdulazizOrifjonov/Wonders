import { PageHead } from "@/components/PageHead";
import { PhraseSets } from "@/components/PhraseSets";
import { speaking } from "@/content/phrases";
import { getText } from "@/lib/i18n";
export default async function SpeakingPage() { const { t, locale } = await getText(); return <><PageHead title={t.speakingCard} lead={t.speakingLead} art="mic" back="/" backLabel={t.back} /><PhraseSets sets={speaking} t={t} locale={locale} record /></>; }
