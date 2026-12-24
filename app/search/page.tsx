import { SearchView } from "@/components/SearchView";
import { answer } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";

export default async function Results({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { t, locale } = await getText();
  const raw = (await searchParams).q;
  const q = ((Array.isArray(raw) ? raw[0] : raw) ?? "").trim().slice(0, 80);
  return <SearchView t={t} locale={locale} first={{ q, ...answer(q, undefined, locale) }} />;
}
