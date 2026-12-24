import type { Metadata } from "next";
import { Tutor } from "@/components/Tutor";
import { getText } from "@/lib/i18n";
import { starters } from "@/lib/tutor";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getText()).t.tutor }; }
export default async function TutorPage({ searchParams }: { searchParams: Promise<{ ask?: string | string[] }> }) {
  const { t, locale } = await getText(), { ask } = await searchParams;
  return <Tutor t={t} locale={locale} starters={starters(locale)} first={typeof ask === "string" ? ask.slice(0, 200) : undefined} />;
}
