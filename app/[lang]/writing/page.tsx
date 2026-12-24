import { PageHead } from "@/components/PageHead";
import { PhraseSets } from "@/components/PhraseSets";
import { writing } from "@/content/phrases";
import { getText } from "@/lib/i18n";
export default async function WritingPage() { const { t, locale } = await getText(); return <><PageHead title={t.writingCard} lead={t.writingLead} art="pen" back="/" backLabel={t.back} /><PhraseSets sets={writing} t={t} locale={locale} /></>; }
