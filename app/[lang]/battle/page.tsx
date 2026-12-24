import { Battle } from "@/components/Battle";
import { getText } from "@/lib/i18n";
export default async function BattlePage() {
  const { t, locale } = await getText();
  return <Battle t={t} locale={locale} back={t.back} />;
}
