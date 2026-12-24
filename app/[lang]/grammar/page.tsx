import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHead } from "@/components/PageHead";
import { TenseTest } from "@/components/TenseTest";
import { TimeLine } from "@/components/TimeLine";
import { pairs, rules } from "@/content/grammar";
import { questions, tenses, TIMES } from "@/content/tenses";
import { getText } from "@/lib/i18n";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getText()).t.grammar }; }

export default async function Grammar() {
  const { t, locale } = await getText(), i = { uz: 0, ru: 1, en: 2 }[locale], ids = new Set(tenses.map((x) => x.id)), turn = (n: number) => ({ "--i": n }) as React.CSSProperties;
  return (
    <>
      <PageHead title={t.grammar} lead={t.grammarLead} art="calendar" back="/" backLabel={t.back} />
      {TIMES.map((time, n) => (
        <section key={time.id} className={`mb-7 ${n ? "later" : "rise"}`} style={turn(n + 1)}>
          <h2 className="mb-3 px-1 font-display text-lg font-semibold sm:text-xl">{time.name[i]}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">{tenses.filter((x) => x.time === time.id).map((x) => (
            <li key={x.id}><Link href={`/grammar/${x.id}`} className="tile tap flex h-full flex-col p-4 sm:p-5"><b className="text-lg leading-tight font-semibold">{x.name}</b>{locale !== "en" && <span className="mt-1 text-sm text-soft">{x.own[i]}</span>}<span className="mt-3 mb-2 block max-w-64"><TimeLine tense={x} /></span><span className="mt-auto text-soft">{x.examples[0][0]}</span></Link></li>))}</ul>
        </section>))}
      <TenseTest pool={questions()} t={t} />
      <h2 className="mt-8 mb-3 px-1 font-display text-lg font-semibold sm:text-xl">{t.otherRules}</h2>
      <ul className="later grid gap-3 sm:grid-cols-2">{rules.filter((r) => !ids.has(r.id)).map((r) => (
        <li key={r.id}><Link href={`/grammar/${r.id}`} className="tile tap flex h-full items-center gap-3 p-4 sm:px-5"><span className="min-w-0 flex-1"><b className="block font-semibold">{r.title[i]}</b><span className="block text-sm text-soft">{r.examples[0][0]}</span></span><Icon name="caret-right" className="size-5 shrink-0 text-soft" /></Link></li>))}</ul>
      <h2 className="mt-8 mb-3 px-1 font-display text-lg font-semibold sm:text-xl">{t.mixedUp}</h2>
      <div className="later grid items-start gap-3 sm:grid-cols-2">{pairs.map((p) => (
        <details key={p.words.join()} className="tile"><summary className="flex min-h-14 items-center gap-3 px-5 py-3 text-lg font-medium"><span className="flex-1">{p.words.join(" · ")}</span><Icon name="caret-right" className="chevron size-5 shrink-0 text-soft" /></summary>
          <div className="px-5 pb-5"><p className="leading-relaxed">{p.note[i]}</p><ul className="mt-3 space-y-2">{p.examples.map((e) => <li key={e[0]} className="rounded-2xl bg-tint px-4 py-2"><span className="block font-medium">{e[0]}</span>{i < 2 && <span className="block text-sm text-soft">{e[i + 1]}</span>}</li>)}</ul></div></details>))}</div>
    </>
  );
}
