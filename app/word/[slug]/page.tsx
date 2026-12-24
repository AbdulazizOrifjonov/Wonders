import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { GroupWord, SaveWord } from "@/components/SaveWord";
import { Speak } from "@/components/Speak";
import { bases, entries } from "@/lib/dictionary";
import { getText } from "@/lib/i18n";
import { LANGS } from "@/lib/text";
import { posName, wordPage } from "@/lib/ui";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ of?: string | string[] }> };
const read = async (params: Props["params"]) => { try { return decodeURIComponent((await params).slug); } catch { notFound(); } };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: await read(params) }; }

export default async function Word({ params, searchParams }: Props) {
  const word = await read(params), asked = (await searchParams).of, of = LANGS.find((l) => l === asked);
  const found = entries(word, of), from = of && of !== "en" ? [] : bases(word);
  if ((!found.length || found[0].head !== "en") && !of && from.length) redirect(wordPage(from[0])); // "went" is a form of "go"
  if (!found.length) notFound();
  const { t, locale } = await getText();
  const ipa = found.find((e) => Object.keys(e.ipa).length)?.ipa ?? {}, name = found[0].word, head = found[0].head;
  const order = (locale === "ru" ? (["ru", "uz", "en"] as const) : (["uz", "ru", "en"] as const)).filter((l) => l !== head && (head !== "en" || l !== "en")), label = { uz: t.inUzbek, ru: t.inRussian, en: t.inEnglish };
  const saved = { word: name, uz: found.find((e) => e.uz.length)?.uz[0] ?? "", ru: found.find((e) => e.ru.length)?.ru[0] ?? "" };
  const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;
  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/search" aria-label={t.back} className="round mb-5 bg-card"><Icon name="arrow-left" /></Link>
      <header className="rise relative isolate overflow-hidden rounded-[2rem] bg-linear-to-br from-navy via-deep to-fill p-6 text-white sm:p-9">
        <p aria-hidden className="absolute -right-4 -bottom-8 -z-10 font-display text-[11rem] leading-none font-black text-white/8 select-none">{[...name][0]}</p>
        <h1 className="font-display text-3xl font-bold break-words sm:text-5xl">{name}</h1>
        <p className="mt-2 text-lg text-white/85">{ipa.uk ?? ipa.any}{ipa.us && ipa.us !== ipa.uk && <> · US {ipa.us}</>}</p>
        {from.length > 0 && <p className="mt-2 text-white/85">{t.baseForm}: {from.map((b) => <Link key={b} href={`/word/${encodeURIComponent(b)}`} className="mr-3 font-semibold text-white underline underline-offset-4">{b}</Link>)}</p>}
        <div className="mt-6 flex flex-wrap gap-2 text-ink [&_[aria-pressed=true]]:bg-tint [&_[aria-pressed=true]]:text-blue"><Speak wide text={name} lang={head} label={t.listen} /><Speak wide text={name} lang={head} label={t.slow} rate={0.6} icon="gauge" />{head === "en" && <><SaveWord wide word={saved} save={t.save} saved={t.saved} /><GroupWord word={saved} t={t} /></>}<Link href={`/tutor?ask=${encodeURIComponent(name)}`} className="chip"><Icon name="robot" className="size-5" />{t.askTutor}</Link></div>
      </header>
      {found.map((e, i) => (
        <section key={e.id} className="tile rise mt-4 p-5 sm:p-7" style={turn(i + 1)}>
          <p className="flex items-center gap-3"><span className="text-soft italic">{posName(e.pos, locale)}</span>{e.level && <b className="rounded-xl bg-tint px-2.5 py-1 text-sm font-semibold text-blue">{e.level}</b>}</p>
          {e.uz.length + e.ru.length + e.en.length === 0 ? <p className="mt-2 text-soft">{t.noTranslation}</p> : <dl className="mt-3">{order.map((l, n) => (e[l].length > 0 || (n === 0 && head === "en")) && (
            <div key={l} className="flex items-start gap-3 not-first:mt-3 not-first:border-t-[1.5px] not-first:border-line not-first:pt-3"><dt className="mt-1 w-22 shrink-0 text-sm font-semibold text-blue">{label[l]}</dt>
              <dd lang={l} className={`min-w-0 flex-1 break-words ${e[l].length === 0 ? "text-soft" : n ? "text-lg" : "text-2xl leading-snug font-semibold"}`}>{l === "en" ? e.en.map((w, i) => <span key={w}>{i > 0 && ", "}<Link href={wordPage(w)} className="underline decoration-line underline-offset-4 hover:text-blue">{w}</Link></span>) : e[l].join(", ") || t.noTranslation}{e.guess & (l === "uz" ? 1 : l === "ru" ? 2 : 0) ? <span className="mt-1 block text-sm font-normal text-soft">{t.guessNote}</span> : null}</dd>
              {e[l].length > 0 && <Speak text={e[l].slice(0, 3).join(", ")} lang={l} label={t.listen} />}</div>))}</dl>}
          {e.senses.length > 0 && <h2 className="mt-6 mb-2 font-semibold text-soft">{t.meanings}</h2>}
          <ol className="space-y-2">{e.senses.map((s, n) => { const own = locale === "ru" ? s.ru : s.uz, line = <><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-tint text-sm font-semibold text-blue">{n + 1}</span><span className="min-w-0 flex-1">{s.gloss}</span></>; return (
            <li key={n} className="rounded-2xl border-[1.5px] border-line">{s.example && !s.gloss ? <p className="flex items-start gap-3 p-3.5"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-tint text-sm font-semibold text-blue">{n + 1}</span><span>{s.example}{own && <span className="block text-soft">{own}</span>}</span></p> : s.example ? <details open={n < 3}><summary className="flex items-start gap-3 p-3.5">{line}<Icon name="caret-right" className="chevron mt-1 size-4 text-soft" /></summary><p className="pr-4 pb-4 pl-13.5">{s.example}{own && <span className="block text-soft">{own}</span>}</p></details> : <p className="flex items-start gap-3 p-3.5">{line}</p>}</li>); })}</ol>
          {e.synonyms.length > 0 && <><h2 className="mt-6 mb-2 font-semibold text-soft">{t.synonyms}</h2><p className="flex flex-wrap gap-2">{e.synonyms.map((s) => <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="chip">{s}</Link>)}</p></>}
        </section>
      ))}
    </article>
  );
}
