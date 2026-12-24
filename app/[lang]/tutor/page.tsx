import type { Metadata } from "next";
import { Tutor } from "@/components/Tutor";
import { getText } from "@/lib/i18n";
import { starters } from "@/lib/tutor";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getText()).t.tutor }; }
export default async function TutorPage() {
  const { t, locale } = await getText();
  return <Tutor t={t} locale={locale} starters={starters(locale)} />;
}
