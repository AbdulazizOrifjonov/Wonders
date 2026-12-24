import { PageHead } from "@/components/PageHead";
import { TopicList } from "@/components/TopicList";
import { topics } from "@/content/topics";
import { getText } from "@/lib/i18n";
export default async function Topics() {
  const { t, locale } = await getText();
  return <><PageHead title={t.topicsCard} lead={t.topicsLead} art="book" back="/" backLabel={t.back} /><TopicList find={t.findTopic} none={t.none} topics={topics.map((x) => ({ id: x.id, icon: x.icon, title: x.title[locale], sub: `${x.words.length} ${t.wordsCount}`, words: x.words.flatMap((w) => [w.en, w.uz, w.ru]) }))} /></>;
}
