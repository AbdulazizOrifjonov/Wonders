import type { PhraseSet } from "@/content/phrases";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";
import { Recorder } from "./Recorder";
import { Speak } from "./Speak";

export function PhraseSets({ sets, t, locale, record = false }: { sets: PhraseSet[]; t: Ui; locale: "uz" | "ru" | "en"; record?: boolean }) {
  return <div className="mx-auto max-w-3xl space-y-3">{sets.map((s, i) => (
    <details key={s.id} open={i === 0} className="tile rise" style={{ "--i": i } as React.CSSProperties}>
      <summary className="flex items-center gap-4 p-5 text-lg font-semibold sm:px-7 sm:text-xl"><span className="font-display text-blue">{i + 1}</span><span className="flex-1">{s.title[locale]}</span><Icon name="caret-right" className="chevron size-5 text-soft" /></summary>
      <div className="space-y-3 px-5 pb-6 sm:px-7"><p className="text-soft">{s.tip[locale]}</p>
        {s.phrases.map((p) => <div key={p.en} className="rounded-2xl bg-tint/60 p-4"><b className="text-lg font-semibold">{p.en}</b><span className="block text-soft">{locale === "ru" ? p.ru : p.uz}</span><p className="my-3">{p.example}</p>
          <div className="flex flex-wrap gap-2"><Speak wide text={p.example} label={t.listen2} />{record && <Recorder start={t.record} stop={t.stop} blocked={t.micBlocked} />}</div></div>)}
        <div className="rounded-2xl border-[1.5px] border-line p-4"><b className="flex items-center gap-2 font-semibold"><Icon name="warning-circle" className="size-5 text-bad" />{t.mistake}</b><p className="mt-2"><s className="text-bad">{s.mistake.wrong}</s></p><p className="font-semibold text-good">{s.mistake.right}</p><p className="mt-1 text-soft">{s.mistake.why[locale]}</p></div>
      </div></details>))}</div>;
}
