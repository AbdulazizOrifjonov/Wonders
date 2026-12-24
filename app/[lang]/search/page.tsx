import { SearchView } from "@/components/SearchView";
import { getText } from "@/lib/i18n";

export default async function Results() {
  const { t, locale } = await getText();
  return <SearchView t={t} locale={locale} />;
}
