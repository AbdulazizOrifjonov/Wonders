import { PageHead } from "@/components/PageHead";
import { Practice } from "@/components/Practice";
import { topics } from "@/content/topics";
import { levelWords } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
import { STEP } from "@/lib/practice";
import { SETS } from "@/lib/progress";

export default async function PracticePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { t, locale } = await getText();
  const asked = await searchParams, own = (uz?: string, ru?: string) => (locale === "ru" ? ru || uz : uz || ru) ?? "";
  const level = typeof asked.level === "string" && /^[ABC][12]$/.test(asked.level) ? asked.level : null;
  const step = level && typeof asked.step === "string" && /^[1-9]$/.test(asked.step) ? Number(asked.step) : null;
  const set = SETS.find((s) => s === asked.set), group = typeof asked.group === "string" ? asked.group.slice(0, 40) : undefined;
  const every = topics.flatMap((x) => x.words).map((w) => ({ word: w.en, meaning: own(w.uz, w.ru) }));
  const words = level ? levelWords(level).slice(step ? (step - 1) * STEP : 0, step ? step * STEP : undefined).map((w) => ({ word: w.word, meaning: own(w.uz[0], w.ru[0]) })) : every;
  const title = set ? { new: t.setNew, today: t.setToday, missed: t.setMissed, learned: t.setLearned }[set] : (group ?? (level ? `${level}${step ? `, ${step}-${t.step}` : ""}` : t.practice));
  const back = set ? `/library?list=${set}` : group ? `/library?group=${encodeURIComponent(group)}` : step ? "/journey" : level ? `/frequent?level=${level}` : "/";
  return <><PageHead title={title} art="cards" back={back} backLabel={t.back} /><Practice key={title} pool={set || group ? null : words} set={set} group={group} mix={!level && !set && !group} others={every.map((w) => w.meaning)} locale={locale} t={t} play={(["cards", "quiz", "match"] as const).find((k) => k === asked.play)} /></>;
}
