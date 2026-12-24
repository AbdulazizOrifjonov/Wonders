import { cookies } from "next/headers";
import { PageHead } from "@/components/PageHead";
import { SettingsForm } from "@/components/SettingsForm";
import { getText } from "@/lib/i18n";

export default async function Settings() {
  const { t, locale } = await getText();
  const jar = await cookies();
  return <><PageHead title={t.settings} art="gear" back="/profile" backLabel={t.back} /><SettingsForm t={t} locale={locale} theme={jar.get("theme")?.value === "dark" ? "dark" : "light"} size={Number(jar.get("size")?.value) || 100} snow={jar.get("snow")?.value !== "off"} /></>;
}
