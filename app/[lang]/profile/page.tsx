import { Profile } from "@/components/Profile";
import { places } from "@/content/places";
import { levelWords } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
export default async function ProfilePage() {
  const { t, locale } = await getText();
  return <Profile journey={t.journey} t={t} locale={locale} stops={places.map(({ level, name }) => ({ level, place: name[locale], words: levelWords(level).map((w) => w.word) }))} />;
}
