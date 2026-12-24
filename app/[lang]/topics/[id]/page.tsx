import { notFound } from "next/navigation";
import { Lesson } from "@/components/Lesson";
import { PageHead } from "@/components/PageHead";
import { topics } from "@/content/topics";
import { getText } from "@/lib/i18n";

export const dynamicParams = false;
export const generateStaticParams = () => topics.map(({ id }) => ({ id }));
export default async function TopicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const topic = topics.find((x) => x.id === id);
  if (!topic) notFound();
  const { t, locale } = await getText();
  return <><PageHead title={topic.title[locale]} art="book" back="/topics" backLabel={t.back} /><Lesson topic={topic} t={t} locale={locale} /></>;
}
