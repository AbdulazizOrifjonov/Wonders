import { MyWords } from "@/components/Library";
import { getText } from "@/lib/i18n";
export default async function LibraryPage() {
  const { t, locale } = await getText();
  return <MyWords t={t} locale={locale} back={t.back} />;
}
