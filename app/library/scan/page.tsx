import { PageHead } from "@/components/PageHead";
import { Scanner } from "@/components/Scanner";
import { getText } from "@/lib/i18n";
export default async function ScanPage() {
  const { t, locale } = await getText();
  return <><PageHead title={t.scanTitle} lead={t.scanLead} back="/library" backLabel={t.back} /><Scanner t={t} locale={locale} /></>;
}
