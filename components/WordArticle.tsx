import Link from "next/link";
import type { WordPage } from "@/lib/dictionary";
import { posName, type WordUi } from "@/lib/names";
import type { Lang } from "@/lib/text";
import { BotArt } from "./BotArt";
import { Icon } from "./Icon";
import { GroupWord, SaveWord } from "./SaveWord";
import { Speak } from "./Speak";
import { WordLink } from "./WordLink";

/** Everything about one word. Without `page` it is still on its way: the word stands there already, with the translation that is known (`sub`). */
export function WordArticle({ word, of = "en", sub, page, t, locale, onBack }: { word: string; of?: Lang; sub?: string; page?: WordPage; t: WordUi; locale: Lang; onBack?: () => void }) {
  const { found, from } = page ?? { found: [], from: [] };
  const ipa = found.find((e) => Object.keys(e.ipa).length)?.ipa ?? {}, name = found[0]?.word ?? word, head = found[0]?.head ?? of;
  const order = (locale === "ru" ? (["ru", "uz", "en"] as const) : (["uz", "ru", "en"] as const)).filter((l) => l !== head && (head !== "en" || l !== "en")), label = { uz: t.inUzbek, ru: t.inRussian, en: t.inEnglish };
  const saved = { word: name, uz: found.find((e) => e.uz.length)?.uz[0] ?? "", ru: found.find((e) => e.ru.length)?.ru[0] ?? "" };
  const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;
  return (
    <article className="mx-auto max-w-3xl">
      {onBack ? <button type="button" onClick={onBack} aria-label={t.back} className="round mb-5 bg-card"><Icon name="arrow-left" /></button> : <Link href="/search" aria-label={t.back} className="round mb-5 bg-card"><Icon name="arrow-left" /></Link>}
      <header className="rise relative isolate overflow-hidden rounded-[2rem] bg-linear-to-br from-navy via-deep to-fill p-6 text-white sm:p-9">
        <p aria-hidden className="absolute -right-4 -bottom-8 -z-10 text-[11rem] leading-none font-black text-white/8 select-none">{[...name][0]}</p>
        <h1 className="text-3xl font-bold break-words sm:text-5xl">{name}</h1>
        <p className="mt-2 text-lg text-white/85">{ipa.uk ?? ipa.any}{ipa.us && ipa.us !== ipa.uk && <> · US {ipa.us}</>}</p>
        {from.length > 0 && <p className="mt-2 text-white/85">{t.baseForm}: {from.map((b) => <WordLink key={b} word={b} className="mr-3 font-semibold text-white underline underline-offset-4">{b}</WordLink>)}</p>}
        <div className="mt-6 flex flex-wrap gap-2 text-ink [&_[aria-pressed=true]]:bg-tint [&_[aria-pressed=true]]:text-blue"><Speak wide text={name} lang={head} label={t.listen} /><Speak wide text={name} lang={head} label={t.slow} rate={0.6} icon="gauge" />{head === "en" && <><SaveWord wide word={saved} save={t.save} saved={t.saved} /><GroupWord word={saved} t={t} /></>}<Link href={`/tutor?ask=${encodeURIComponent(name)}`} className="chip pl-1.5"><BotArt className="size-9" />{t.askTutor}</Link></div>
      </header>
      {!page && <section className="tile mt-4 p-5 sm:p-7" aria-busy>{sub && <p className="text-2xl leading-snug font-semibold break-words">{sub}</p>}{[88, 64, 76].map((w) => <span key={w} aria-hidden className="bone mt-4 h-4" style={{ width: `${w}%` }} />)}</section>}
      {found.map((e, i) => (
        <section key={e.id} className="tile rise mt-4 p-5 sm:p-7" style={turn(i + 1)}>
          <p className="flex items-center gap-3"><span className="text-soft italic">{posName(e.pos, locale)}</span>{e.level && <b className="rounded-xl bg-tint px-2.5 py-1 text-sm font-semibold text-blue">{e.level}</b>}</p>
          {e.uz.length + e.ru.length + e.en.length === 0 ? <p className="mt-2 text-soft">{t.noTranslation}</p> : <dl className="mt-3">{order.map((l, n) => (e[l].length > 0 || (n === 0 && head === "en")) && (
            <div key={l} className="flex flex-wrap items-start gap-x-3 not-first:mt-3 sm:flex-nowrap not-first:border-t-[1.5px] not-first:border-line not-first:pt-3"><dt className="w-full shrink-0 text-sm font-semibold text-blue sm:mt-1 sm:w-22">{label[l]}</dt>
              <dd lang={l} className={`min-w-0 flex-1 break-words ${e[l].length === 0 ? "text-soft" : n ? "text-lg" : "text-2xl leading-snug font-semibold"}`}>{l === "en" ? e.en.map((w, i) => <span key={w}>{i > 0 && ", "}<WordLink word={w} className="underline decoration-line underline-offset-4 hover:text-blue">{w}</WordLink></span>) : e[l].join(", ") || t.noTranslation}{e.guess & (l === "uz" ? 1 : l === "ru" ? 2 : 0) ? <span className="mt-1 block text-sm font-normal text-soft">{t.guessNote}</span> : null}</dd>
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
