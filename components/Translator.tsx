"use client";
import { useState } from "react";
import type { Piece } from "@/lib/gloss";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { useListen } from "@/lib/useListen";
import { Art } from "./Art";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";
import { hearing, Mic, trouble } from "./Mic";
import { Speak } from "./Speak";
import { WordLink } from "./WordLink";

/** `voice` opens the page ready for speaking: a big microphone instead of an empty sheet. */
export function Translator({ t, locale, max, clear, voice }: { t: Ui; locale: string; max: number; clear: string; voice: boolean }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const words = (pieces ?? []).filter((p) => p.word), source = (pieces ?? []).map((p) => p.text).join("");
  const english = !/[Ѐ-ӿ]/.test(source) && words.filter((p) => p.word!.toLowerCase()[0] === p.text.toLowerCase()[0]).length * 2 >= words.length;
  const under = (p: Piece) => (english ? (locale === "ru" ? p.ru || p.uz : p.uz || p.ru) : p.word);
  const [lang, setLang] = useState<Lang>(voice && locale !== "en" ? (locale as Lang) : "en");
  const ear = useListen((heard, done) => { const all = heard.slice(0, max); setText(all); if (done) run(all); });
  const run = async (text: string) => {
    if (!text.trim()) return;
    setState("busy");
    try {
      const reply = await fetch("/api/gloss", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      if (!reply.ok) throw new Error();
      setPieces(await reply.json()); setState("idle");
    } catch { setState("failed"); }
  };
  let n = 0;
  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-2">
      <form onSubmit={(e) => { e.preventDefault(); run(text); }} className="tile rise flex min-h-72 flex-col p-5 transition-colors focus-within:border-sky sm:p-6">
        <textarea aria-label={t.translator} value={text} maxLength={max} onChange={(e) => setText(e.target.value)} placeholder={hearing(ear, t) || t.pasteText} className="field-sizing-content min-h-40 flex-1 resize-none bg-transparent text-lg leading-relaxed placeholder:text-soft" />
        {voice && !text && <div className="pop flex flex-col items-center gap-3 pb-6"><Mic on={ear.on} busy={ear.busy || ear.opening} onClick={() => ear.toggle(lang, { long: true })} t={t} className="size-20 [&_svg]:size-9" /><p className="text-soft" role="status">{hearing(ear, t) || t.voicePress}</p></div>}
        {ear.trouble && <p role="alert" className="pop mb-1 flex items-start gap-2 text-bad"><Icon name="warning-circle" className="mt-0.5 size-5" />{trouble(ear.trouble, t)}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-4"><LangSwitch value={lang} onPick={setLang} label={t.voiceLang} />{(!voice || text) && <Mic on={ear.on} busy={ear.busy || ear.opening} onClick={() => ear.toggle(lang, { long: true, before: text })} t={t} />}<span className="flex-1 text-right text-sm text-soft">{text.length} / {max}</span>{text && <button type="button" aria-label={clear} onClick={() => { setText(""); setPieces(null); }} className="round pop"><Icon name="x" className="size-5" /></button>}
          <button disabled={state === "busy" || !text.trim()} className="btn max-sm:w-full"><Icon name="translate" className={`size-5 ${state === "busy" ? "animate-spin" : ""}`} />{t.translate}</button></div>
        {state === "failed" && <p role="alert" className="mt-3 text-bad">{t.failed}</p>}
      </form>
      <section aria-live="polite" className="tile rise flex min-h-72 flex-col p-5 sm:p-6" style={{ "--i": 2 } as React.CSSProperties}>
        <div className="mb-4 flex min-h-11 items-center justify-between gap-3"><h2 className="font-semibold text-soft">{t.wordByWord}</h2>{pieces && english && <Speak text={source} label={t.listen2} />}</div>
        {pieces ? <p key={source} className="text-lg leading-loose whitespace-pre-wrap">{pieces.map((p, i) => p.word ? (
          <WordLink key={i} word={p.word} sub={under(p) || undefined} className="rise my-1 inline-flex max-w-full flex-col rounded-xl px-1.5 align-baseline leading-snug transition-colors hover:bg-tint" style={{ "--i": Math.min(n++, 24) * 0.6 } as React.CSSProperties}><span className="font-semibold">{p.text}</span><span className="max-w-44 truncate text-sm text-blue">{under(p) || "·"}</span></WordLink>
        ) : <span key={i}>{p.text}</span>)}</p> : <Art name="talk" className="float m-auto size-36 opacity-80" />}
      </section>
    </div>
  );
}
