import { Library, WordList } from "@/components/Library";
import { getText } from "@/lib/i18n";
import { SETS } from "@/lib/progress";
export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { t, locale } = await getText(), asked = await searchParams;
  const list = SETS.find((s) => s === asked.list), group = typeof asked.group === "string" ? asked.group.slice(0, 40) : undefined;
  return list || group ? <WordList key={list ?? group} t={t} locale={locale} back={t.back} list={list} group={group} /> : <Library t={t} locale={locale} />;
}
