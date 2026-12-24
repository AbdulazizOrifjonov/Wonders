import { PageHead } from "@/components/PageHead";
import { PictureGroups } from "@/components/Pictures";
import { pictures } from "@/content/pictures";
import { getText } from "@/lib/i18n";
export default async function Pictures() {
  const { t, locale } = await getText();
  return <><PageHead title={t.pictures} art="picture" back="/" backLabel={t.back} /><PictureGroups t={t} none={t.none} locale={locale} groups={pictures.map((g) => ({ id: g.id, title: g.title[locale], words: g.words }))} /></>;
}
