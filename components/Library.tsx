"use client";
import Link from "next/link";
import { useState } from "react";
import { useGo } from "@/lib/going";
import type { ModelName } from "@/lib/models";
import { pictures, waiting } from "@/lib/read";
import { dropGroup, SETS, sets, toggleInGroup, toggleSaved, type SetName } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { update, useProgress } from "@/lib/useProgress";
import { useMore } from "@/lib/useMore";
import { meaning, useWords } from "@/lib/useWords";
import { Art } from "./Art";
import { BattleTile } from "./BattleTile";
import { Count } from "./Count";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { NewGroup } from "./SaveWord";
import { Sheet } from "./Sheet";
import { Speak } from "./Speak";
import { WordRow } from "./WordRow";

const cards = (t: Ui): [SetName, ModelName, string, string][] => [["new", "star", t.setNew, t.setNewHint], ["today", "calendar", t.setToday, t.setTodayHint], ["missed", "ask", t.setMissed, t.setMissedHint], ["learned", "trophy", t.setLearned, t.setLearnedHint]];
const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** All of "My words", or the list or the group that the address names. */
export function MyWords({ t, locale, back }: { t: Ui; locale: string; back: string }) {
  const asked = useAsked(), list = SETS.find((s) => s === asked?.get("list")), group = asked?.get("group")?.slice(0, 40);
  return list || group ? <WordList key={list ?? group} t={t} locale={locale} back={back} list={list} group={group} /> : <Library t={t} locale={locale} />;
}

export function Library({ t, locale }: { t: Ui; locale: string }) {
  const p = useProgress(), router = useGo(), count = sets(p, Date.now()), { n, more, end } = useMore(p.saved.length);
  const [making, setMaking] = useState(false), [over, setOver] = useState(false), scan = "/library/scan";
  const drop = (e: React.DragEvent) => { e.preventDefault(); setOver(false); const got = pictures(e.dataTransfer.files); if (got.length) { waiting.push(...got); router.push(scan); } };
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={drop}>
      <PageHead title={t.myWords} />
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{cards(t).map(([id, art, title], i) => { const last = id === "learned"; return (
        <li key={id} className="rise" style={turn(i)}><Link href={`/library?list=${id}`} className={`tile tap relative flex h-40 flex-col overflow-hidden p-4 sm:h-44 sm:p-5 ${last ? "border-deep bg-fill text-white" : ""}`}>
          <span className={`leading-tight font-medium ${last ? "text-white" : "text-soft"}`}>{title}</span><Count to={count[id].length} className="mt-1 text-4xl font-bold" /><Art name={art} className="absolute right-3 bottom-3 size-18 sm:size-20" /></Link></li>); })}</ul>

      <BattleTile t={t} className="mt-5" />

      <Link href={scan} className={`tile tap rise relative mt-5 flex items-center gap-3 overflow-hidden border-2 border-dashed p-4 transition-colors sm:gap-6 sm:p-5 ${over ? "border-fill bg-tint" : "border-sky"}`} style={turn(4)}>
        <span className="ribbon">{t.isNew}</span><Art name="camera" className={`size-18 shrink-0 transition-transform duration-300 sm:size-32 ${over ? "scale-110" : ""}`} />
        <span className="min-w-0 flex-1 sm:pr-6"><b className="block pr-9 text-lg leading-tight font-semibold text-balance sm:pr-0 sm:text-xl">{over ? t.dropNow : t.scanTitle}</b><span className="mt-1 block text-soft">{t.scanTile}</span>
          <span className="mt-3 flex flex-wrap gap-2 text-sm font-semibold text-blue"><span className="flex items-center gap-1.5"><Icon name="camera" className="size-5" />{t.camOpen}</span><span className="flex items-center gap-1.5"><Icon name="upload-simple" className="size-5" />{t.camChoose}</span></span></span></Link>

      <h2 className="mt-9 mb-4 text-xl font-semibold">{t.groups}</h2>
      <div className="rise relative flex items-center gap-4 overflow-hidden rounded-3xl bg-linear-to-r from-navy to-fill p-5 text-white sm:px-8" style={turn(4)}><p className="min-w-0 flex-1 text-balance sm:text-lg">{t.groupsHint}</p><Art name="folder" className="float -my-4 size-24 sm:-my-6 sm:size-36" /></div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">{p.groups.map((g, i) => <li key={g.name} className="rise" style={turn(i + 5)}><Link href={`/library?group=${encodeURIComponent(g.name)}`} className="tile tap flex items-center gap-4 px-5 py-4"><Icon name="folder-simple" className="size-8 text-blue" /><b className="min-w-0 flex-1 truncate text-lg font-semibold">{g.name}</b><span className="text-soft">{g.words.length} {t.wordsCount}</span><Icon name="caret-right" className="size-5 text-soft" /></Link></li>)}
        <li className="rise" style={turn(p.groups.length + 5)}><button type="button" onClick={() => setMaking(true)} className="flex min-h-18 w-full items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-sky text-lg font-semibold text-blue transition-colors hover:bg-tint"><Icon name="plus" />{t.newGroup}</button></li></ul>
      <Sheet open={making} onClose={() => setMaking(false)} title={t.newGroup} close={t.close}><NewGroup t={t} onDone={(name) => { setMaking(false); router.push(`/library?group=${encodeURIComponent(name)}`); }} /></Sheet>

      <h2 className="mt-9 mb-4 flex items-baseline gap-3 text-xl font-semibold">{t.saved}<span className="text-base font-normal text-soft">{p.saved.length}</span></h2>
      {p.saved.length === 0 ? <div className="tile rise flex items-center gap-4 p-5 text-soft sm:gap-5 sm:p-6" style={turn(6)}><Art name="book" className="size-18 shrink-0 sm:size-24" /><p className="min-w-0 flex-1">{t.savedEmpty}</p></div>
        : <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">{p.saved.slice(0, n).map((s, i) => <WordRow key={s.word} word={s.word} sub={meaning(s, locale)} turn={i + 6}><Speak text={s.word} label={t.listen2} /><button type="button" aria-label={`${t.remove}: ${s.word}`} onClick={() => update((x) => toggleSaved(x, s))} className="round"><Icon name="trash" className="size-5" /></button></WordRow>)}{more && <li ref={end} aria-hidden className="h-px" />}</ul>}
    </div>
  );
}

