import { PageHead } from "@/components/PageHead";
import { SettingsForm } from "@/components/SettingsForm";
import { getText } from "@/lib/i18n";

export default async function Settings() {
  const { t, locale } = await getText();
  return <><PageHead title={t.settings} art="gear" back="/profile" backLabel={t.back} /><SettingsForm t={t} locale={locale} /></>;
}
