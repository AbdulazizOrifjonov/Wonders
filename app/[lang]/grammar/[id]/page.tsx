import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Piece, Quiz } from "@/components/Answer";
import { BotArt } from "@/components/BotArt";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { Speak } from "@/components/Speak";
import { TimeLine } from "@/components/TimeLine";
import { rules } from "@/content/grammar";
import { questions, tenses } from "@/content/tenses";
import { getText } from "@/lib/i18n";
import { formula } from "@/lib/tutor";

export const dynamicParams = false;
export const generateStaticParams = () => rules.map(({ id }) => ({ id }));
type Props = { params: Promise<{ id: string }> };
const title = (id: string, i: number) => tenses.find((x) => x.id === id)?.name ?? rules.find((r) => r.id === id)?.title[i];
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: title((await params).id, { uz: 0, ru: 1, en: 2 }[(await getText()).locale]) }; }

export default async function RulePage({ params }: Props) {
  const { id } = await params, { t, locale } = await getText(), i = { uz: 0, ru: 1, en: 2 }[locale];
  const tense = tenses.find((x) => x.id === id), rule = rules.find((r) => r.id === id);
  if (!rule) notFound();
  const order = [...tenses.map((x) => x.id), ...rules.map((r) => r.id).filter((r) => !tenses.some((x) => x.id === r))], at = order.indexOf(id);
  const box = "tile rise p-5 sm:p-7", head = "mb-3 text-lg font-semibold sm:text-xl", turn = (n: number) => ({ "--i": n }) as React.CSSProperties, examples = (tense ?? rule).examples;
  const step = (to: string | undefined, next: boolean) => to && <Link href={`/grammar/${to}`} className={`btn btn-soft min-w-0 flex-1 ${next ? "ml-auto" : ""}`}>{!next && <Icon name="arrow-left" className="size-5 shrink-0" />}<span className="truncate">{title(to, i)}</span>{next && <Icon name="arrow-right" className="size-5 shrink-0" />}</Link>;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title={title(id, i)!} lead={tense && locale !== "en" ? tense.own[i] : undefined} art={tense ? "calendar" : "book"} back="/grammar" backLabel={t.back} />
      <div className="space-y-4 sm:space-y-5">
        {tense && <section className={box}><TimeLine tense={tense} names={[t.pastTime, t.nowTime, t.nextTime]} /></section>}
        <section className={box} style={turn(1)}><h2 className={head}>{t.whenUsed}</h2>
          {tense ? <ul className="space-y-2.5">{tense.uses.map((u) => <li key={u[2]} className="flex gap-3 leading-relaxed"><Icon name="check" className="mt-1 size-5 shrink-0 text-good" /><span>{u[i]}</span></li>)}</ul> : <p className="leading-relaxed">{rule.rule[i]}</p>}
          {tense && <><h3 className="mt-5 mb-2 text-sm font-medium text-soft">{t.signalWords}</h3><p className="flex flex-wrap gap-2">{tense.signals.map((s) => <span key={s} className="rounded-full bg-tint px-3.5 py-1.5 font-medium">{s}</span>)}</p></>}</section>
        <section className={box} style={turn(2)}><h2 className={head}>{t.howBuilt}</h2>
          {tense ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{([[t.formPlus, tense.form.plus], [t.formMinus, tense.form.minus], [t.formAsk, tense.form.ask]] as const).map(([name, lines]) => <div key={name} className="rounded-2xl bg-tint p-4"><p className="mb-2 text-sm text-soft">{name}</p>{lines.map((l) => <p key={l} className="font-medium leading-relaxed">{l}</p>)}</div>)}</div>
            : <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{rule.form.map((f) => <li key={f} className="rounded-2xl bg-tint px-4 py-3 font-medium">{formula(f, locale)}</li>)}</ul>}</section>
        <section className={box} style={turn(3)}><h2 className={head}>{t.ruleExamples}</h2><ul className="divide-y divide-line">{examples.map((e) => <li key={e[0]} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"><span className="min-w-0 flex-1"><span className="block text-lg font-medium">{e[0]}</span>{i < 2 && <span className="block text-soft">{e[i + 1]}</span>}</span><Speak text={e[0]} label={t.listen2} /></li>)}</ul></section>
        <section className={box} style={turn(4)}>{tense && <><h2 className={head}>{t.mindIt}</h2><p className="mb-6 leading-relaxed">{tense.note[i]}</p></>}<h2 className={head}>{t.usualMistake}</h2><Piece part={{ kind: "fix", wrong: (tense ?? rule).wrong, right: (tense ?? rule).right }} t={t} locale={locale} /></section>
        {tense && <section className={box} style={turn(5)}><h2 className={head}>{t.drill}</h2><Quiz items={questions(tense.id)} t={t} /></section>}
        <Link href={`/tutor?ask=${encodeURIComponent(rule.title[i])}`} className="tile tap flex items-center gap-3 p-4 sm:px-5"><BotArt className="-my-2 size-12" /><b className="flex-1 font-semibold">{t.askTutor}</b><Icon name="caret-right" className="size-5 text-soft" /></Link>
        <nav className="flex gap-3">{step(order[at - 1], false)}{step(order[at + 1], true)}</nav>
      </div>
    </div>
  );
}