/** One of the four lists, or one group. */
export function WordList({ t, locale, back, list, group }: { t: Ui; locale: string; back: string; list?: SetName; group?: string }) {
  const p = useProgress(), router = useGo();
  const card = cards(t).find(([id]) => id === list), own = p.groups.find((g) => g.name === group);
  const names = card ? sets(p, Date.now())[card[0]] : (own?.words.map((w) => w.word) ?? []);
  const words = useWords(names, p), { n, more, end } = useMore(words?.length ?? 0);
  return (
    <>
      <PageHead title={card?.[2] ?? group ?? ""} lead={card?.[3]} art={card?.[1] ?? "folder"} back="/library" backLabel={back} />
      {names.length === 0 ? <div className="rise py-10 text-center text-soft"><Art name="lens" className="float mx-auto mb-4 size-36" /><p className="mx-auto max-w-sm">{group ? t.groupEmpty : t.setEmpty}</p></div>
        : <><div className="mb-5 flex flex-wrap items-center justify-center gap-3"><Link href={`/practice?${card ? `set=${list}` : `group=${encodeURIComponent(group ?? "")}`}`} className="btn"><Icon name="cards-three" className="size-5" />{t.practise}</Link><span className="text-soft">{names.length} {t.wordsCount}</span></div>
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">{(words ?? []).slice(0, n).map((w, i) => <WordRow key={w.word} word={w.word} sub={meaning(w, locale)} badge={i + 1} turn={i}><Speak text={w.word} label={t.listen2} />{own && <button type="button" aria-label={`${t.remove}: ${w.word}`} onClick={() => update((x) => toggleInGroup(x, own.name, w))} className="round"><Icon name="trash" className="size-5" /></button>}</WordRow>)}{words && more && <li ref={end} aria-hidden className="h-px" />}</ul></>}
      {own && <p className="mt-8 text-center"><button type="button" className="chip text-bad" onClick={() => { if (confirm(`${t.remove}: ${own.name}?`)) { router.push("/library"); update((x) => dropGroup(x, own.name)); } }}><Icon name="trash" className="size-5" />{t.dropGroup}</button></p>}
    </>
  );
}
