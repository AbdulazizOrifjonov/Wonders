import { SearchView } from "@/components/SearchView";
import { pieces, search, suggest } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";

export default async function Results({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { t, locale } = await getText();
  const raw = (await searchParams).q;
  const q = ((Array.isArray(raw) ? raw[0] : raw) ?? "").trim().slice(0, 80);
  const hits = q ? search(q, 30, undefined, locale) : [];
  const split = hits.length ? [] : pieces(q);
  return <SearchView t={t} locale={locale} first={{ q, hits: hits.length ? hits : split, split: split.length > 0, near: q && !hits.length && !split.length ? suggest(q) : [] }} />;
}
