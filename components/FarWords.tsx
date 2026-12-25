"use client";
import { useEffect, useState } from "react";
import { useAway } from "@/lib/net";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { far, type Far } from "@/lib/web";
import { RowBones } from "./Bones";
import { Speak } from "./Speak";

/** What open dictionaries on the web know about a word that this one does not have. `none` stands there when they do not know it either. */
export function FarWords({ q, t, locale, none }: { q: string; t: Ui; locale: Lang; none?: React.ReactNode }) {
  const [found, setFound] = useState<{ q: string; list: Far[] } | null>(null), away = useAway();
  useEffect(() => {
    if (away) return; let left = false;
    const timer = setTimeout(async () => { const list = await far(q, locale).catch(() => []); if (!left) setFound({ q, list }); }, 700); // not at every letter
    return () => { clearTimeout(timer); left = true; };
  }, [q, locale, away]);
  if (away && found?.q !== q) return none;
  if (found?.q !== q) return <div role="status" className="pt-4"><p className="mb-4 text-center text-soft">{t.lookingWeb}</p><RowBones n={2} /></div>;
  if (!found.list.length) return none;
  const order: Lang[] = locale === "ru" ? ["ru", "en", "uz"] : locale === "en" ? ["en", "uz", "ru"] : ["uz", "en", "ru"], name = { uz: t.inUzbek, ru: t.inRussian, en: t.inEnglish };
  return (
    <section className="rise mt-6">
      <h2 className="mb-3 text-soft">{t.fromWeb}</h2>
      <ul className="grid grid-cols-1 gap-3">{found.list.map((f) => (
        <li key={f.url} className="tile p-5">
          <dl className="grid grid-cols-1 gap-2">{order.filter((l) => f[l]).map((l) => (
            <div key={l} className="flex items-center gap-3"><dt className="w-22 shrink-0 text-sm font-semibold text-blue">{name[l]}</dt><dd lang={l} className="min-w-0 flex-1 text-lg font-semibold break-words">{f[l]}</dd><Speak text={f[l]} lang={l} label={t.listen2} /></div>))}</dl>
          {f.note && <p className="mt-3 text-soft">{f.note}</p>}
          <a href={f.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-blue underline underline-offset-4">{f.from}</a>
        </li>))}</ul>
    </section>
  );
}
