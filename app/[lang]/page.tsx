import Link from "next/link";
import { Art } from "@/components/Art";
import { BattleTile } from "@/components/BattleTile";
import { First } from "@/components/First";
import { Hero } from "@/components/Hero";
import { Install } from "@/components/Install";
import { NewsCard } from "@/components/News";
import { LevelCard } from "@/components/LevelCard";
import { PlanCard } from "@/components/PlanCard";
import { Star } from "@/components/Star";
import { Streak } from "@/components/Streak";
import { Today } from "@/components/Today";
import { rules } from "@/content/grammar";
import { speaking, writing } from "@/content/phrases";
import { pictures } from "@/content/pictures";
import { topics } from "@/content/topics";
import { inEnglish, wordsOfTheDays } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
import type { ModelName } from "@/lib/models";
export const revalidate = 86_400; // for the words of the coming days

export default async function Home() {
  const { t, locale } = await getText();
  const days = wordsOfTheDays(14).map((d) => (locale === "en" ? { ...d, uz: [inEnglish(d.word) || d.uz.join(", ")] } : d)); // the English site explains the word in English
  const phrases = (sets: typeof speaking) => `${sets.reduce((n, s) => n + s.phrases.length, 0)} ${t.countPhrases}`;
  const cards: [string, ModelName, string, string][] = [
    ["/topics", "book", t.topicsCard, `${topics.length} ${t.countTopics}`], ["/speaking", "mic", t.speakingCard, phrases(speaking)],
    ["/frequent", "rocket", t.topCard, "A1 – C2"], ["/pictures", "picture", t.pictures, `${pictures.reduce((n, g) => n + g.words.length, 0)} ${t.countPictures}`]];
  const wide: [string, ModelName, string, string][] = [["/grammar", "calendar", t.grammar, `12 ${t.tenses}, ${rules.length} ${t.rulesCount}`], ["/writing", "pen", t.writingCard, phrases(writing)], ["/translate", "talk", t.translator, "EN · UZ · RU"]];
  const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;
  return (
    <>
      <div className="@container mb-4"><div className="flex items-center justify-between gap-2"><h1 className="flex items-center gap-1.5 text-lg font-bold lg:sr-only"><Star className="size-8 shrink-0 @max-[22rem]:hidden" />Wonders</h1><div className="ml-auto flex items-center gap-2 sm:gap-3"><Link href="/premium" className="tile tap flex items-center gap-2 rounded-full py-1.5 pr-3 pl-2 font-semibold sm:pr-5 @max-[19.5rem]:pr-2"><Art name="crown" className="size-8" /><span className="@max-[19.5rem]:sr-only">{t.premium}</span></Link><Streak label={t.streakDays} /></div></div></div>
      <First t={t} />
      <NewsCard t={{ news: t.news, newsClose: t.newsClose, letter: t.letter }} />
      <Install t={t} />
      <Hero label={t.slides} prev={t.prev} next={t.next} slides={[
        { art: "star", ghost: "WORD", title: t.heroWord, text: t.heroWordText, button: t.heroWordGo, href: "/search" }, { art: "battle", ghost: "BATTLE", title: t.heroBattle, text: t.heroBattleText, button: t.heroBattleGo, href: "/battle" }, { art: "teacher", ghost: "TUTOR", title: t.heroTutor, text: t.heroTutorText, button: t.askTutor, href: "/tutor" },
        { art: "calendar", ghost: "TENSE", title: t.heroGrammar, text: t.heroGrammarText, button: t.heroGrammarGo, href: "/grammar" },
        { art: "camera", ghost: "SNAP", title: t.heroScan, text: t.heroScanText, button: t.heroScanGo, href: "/library/scan" }, { art: "globe", ghost: "WORLD", title: t.heroPath, text: t.heroPathText, button: t.heroPathGo, href: "/journey" },
        { art: "mic", ghost: "VOICE", title: t.heroVoice, text: t.heroVoiceText, button: t.heroVoiceGo, href: "/speaking" }, { art: "picture", ghost: "LOOK", title: t.heroLook, text: t.heroLookText, button: t.heroLookGo, href: "/pictures" },
        { art: "rocket", ghost: "START", title: t.heroTop, text: t.heroTopText, button: t.heroTopGo, href: "/frequent" },
        { art: "crown", ghost: "CROWN", title: t.heroPremium, text: t.heroPremiumText, button: t.heroPremiumGo, href: "/premium" }]} />
      <LevelCard t={t} className="mt-5" />
      <PlanCard t={t} className="mt-3 sm:mt-5" />
      <BattleTile t={t} className="mt-3 sm:mt-5" />
      <Link href="/journey" className="tile tap rise mt-3 flex items-center gap-4 p-4 pr-5 sm:mt-5 lg:hidden"><Art name="globe" className="size-18 shrink-0" /><span className="min-w-0 flex-1"><b className="block text-lg leading-tight font-semibold">{t.journey}</b><span className="mt-0.5 block text-soft">{t.mapCard}</span></span></Link>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-5 lg:grid-cols-4">{cards.map(([href, art, title, sub], i) => (
        <li key={href} className="rise" style={turn(i + 2)}><Link href={href} className="tile tap flex h-44 flex-col overflow-hidden p-4 sm:h-52 sm:p-5"><b className="text-lg leading-tight font-semibold text-balance sm:text-xl">{title}</b><span className="mt-1 text-sm text-soft">{sub}</span><Art name={art} className="-mr-1 mt-auto size-22 self-end sm:size-28" late={i > 1} /></Link></li>))}</ul>
      <ul className="later mt-3 grid gap-3 sm:mt-5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">{wide.map(([href, art, title, sub], i) => (
        <li key={href} className={i ? "" : "sm:max-xl:col-span-2"}><Link href={href} className="tile tap flex h-32 items-center justify-between overflow-hidden pl-5 sm:pl-7"><span><b className="block text-xl font-semibold sm:text-2xl">{title}</b><span className="text-soft">{sub}</span></span><Art name={art} className="mr-3 size-28" late /></Link></li>))}</ul>
      <div className="later mt-3 grid gap-3 sm:mt-5 sm:gap-5 lg:grid-cols-[1.6fr_1fr]">
        {days.length > 0 && <Today days={days} title={t.today} label={t.listen} locale={locale} turn={8} />}
        <Link href="/practice" className="tile tap flex items-center gap-4 overflow-hidden p-6"><span className="flex-1"><b className="block text-xl font-semibold sm:text-2xl">{t.practice}</b><span className="mt-1 block text-soft">{t.practiceLead}</span></span><Art name="cards" className="size-28 shrink-0" late /></Link>
      </div>
    </>
  );
}
