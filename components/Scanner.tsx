"use client";
import { useEffect, useRef, useState } from "react";
import { useGo } from "@/lib/going";
import { openable } from "@/lib/heic";
import { makeGroup } from "@/lib/progress";
import { pictures, read, rest, waiting, warm, words as find } from "@/lib/read";
import type { Found } from "@/lib/scan";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { update } from "@/lib/useProgress";
import { meaning } from "@/lib/useWords";
import { Camera } from "./Camera";
import { Icon } from "./Icon";
import { Live } from "./Live";
import { Speak } from "./Speak";

type Shot = { id: number; name: string; file: Blob; url: string; share: number; state: "wait" | "busy" | "done" | "bad"; text: string; words: Found[]; unknown: string[] };
let next = 1;

/** Pictures in, flashcards out: the text is read on this device, the dictionary finds the words, the learner picks. */
export function Scanner({ t, locale }: { t: Ui; locale: string }) {
  const router = useGo(), input = useRef<HTMLInputElement>(null), phone = useRef<HTMLInputElement>(null), step = useRef(false);
  const [shots, setShots] = useState<Shot[]>([]), [camera, setCamera] = useState(false), [over, setOver] = useState(false), [lang, setLang] = useState<Lang | null>(null), [off, setOff] = useState<Record<string, boolean>>({}), [text, setText] = useState<string | null>(null);
  const change = (id: number, part: Partial<Shot>) => setShots((all) => all.map((s) => (s.id === id ? { ...s, ...part } : s)));
  const take = (files: Iterable<File> | null | undefined) => { const fresh = pictures(files).slice(0, 12).map((file): Shot => ({ id: next++, name: file.name, file, url: URL.createObjectURL(file), share: 0, state: "wait", text: "", words: [], unknown: [] })); if (fresh.length) setShots((all) => [...all, ...fresh]); };

  useEffect(() => { take(waiting.splice(0)); return rest; }, []);
  useEffect(() => {
    const paste = (e: ClipboardEvent) => { const got = pictures(e.clipboardData?.files); if (got.length) { e.preventDefault(); take(got); } };
    addEventListener("paste", paste); return () => removeEventListener("paste", paste);
  }, []);
  const turn = shots.some((s) => s.state === "busy") ? undefined : shots.find((s) => s.state === "wait")?.id; // one after another, so that a small computer is not overrun
  useEffect(() => {
    const shot = shots.find((s) => s.id === turn); if (!shot) return;
    change(shot.id, { state: "busy", share: 0 });
    openable(shot.file).then((file) => { if (!file) throw new Error("picture"); if (file !== shot.file) change(shot.id, { file, url: URL.createObjectURL(file) }); return read(file, lang, (share) => change(shot.id, { share })); }).then(({ text, found }) => change(shot.id, { state: "done", share: 1, text, words: found.words, unknown: found.unknown }), () => change(shot.id, { state: "bad" }));
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = shots.some((s) => s.state === "busy" && !s.share), [slow, setSlow] = useState(false);
  useEffect(() => { if (!loading) return setSlow(false); const id = setTimeout(() => setSlow(true), 2000); return () => clearTimeout(id); }, [loading]);
  const busy = shots.some((s) => s.state === "wait" || s.state === "busy"), list = [...new Map(shots.flatMap((s) => s.words).reverse().map((w) => [w.word, w])).values()].reverse();
  const unknown = [...new Set(shots.flatMap((s) => s.unknown))], on = (w: Found) => !(off[w.word] ?? !w.sure), chosen = list.filter(on), whole = shots.map((s) => s.text.trim()).filter(Boolean).join("\n\n");
  const pick = (test: (w: Found) => boolean) => setOff(Object.fromEntries(list.map((w) => [w.word, !test(w)])));
  const make = () => {
    const day = new Date(), two = (n: number) => String(n).padStart(2, "0"); let name = "";
    update((p) => { const made = makeGroup(p, `${t.picture} ${two(day.getDate())}.${two(day.getMonth() + 1)}`, chosen.map(({ word, uz, ru }) => ({ word, uz, ru }))); name = made.name; return made.next; });
    router.push(`/practice?group=${encodeURIComponent(name)}&play=cards`);
  };
  const again = async () => { const found = await find(text ?? whole).catch(() => null); if (!found) return; setShots((all) => all.map((s, i) => (i ? { ...s, words: [], unknown: [], text: "" } : { ...s, words: found.words, unknown: found.unknown, text: text ?? whole }))); setText(null); };
  /** The camera covers the whole screen, so the "back" key of a phone closes the camera and not the page: it has a step of its own in the history. */
  const openCamera = () => { if (!("mediaDevices" in navigator)) return phone.current?.click(); history.pushState({ ...history.state, camera: true }, ""); step.current = true; setCamera(true); warm(lang); };
  const shutCamera = () => { setCamera(false); if (step.current) { step.current = false; history.back(); } }; // once, however often the cross is pressed
  useEffect(() => { if (!camera) return; const back = () => { step.current = false; setCamera(false); }; addEventListener("popstate", back); return () => removeEventListener("popstate", back); }, [camera]);

  return (
    <div className="mx-auto max-w-4xl" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      <input ref={phone} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />

      {camera ? <Camera t={t} last={shots.at(-1)?.url} onShot={(f) => take([f])} onClose={shutCamera} /> : (
        <section className={`tile rise relative overflow-hidden border-2 border-dashed p-5 text-center transition-colors duration-300 sm:p-7 ${over ? "border-fill bg-tint" : "border-sky"}`}>
          <Live name="camera" size={1.2} floor={-1.25} className={`mx-auto transition-transform duration-300 ${shots.length ? "h-32 w-44" : "h-52 w-72 max-w-full sm:h-60 sm:w-96"} ${over ? "scale-110" : ""}`} />
          <div className="mt-4 flex flex-wrap justify-center gap-3"><button type="button" onClick={openCamera} className="btn"><Icon name="camera" className="size-5" />{t.camOpen}</button><button type="button" onClick={() => input.current?.click()} className="btn btn-soft"><Icon name="image-square" className="size-5" />{t.camChoose}</button></div>
          <p className="mt-4 text-soft">{over ? t.dropNow : t.dropHint}</p>
        </section>)}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2"><span className="text-sm text-soft">{t.scanLang}</span>{([[null, t.scanAuto], ["en", "EN"], ["uz", "UZ"], ["ru", "RU"]] as [Lang | null, string][]).map(([l, name]) => <button key={name} type="button" aria-pressed={lang === l} onClick={() => { setLang(l); if (l !== lang) setShots((all) => all.map((s) => (s.state === "busy" ? s : { ...s, state: "wait" }))); }} className="chip">{name}</button>)}</div>

      {shots.length > 0 && <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{shots.map((s) => (
        <li key={s.id} className="tile pop relative aspect-[4/3] overflow-hidden"><img src={s.url} alt={s.name} className="size-full object-cover" />
          {(s.state === "busy" || s.state === "wait") && <span className="absolute inset-0 grid place-items-center bg-navy/45 text-2xl font-bold text-white"><span aria-hidden className="scan-line absolute inset-x-0 top-0 h-full" /><span role="status">{Math.round(s.share * 100)}%</span></span>}
          {s.state === "bad" && <span role="alert" className="absolute inset-0 grid place-items-center bg-navy/75 p-3 text-center text-sm text-white">{t.scanBad}</span>}
          {s.state === "done" && <span className="absolute bottom-2 left-2 rounded-full bg-card px-2.5 py-1 text-sm font-semibold">{s.words.length} {t.wordsCount}</span>}
          <button type="button" aria-label={`${t.remove}: ${s.name}`} onClick={() => { URL.revokeObjectURL(s.url); setShots((all) => all.filter((x) => x.id !== s.id)); }} className="round absolute top-2 right-2 size-9 bg-card/90"><Icon name="x" className="size-4" /></button></li>))}</ul>}

      {slow && <p role="status" className="rise mt-4 flex items-center justify-center gap-2 text-center text-soft"><Icon name="download-simple" className="size-5" />{t.scanFirst}</p>}

      {shots.length > 0 && !busy && list.length === 0 && <div role="status" className="rise mt-8 text-center"><h2 className="text-xl font-semibold">{t.scanEmpty}</h2><p className="mx-auto mt-2 max-w-md text-soft">{t.scanTips}</p></div>}

      {list.length > 0 && <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center gap-2"><h2 className="flex-1 text-xl font-semibold">{t.scanFound.replace("{n}", String(list.length))}</h2>
          <button type="button" className="chip" onClick={() => pick(() => true)}>{t.pickAll}</button><button type="button" className="chip" onClick={() => pick((w) => w.level !== "A1" && w.sure)}>{t.pickHard}</button><button type="button" className="chip" onClick={() => pick(() => false)}>{t.pickNone}</button></div>
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">{list.map((w, i) => (
          <li key={w.word} className={`tile rise flex items-center gap-3 px-4 py-3 transition-opacity ${on(w) ? "" : "opacity-60"}`} style={{ "--i": Math.min(i, 12) } as React.CSSProperties}>
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4"><input type="checkbox" checked={on(w)} onChange={() => setOff({ ...off, [w.word]: on(w) })} className="peer sr-only" /><span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${on(w) ? "border-fill bg-fill text-white" : "border-line"}`}>{on(w) && <Icon name="check" className="pop size-4" />}</span>
              <span className="min-w-0"><b className="text-lg font-semibold break-words">{w.word}</b>{w.seen.toLowerCase() !== w.word.toLowerCase() && <i className="ml-2 text-sm text-soft">{w.seen}</i>}<span className="line-clamp-2 text-soft">{meaning(w, locale)}</span></span></label>
            {w.level && <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-tint px-1.5 text-sm font-semibold text-blue">{w.level}</span>}<Speak text={w.word} label={t.listen2} /></li>))}</ul>
        {unknown.length > 0 && <p className="mt-4 text-sm break-words text-soft">{t.scanUnknown} {unknown.slice(0, 30).join(", ")}</p>}
        <div className="sticky bottom-[calc(5.5rem+var(--down))] z-20 mt-6 lg:bottom-6"><button type="button" onClick={make} hidden={!chosen.length || busy} className="btn pop w-full py-4 text-lg shadow-[0_16px_40px_-14px_#0b3a9c80]"><Icon name="cards-three" />{t.makeCards.replace("{n}", String(chosen.length))}</button></div>
      </section>}

      {whole && !busy && <details className="tile mt-6 p-5"><summary className="cursor-pointer font-semibold">{t.scanText}</summary><p className="mt-2 text-sm text-soft">{t.scanTextHint}</p>
        <textarea value={text ?? whole} onChange={(e) => setText(e.target.value)} rows={8} aria-label={t.scanText} className="mt-3 w-full rounded-2xl bg-paper p-4" /><button type="button" onClick={again} disabled={text === null} className="btn btn-soft mt-3"><Icon name="arrows-clockwise" className="size-5" />{t.scanAgain}</button></details>}
      <p className="mt-6 text-center text-sm text-soft">{t.scanNote}</p>
    </div>
  );
}
