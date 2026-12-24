import { notFound } from "next/navigation";
import { PageHead } from "@/components/PageHead";
import { PictureGrid } from "@/components/Pictures";
import { pictures } from "@/content/pictures";
import { getText } from "@/lib/i18n";
export const dynamicParams = false;
export const generateStaticParams = () => pictures.map(({ id }) => ({ id }));
export default async function PictureGroup({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, group = pictures.find((g) => g.id === id);
  if (!group) notFound();
  const { t, locale } = await getText();
  return <><PageHead title={group.title[locale]} art="picture" back="/pictures" backLabel={t.back} /><PictureGrid words={group.words} t={t} none={t.none} locale={locale} /></>;
}
