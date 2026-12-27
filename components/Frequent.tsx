import Link from "next/link";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { Rows } from "./Rows";
import { inEnglish, levelWords } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
import { LEVELS } from "@/lib/practice";

export async function Frequent({ level }: { level: string }) {
  const { t, locale } = await getText();
  return <><PageHead title={t.topCard} lead={t.heroTopText} art="rocket" back="/" backLabel={t.back} />
    <nav className="mb-6 flex flex-wrap items-center justify-center gap-2">{LEVELS.map((l) => <Link key={l} href={`/frequent/${l}`} scroll={false} aria-current={l === level ? "page" : undefined} className="chip px-5 font-semibold">{l}</Link>)}<Link href={`/practice?level=${level}`} className="btn min-h-10 py-1.5"><Icon name="cards-three" className="size-5" />{t.practise}</Link></nav>
    <Rows key={level} label={t.listen2} words={levelWords(level, 300).map((w) => [w.word, (locale === "en" && inEnglish(w.word)) || (locale === "ru" ? (w.ru.length ? w.ru : w.uz) : w.uz.length ? w.uz : w.ru).slice(0, 4).join(", ")])} /></>;
}
