"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGo } from "@/lib/going";
import { greeted, handle } from "@/lib/first";
import { LOOKS, MAX_NAME } from "@/lib/progress";
import type { Ui } from "@/lib/ui";
import { useMe } from "@/lib/useMe";
import { update, useProgress } from "@/lib/useProgress";
import { fill } from "./Arena";
import { Art } from "./Art";
import { BotArt } from "./BotArt";
import { Icon } from "./Icon";
import { Star } from "./Star";
import { UserName } from "./UserName";

/** The buttons of the menu, in the order in which they are shown. */
const STOPS = ["home", "library", "search", "battle", "tutor", "profile"] as const, FIELD = "min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 text-lg focus:border-sky";
type Step = "name" | "user" | "tour" | "end";
/** The first opening: name, username, then the menu, button by button. Everything can be passed over. */
export default function Welcome({ t, onEnd }: { t: Ui & { search: string }; onEnd: () => void }) {
  const box = useRef<HTMLDialogElement>(null), router = useGo(), p = useProgress(), me = useMe(), [step, setStep] = useState<Step>("name"), [first, setFirst] = useState(""), [last, setLast] = useState(""), [at, setAt] = useState(0), [spot, setSpot] = useState<DOMRect | null>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  const end = (href?: string) => { greeted(); box.current?.close(); onEnd(); if (href) router.push(href); };
  const find = (i: number) => [...document.querySelectorAll<HTMLElement>(`aside a[href="/${STOPS[i]}"]`)].find((a) => a.offsetWidth > 0 && a.innerText !== "Wonders") ?? null; // the wide menu begins with the name of the site, which leads home too
  useLayoutEffect(() => { if (step !== "tour") return; const see = () => setSpot(find(at)?.getBoundingClientRect() ?? null); see(); addEventListener("resize", see); return () => removeEventListener("resize", see); }, [step, at]);
  const wide = !!spot && spot.top > 0 && spot.left < 300 && innerWidth >= 1024, texts = STOPS.map((s) => [{ home: t.home, search: t.search, library: t.mine, battle: t.battle, tutor: t.aiTeacher, profile: t.profile }[s], t[`tour_${s}`]] as const);
  const dots = <span role="img" aria-label={`${at + 1} / ${STOPS.length}`} className="flex gap-1.5">{STOPS.map((s, i) => <span key={s} className={`size-2 rounded-full transition-colors ${i === at ? "bg-fill dark:bg-sky" : "bg-line"}`} />)}</span>;
  return (
    <dialog ref={box} aria-label={t.welcome} onCancel={(e) => { e.preventDefault(); end(); }} className="welcome m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-transparent p-0 text-ink">
      {step === "tour" ? <div className="min-h-dvh" onClick={(e) => { if (e.target === e.currentTarget) setAt((i) => Math.min(STOPS.length - 1, i + 1)); }}>
        {spot && <span aria-hidden className="spot pointer-events-none fixed rounded-2xl" style={{ left: spot.left - 4, top: spot.top - 4, width: spot.width + 8, height: spot.height + 8 }} />}
        <section key={at} aria-live="polite" className="pop fixed inset-x-4 mx-auto max-w-sm rounded-3xl bg-card p-5 shadow-2xl lg:mx-0" style={!spot ? { top: "30%" } : wide ? { left: spot.right + 24, right: "auto", top: Math.min(spot.top, innerHeight - 260) } : { bottom: innerHeight - spot.top + 20 }}>
          <div className="flex items-start gap-3">{STOPS[at] === "tutor" && <BotArt className="-my-1 size-14 shrink-0" />}<div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{texts[at][0]}</h2>{dots}</div><p className="mt-1.5 text-pretty">{texts[at][1]}</p></div></div>
          <div className="mt-4 flex items-center justify-end gap-2">{at < STOPS.length - 1 && <button type="button" onClick={() => setStep("end")} className="-ml-2 mr-auto min-h-11 rounded-2xl px-2 font-medium whitespace-nowrap text-soft">{t.skip}</button>}<button type="button" autoFocus onClick={() => (at < STOPS.length - 1 ? setAt(at + 1) : setStep("end"))} className="btn min-h-11 px-5">{t.next}<Icon name="arrow-right" className="size-5" /></button></div>
        </section></div> : <div className="grid min-h-dvh place-items-end sm:place-items-center">
        <section key={step} className="rise w-full max-w-lg rounded-t-[2rem] bg-card p-6 pb-[calc(1.5rem+var(--down))] sm:rounded-[2rem] sm:p-8">
          {step === "name" ? <form onSubmit={(e) => { e.preventDefault(); const name = `${first.trim()} ${last.trim()}`.trim().slice(0, MAX_NAME); if (!name) return; update((x) => ({ ...x, name })); setStep("user"); }}>
            <Star className="mx-auto size-24" /><h1 className="mt-2 text-center text-2xl font-bold text-balance">{t.welcome}</h1><p className="mt-2 text-center text-soft text-balance">{t.welcomeText}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2"><label><span className="mb-1.5 block font-medium">{t.firstName}</span><input value={first} maxLength={20} autoComplete="given-name" onChange={(e) => setFirst(e.target.value)} className={FIELD} /></label><label><span className="mb-1.5 block font-medium">{t.lastName}</span><input value={last} maxLength={24} autoComplete="family-name" onChange={(e) => setLast(e.target.value)} className={FIELD} /></label></div>
            <fieldset className="mt-4"><legend className="mb-2 font-medium">{t.pickLook}</legend><div className="grid grid-cols-6 gap-1.5 sm:gap-2">{LOOKS.map((l) => <label key={l} className={`block cursor-pointer overflow-hidden rounded-xl border-3 sm:rounded-2xl bg-[radial-gradient(90%_90%_at_50%_15%,#fff_0%,#cfe0ff_55%,#8fb6fb_100%)] bg-origin-border transition-colors has-focus-visible:outline-3 has-focus-visible:outline-sky ${p.look === l ? "border-fill dark:border-sky" : "border-transparent"}`}><input type="radio" name="look" aria-label={t[`look_${l}`]} checked={p.look === l} onChange={() => update((x) => ({ ...x, look: l }))} className="sr-only" /><Art name={l} className="mx-auto size-full translate-y-[4%] scale-105" /></label>)}</div></fieldset>
            <button disabled={!first.trim()} className="btn mt-5 w-full text-lg">{t.next}<Icon name="arrow-right" className="size-5" /></button><button type="button" onClick={() => setStep("tour")} className="mx-auto mt-1 block min-h-11 px-6 text-soft">{t.skip}</button></form>
          : step === "user" ? <><h1 className="text-2xl font-bold text-balance">{t.userPick}</h1><p className="mt-1.5 mb-4 text-soft text-pretty">{t.welcomeUser}</p><UserName t={t} first={handle(p.name)} onDone={() => setStep("tour")} /><button type="button" onClick={() => setStep("tour")} className="mx-auto mt-2 block min-h-11 px-6 text-soft">{t.pocketLater}</button></>
          : <div className="text-center"><Art name="rocket" className="float mx-auto size-32" /><h1 className="mt-3 text-2xl font-bold text-balance">{p.name ? fill(t.welcomeDone, p.name.split(" ")[0]) : t.welcomeReady}</h1><p className="mt-2 text-soft text-balance">{t.welcomeLevel}</p>
            <button type="button" autoFocus onClick={() => end("/start")} className="btn mt-6 w-full text-lg">{t.welcomeGo}<Icon name="arrow-right" className="size-5" /></button><button type="button" onClick={() => end()} className="mx-auto mt-1 block min-h-11 px-6 text-soft">{me.user || p.name ? t.pocketLater : t.skip}</button></div>}
        </section></div>}
    </dialog>
  );
}
