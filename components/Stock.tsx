import Link from "next/link";
import type { AdminText } from "@/content/admin";
import { money } from "@/lib/plans";
import words from "@/lib/words.json";
import { Bars } from "./Charts";
import { Icon } from "./Icon";

/** How many words stand in all three languages, for the front page of the panel. */
export const THREE = words.three;
/** The dictionary in numbers (scripts/count.ts). One word means one row: the same thing in Uzbek, English and Russian. */
export function Stock({ a }: { a: AdminText }) {
  const { uz, en, ru } = words.words, tongues = [[a.inUz, uz.words], [a.inEn, en.words], [a.inRu, ru.words]] as [string, number][], [first] = words.show, heads = [a.inUz, a.inEn, a.inRu];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="tile p-5 sm:p-6 lg:col-span-2"><div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[1.2fr_1fr] lg:items-center"><div><h2 className="text-lg font-semibold">{a.three}</h2><p className="mt-1 text-5xl font-bold tabular-nums sm:text-6xl">{money(words.three)}</p>
        <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xl font-medium">{first.map((w, i) => <span key={w} className="flex items-center gap-2.5">{i > 0 && <span className="text-soft">=</span>}<span lang={["uz", "en", "ru"][i]}>{w}</span></span>)}</p><p className="mt-1.5 max-w-[60ch] text-soft text-pretty">{a.threeNote}</p></div>
        <div className="[&>dl]:mt-0"><Bars rows={[[a.threeSure, words.sure], [a.threeRough, words.three - words.sure]]} /></div></div></section>
      <section className="tile p-5 sm:p-6"><h2 className="text-lg font-semibold">{a.eachTongue}</h2><Bars rows={tongues} /><p className="mt-4 text-sm text-soft text-pretty">{a.namesToo.replace("{n}", money(en.names))}</p></section>
      <section className="tile p-5 sm:p-6"><h2 className="text-lg font-semibold">{a.byLevel}</h2><Bars rows={Object.entries(words.levels)} /></section>
      <section className="tile p-5 sm:p-6 lg:col-span-2"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">{a.examples}</h2><Link href="/search" className="flex min-h-11 items-center gap-1.5 font-semibold text-blue"><Icon name="magnifying-glass" className="size-5" />{a.tryWord}</Link></div>
        <table className="mt-3 w-full table-fixed text-left"><thead className="text-sm text-soft"><tr>{heads.map((h) => <th key={h} scope="col" className="border-b border-line py-2 pr-3 font-medium">{h}</th>)}</tr></thead><tbody>{words.show.map((row) => <tr key={row[1]}>{row.map((w, i) => <td key={i} lang={["uz", "en", "ru"][i]} className="border-b border-line/60 py-2.5 pr-3 break-words hyphens-auto">{w}</td>)}</tr>)}</tbody></table></section>
    </div>
  );
}
