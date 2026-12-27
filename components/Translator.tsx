"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Piece } from "@/lib/gloss";
import { api, OWN, useAway } from "@/lib/net";
import { once, patient, received, slices, target } from "@/lib/target";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { useListen } from "@/lib/useListen";
import { Art } from "./Art";
import { Icon } from "./Icon";
import { LangSwitch } from "./LangSwitch";
import { hearing, Mic, trouble } from "./Mic";
import { Speak } from "./Speak";
import { WordLink } from "./WordLink";

const post = (path: string, body: object, signal: AbortSignal) => api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r; });

/** The whole text by its meaning, and on request the dictionary translation under every word. `voice` opens the page ready for speaking: a big microphone instead of an empty sheet. */
export function Translator({ t, locale, clear, voice }: { t: Ui; locale: string; clear: string; voice: boolean }) {
  const [text, setText] = useState(""), [state, setState] = useState<"idle" | "busy" | "failed" | "part" | "day" | "rough">("idle");
  const [asked, setAsked] = useState(""), [whole, setWhole] = useState(""), [pieces, setPieces] = useState<Piece[] | null>(null), [shown, setShown] = useState(1), [open, setOpen] = useState(false), [copied, setCopied] = useState(false);
  const [wish, setWish] = useState<Lang | null>(null), [to, setTo] = useState<Lang>(voice && locale !== "en" ? "en" : (locale as Lang)); // into the language of the site; who speaks it wants English
  const offline = useAway(), away = useRef<AbortController | null>(null), result = useRef<HTMLElement>(null), kept = useRef(new Map<string, string>());
  const words = (pieces ?? []).filter((p) => p.word), english = words.length > 0 && !/[Ѐ-ӿ]/.test(asked) && words.filter((p) => p.word!.toLowerCase()[0] === p.text.toLowerCase()[0]).length * 2 >= words.length;
  const under = (p: Piece) => (to === "en" && !english ? p.word : to === "ru" ? p.ru || p.uz : p.uz || p.ru);
  const [lang, setLang] = useState<Lang>(voice && locale !== "en" ? (locale as Lang) : "en");
  const ear = useListen((heard, done) => { setText(heard); if (done) void run(heard); });
  useEffect(() => () => away.current?.abort(), []);
  const run = async (raw: string, into: Lang | null = wish) => {
    const text = once(raw.trim()); if (!text) return;
    const to = target(text, locale as Lang, into), parts = slices(text), mine = new AbortController(); away.current?.abort(); away.current = mine;
    setTo(to); setCopied(false); setState("busy"); setWhole(""); if (text !== asked) { setAsked(text); setPieces(null); setShown(1); setOpen(false); }
    const byWord: Promise<Piece[]> = text === asked && pieces ? Promise.resolve(pieces) : post("/api/gloss", { text: parts[0] }, mine.signal).then((r) => r.json());
    void byWord.then((p) => { if (!mine.signal.aborted) setPieces(p); }, () => {});
    let own = false, ready = ""; // what is translated to the end; a long text goes piece by piece
    try {
      const alone = !/\s/.test(text) && (await byWord.catch(() => [])).some((p) => p.word); // one word: the dictionary knows more about it, and at once
      if (alone) setOpen(true);
      else for (const part of parts) {
        const body = part.trim(), key = `${to} ${body}`, from = part.indexOf(body); let rough = ""; const before = ready + part.slice(0, from);
        if (body && !kept.current.has(key)) {
          const ask = () => received(() => post("/api/translate", { text: body, to }, mine.signal).then((r) => { own ||= r.headers.has(OWN); return r; }), (sofar) => { if (!mine.signal.aborted) setWhole(before + sofar); });
          const got = await (ready ? patient(ask, mine.signal) : ask()); if (own) rough = got; else kept.current.set(key, got);
        }
        if (mine.signal.aborted) return; ready = before + (kept.current.get(key) ?? rough) + part.slice(from + body.length); setWhole(ready);
      }
      if (!mine.signal.aborted) { setState(own ? "rough" : "idle"); if (own) setOpen(true); }
    } catch (e) { if (mine.signal.aborted) return; setWhole(ready); if (!ready) setOpen(true); setState((e as Error).message === "429" ? "day" : ready ? "part" : "failed"); }
  };
  /** The words of a long text come piece by piece too, or a phone would draw thousands of them at once. */
  const all = useMemo(() => slices(asked), [asked]);
  const further = async () => { const mine = away.current!, got: Piece[] | null = await post("/api/gloss", { text: all[shown] }, mine.signal).then((r) => r.json()).catch(() => null); if (got && !mine.signal.aborted) { setPieces((p) => [...(p ?? []), ...got]); setShown((n) => Math.max(n, shown + 1)); } };
  const wipe = () => { away.current?.abort(); setText(""); setAsked(""); setWhole(""); setPieces(null); setState("idle"); };
  const copy = async () => { try { await navigator.clipboard.writeText(whole); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the text can still be marked by hand */ } };
  /** On a phone the keyboard goes away and the translation comes into sight. */
  const show = () => { if (!matchMedia("(pointer: coarse)").matches) return; (document.activeElement as HTMLElement | null)?.blur(); setTimeout(() => result.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 250); };
  let n = 0;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <form onSubmit={(e) => { e.preventDefault(); show(); void run(text); }} className="tile rise flex min-h-72 flex-col p-5 transition-colors focus-within:border-sky sm:p-6">
        <textarea aria-label={t.translator} value={text} onChange={(e) => setText(e.target.value)} placeholder={hearing(ear, t) || t.pasteText} className="field-sizing-content max-h-[60dvh] min-h-40 flex-1 resize-none bg-transparent text-lg leading-relaxed placeholder:text-soft" />
        {voice && !text && <div className="pop flex flex-col items-center gap-3 pb-6"><Mic on={ear.on} busy={ear.busy || ear.opening} onClick={() => ear.toggle(lang, { long: true })} t={t} className="size-20 [&_svg]:size-9" /><p className="text-soft" role="status">{hearing(ear, t) || t.voicePress}</p></div>}
        {ear.trouble && <p role="alert" className="pop mb-1 flex items-start gap-2 text-bad"><Icon name="warning-circle" className="mt-0.5 size-5" />{trouble(ear.trouble, t)}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-4"><LangSwitch value={lang} onPick={setLang} label={t.voiceLang} className="max-sm:[&_button]:px-1.5" />{(!voice || text) && <Mic on={ear.on} busy={ear.busy || ear.opening} onClick={() => ear.toggle(lang, { long: true, before: text })} t={t} />}<span className="flex-1 text-right text-sm whitespace-nowrap text-soft">{text.length} / <span className="align-[-.14em] text-2xl leading-none text-blue">∞</span></span>{text && <button type="button" aria-label={clear} onClick={wipe} className="round pop"><Icon name="x" className="size-5" /></button>}
          <button disabled={state === "busy" || !text.trim()} className="btn max-sm:w-full"><Icon name="translate" className={`size-5 ${state === "busy" ? "animate-spin" : ""}`} />{t.translate}</button></div>
      </form>
      <section ref={result} aria-busy={state === "busy"} className="tile rise flex min-h-72 scroll-mt-4 flex-col p-5 sm:p-6" style={{ "--i": 2 } as React.CSSProperties}>
        <div className="mb-4 flex min-h-11 flex-wrap items-center gap-2"><h2 className="mr-auto font-semibold text-soft">{t.translation}</h2>
          <LangSwitch value={to} onPick={(l) => { setWish(l); setTo(l); if (asked) void run(asked, l); }} label={t.intoLang} />
          {whole && state !== "busy" && <span className="flex gap-2"><Speak key={whole} text={whole} lang={to} label={t.listen2} /><button type="button" aria-label={copied ? t.copiedIt : t.copyIt} title={t.copyIt} onClick={copy} className="round"><Icon name={copied ? "check" : "copy"} className="size-5" /></button></span>}</div>
        {!asked && <Art name="talk" className="float m-auto size-36 opacity-80" />}
        {whole ? <p aria-live="polite" lang={to} className="pop text-xl leading-relaxed font-semibold break-words whitespace-pre-wrap select-text">{whole}</p> : state === "busy" && [92, 70].map((w) => <span key={w} aria-hidden className="bone mt-2 mb-2 h-5" style={{ width: `${w}%` }} />)}
        {(state === "failed" || state === "part" || state === "day" || state === "rough") && <div role={state === "rough" ? "status" : "alert"} className="pop mt-3 flex flex-wrap items-center gap-3"><p className="flex min-w-48 flex-1 items-start gap-2"><Icon name={state === "rough" || offline ? "no-net" : "warning-circle"} className={`mt-0.5 size-5 ${state === "rough" ? "text-blue" : "text-bad"}`} />{state === "rough" ? t.roughNote : offline && state === "failed" ? (words.length ? t.roughNone : t.noNet) : state === "day" ? t.wholeDay : state === "part" ? t.wholePart : t.wholeFailed}</p>{state !== "day" && <button type="button" onClick={() => void run(asked)} className="chip"><Icon name="arrows-clockwise" className="size-5" />{t.tryAgain}</button>}</div>}
        {asked && pieces && words.length > 0 && <div className="mt-5 border-t border-line pt-3">
          <div className="flex items-center gap-2"><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 flex-1 items-center gap-2 text-left font-semibold text-soft transition-colors hover:text-ink"><Icon name="caret-right" className={`size-5 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />{t.wordByWord}</button>{open && english && <Speak text={asked} label={t.listen2} />}</div>
          {open && <p key={asked} className="mt-1 text-lg leading-loose whitespace-pre-wrap">{pieces.map((p, i) => p.word ? (
            <WordLink key={i} word={p.word} sub={under(p) || undefined} className="rise my-1 inline-flex max-w-full flex-col rounded-xl px-1.5 align-baseline leading-snug transition-colors hover:bg-tint" style={{ "--i": Math.min(n++, 24) * 0.6 } as React.CSSProperties}><span className="font-semibold">{p.text}</span><span className="max-w-44 truncate text-sm text-blue">{under(p) || "·"}</span></WordLink>
          ) : <span key={i}>{p.text}</span>)}</p>}
          {open && shown < all.length && <button type="button" onClick={() => void further()} className="chip mt-3"><Icon name="caret-right" className="size-5" />{t.moreWords}</button>}
        </div>}
      </section>
    </div>
  );
}
