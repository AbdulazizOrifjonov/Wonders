import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { Speak } from "@/components/Speak";
import { WordRow } from "@/components/WordRow";
import { levelWords } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export default async function Frequent({ searchParams }: { searchParams: Promise<{ level?: string | string[] }> }) {
  const { t, locale } = await getText();
  const asked = (await searchParams).level;
  const level = LEVELS.find((l) => l === asked) ?? "A1";
  return <><PageHead title={t.topCard} lead={t.heroTopText} art="rocket" back="/" backLabel={t.back} />
    <nav className="mb-6 flex flex-wrap items-center justify-center gap-2">{LEVELS.map((l) => <Link key={l} href={`/frequent?level=${l}`} scroll={false} aria-current={l === level ? "page" : undefined} className="chip px-5 font-semibold">{l}</Link>)}<Link href={`/practice?level=${level}`} className="btn min-h-10 py-1.5"><Icon name="cards-three" className="size-5" />{t.practise}</Link></nav>
    <ol key={level} className="grid grid-cols-1 gap-3 lg:grid-cols-2">{levelWords(level, 300).map((w, i) => <WordRow key={w.word} word={w.word} badge={i + 1} turn={i} sub={(locale === "ru" ? (w.ru.length ? w.ru : w.uz) : w.uz.length ? w.uz : w.ru).slice(0, 4).join(", ")}><Speak text={w.word} label={t.listen2} /></WordRow>)}</ol></>;
}
