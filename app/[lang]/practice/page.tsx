import { PracticeHome } from "@/components/PracticeHome";
import { topics } from "@/content/topics";
import { getText } from "@/lib/i18n";

export default async function PracticePage() {
  const { t, locale } = await getText();
  const every = topics.flatMap((x) => x.words).map((w) => ({ word: w.en, meaning: locale === "ru" ? w.ru || w.uz : w.uz || w.ru }));
  return <PracticeHome t={t} back={t.back} locale={locale} every={every} />;
}
