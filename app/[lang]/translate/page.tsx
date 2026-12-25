import { TranslateHome } from "@/components/TranslateHome";
import { getText } from "@/lib/i18n";
export default async function Translate() {
  const { t, locale } = await getText();
  return <TranslateHome t={t} back={t.back} locale={locale} />;
}
