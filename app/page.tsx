import Link from "next/link";
import { Art } from "@/components/Art";
import { Hero } from "@/components/Hero";
import { Icon } from "@/components/Icon";
import { Install } from "@/components/Install";
import { Speak } from "@/components/Speak";
import { Streak } from "@/components/Streak";
import { rules } from "@/content/grammar";
import { speaking, writing } from "@/content/phrases";
import { pictures } from "@/content/pictures";
import { topics } from "@/content/topics";
import { wordOfTheDay } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
import type { ModelName } from "@/lib/models";
export const dynamic = "force-dynamic";

export default async function Home() {
  const { t, locale } = await getText();
  const today = wordOfTheDay();
  const phrases = (sets: typeof speaking) => `${sets.reduce((n, s) => n + s.phrases.length, 0)} ${t.countPhrases}`;
  const cards: [string, ModelName, string, string][] = [
    ["/topics", "book", t.topicsCard, `${topics.length} ${t.countTopics}`], ["/speaking", "mic", t.speakingCard, phrases(speaking)],
    ["/frequent", "rocket", t.topCard, "A1 – C2"], ["/pictures", "picture", t.pictures, `${pictures.reduce((n, g) => n + g.words.length, 0)} ${t.countPictures}`]];
  const wide: [string, ModelName, string, string][] = [["/grammar", "calendar", t.grammar, `12 ${t.tenses}, ${rules.length} ${t.rulesCount}`], ["/writing", "pen", t.writingCard, phrases(writing)], ["/translate", "talk", t.translator, "EN · UZ · RU"]];
  const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2"><h1 className="font-display text-lg font-bold lg:sr-only">Wonders</h1><div className="ml-auto flex items-center gap-2 sm:gap-3"><Link href="/premium" className="tile tap flex items-center gap-2 rounded-full py-1.5 pr-3 pl-2 font-semibold sm:pr-5"><Art name="crown" className="size-8" />{t.premium}</Link><Streak label={t.streakDays} /></div></div>
      <Install t={t} card />
      <Hero label={t.slides} prev={t.prev} next={t.next} slides={[
        { art: "star", ghost: "WORD", title: t.heroWord, text: t.heroWordText, button: t.heroWordGo, href: "/search" }, { art: "robot", ghost: "TUTOR", title: t.heroTutor, text: t.heroTutorText, button: t.askTutor, href: "/tutor" },
        { art: "calendar", ghost: "TENSE", title: t.heroGrammar, text: t.heroGrammarText, button: t.heroGrammarGo, href: "/grammar" },
        { art: "camera", ghost: "SNAP", title: t.heroScan, text: t.heroScanText, button: t.heroScanGo, href: "/library/scan" }, { art: "globe", ghost: "WORLD", title: t.heroPath, text: t.heroPathText, button: t.heroPathGo, href: "/journey" },
        { art: "mic", ghost: "VOICE", title: t.heroVoice, text: t.heroVoiceText, button: t.heroVoiceGo, href: "/speaking" }, { art: "picture", ghost: "LOOK", title: t.heroLook, text: t.heroLookText, button: t.heroLookGo, href: "/pictures" },
        { art: "rocket", ghost: "START", title: t.heroTop, text: t.heroTopText, button: t.heroTopGo, href: "/frequent" },
        { art: "crown", ghost: "CROWN", title: t.heroPremium, text: t.heroPremiumText, button: t.heroPremiumGo, href: "/premium" }]} />
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{cards.map(([href, art, title, sub], i) => (
        <li key={href} className="rise" style={turn(i + 2)}><Link href={href} className="tile tap flex h-44 flex-col overflow-hidden p-4 sm:h-52 sm:p-5"><b className="text-lg leading-tight font-semibold text-balance sm:text-xl">{title}</b><span className="mt-1 text-sm text-soft">{sub}</span><Art name={art} fly className="-mr-1 mt-auto size-22 self-end sm:size-28" /></Link></li>))}</ul>
      <ul className="mt-3 grid gap-3 sm:mt-5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">{wide.map(([href, art, title, sub], i) => (
        <li key={href} className={`rise ${i ? "" : "sm:max-xl:col-span-2"}`} style={turn(i + 6)}><Link href={href} className="tile tap flex h-32 items-center justify-between overflow-hidden pl-5 sm:pl-7"><span><b className="block text-xl font-semibold sm:text-2xl">{title}</b><span className="text-soft">{sub}</span></span><Art name={art} fly className="mr-3 size-28" /></Link></li>))}</ul>
      <div className="mt-3 grid gap-3 sm:mt-5 sm:gap-5 lg:grid-cols-[1.6fr_1fr]">
        {today && <section className="tile rise relative p-6 sm:p-8" style={turn(8)}>
          <h2 className="flex items-center gap-2 text-soft"><Icon name="sparkle" className="size-5 text-blue" />{t.today}</h2>
          <p className="mt-3 flex flex-wrap items-center gap-4"><Link href={`/word/${encodeURIComponent(today.word)}`} className="font-display text-3xl font-bold break-all hover:text-blue sm:text-4xl">{today.word}</Link><Speak text={today.word} label={t.listen} /></p>
          <p className="mt-2 text-xl">{(locale === "ru" ? today.ru : today.uz).slice(0, 3).join(", ")}</p>
          {today.senses[0]?.example && <p className="mt-3 text-soft">{today.senses[0].example}</p>}</section>}
        <Link href="/practice" className="tile tap rise flex items-center gap-4 overflow-hidden p-6" style={turn(9)}><span className="flex-1"><b className="block text-xl font-semibold sm:text-2xl">{t.practice}</b><span className="mt-1 block text-soft">{t.practiceLead}</span></span><Art name="cards" fly className="size-28 shrink-0" /></Link>
      </div>
    </>
  );
}
