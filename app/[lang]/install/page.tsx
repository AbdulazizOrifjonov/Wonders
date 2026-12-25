import type { Metadata } from "next";
import { GetApp, type Kind } from "@/components/GetApp";
import { PageHead } from "@/components/PageHead";
import { ways, type Device } from "@/content/install";
import { getText } from "@/lib/i18n";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getText()).t.installApp }; }
export default async function InstallPage() {
  const { t, locale } = await getText(), i = { uz: 0, ru: 1, en: 2 }[locale];
  const kinds: Kind[] = (Object.keys(ways) as Device[]).map((id) => { const w = ways[id]; return { id, name: w.name, file: w.file, size: w.size?.[i], steps: w.steps.map((s) => ({ icon: s.icon, text: s.text[i] })), note: w.note[i] }; });
  return <><PageHead title={t.installApp} lead={t.installLead} art="rocket" back="/profile" backLabel={t.back} /><GetApp kinds={kinds} t={t} /></>;
}
