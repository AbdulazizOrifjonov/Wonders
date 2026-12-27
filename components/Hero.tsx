"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fileOf, sharp } from "@/lib/art";
import type { ModelName } from "@/lib/models";
import { isLook } from "@/lib/looks";
import { useBot } from "@/lib/useBot";
import { useStage } from "@/lib/useStage";
import { Icon } from "./Icon";
import { Person } from "./Live";

export type Slide = { art: ModelName | "teacher"; ghost: string; title: string; text: string; button: string; href: string };
/** Places of the stars, spread by hand so that none sits under the text. */
const STARS = [[4, 12, 10], [13, 78, 7], [22, 8, 6], [31, 88, 9], [40, 16, 7], [48, 70, 6], [55, 9, 10], [63, 90, 7], [71, 14, 6], [79, 80, 10], [88, 10, 8], [95, 62, 7], [92, 34, 5], [8, 48, 5]];

export function Hero({ slides: given, prev, next, label }: { slides: Slide[]; prev: string; next: string; label: string }) {
  const bot = useBot(), slides = given.map((s) => ({ ...s, art: s.art === "teacher" ? bot : s.art }));
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const { box, show, live } = useStage(slides.map((s) => (isLook(s.art) ? null : s.art)), { fog: "#0b2f83" }), from = useRef<number | null>(null), hold = useRef(false);

  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) setAuto(false); }, []);
  useEffect(() => { if (live) show.current?.go(at); }, [at, live, show]);
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => { if (!hold.current && !document.hidden) setAt((a) => (a + 1) % slides.length); }, 6000);
    return () => clearInterval(timer);
  }, [auto, slides.length]);

  const move = (to: number) => { setAuto(false); setAt((to + slides.length) % slides.length); };
  const drop = () => { from.current = null; show.current?.drag(0); };
  const s = slides[at], person = isLook(s.art) ? s.art : null;
  let n = 0;
  return (
    <section aria-roledescription="carousel" aria-label={label} className="@container relative isolate touch-pan-y overflow-hidden rounded-[2rem] bg-navy text-white shadow-[0_30px_60px_-30px_#081f55]"
      onPointerEnter={() => (hold.current = true)} onPointerLeave={() => { hold.current = false; show.current?.look(0, 0); drop(); }} onFocus={() => (hold.current = true)} onBlur={() => (hold.current = false)}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); show.current?.look(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); if (from.current !== null) show.current?.drag(((e.clientX - from.current) / r.width) * 1.6); }}
      onPointerDown={(e) => (from.current = e.clientX)} onPointerUp={(e) => { const by = from.current === null ? 0 : e.clientX - from.current; from.current = null; show.current?.drag(0); if (Math.abs(by) > 50) move(at + (by < 0 ? 1 : -1)); }} onPointerCancel={drop}>
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_72%_45%,#2a6cf0_0%,#0f41ab_45%,transparent_100%)]" />
      {STARS.map(([x, y, size], i) => <svg key={i} viewBox="0 0 20 20" aria-hidden className="twinkle absolute -z-10 fill-white/70" style={{ left: `${x}%`, top: `${y}%`, width: size * 1.4, "--i": i } as React.CSSProperties}><path d="M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10" /></svg>)}
      <p key={`g${at}`} aria-hidden className="absolute inset-x-0 top-6 -z-10 text-center text-[21cqw] leading-none font-black whitespace-nowrap text-white/10 select-none md:top-1/2 md:-translate-y-1/2">{[...s.ghost].map((c, i) => <span key={i} className="ghost" style={{ "--i": i } as React.CSSProperties}>{c}</span>)}</p>

      <div className="grid grid-cols-[minmax(0,1fr)] md:min-h-88 md:grid-cols-[1fr_1.05fr]">
        <div className="relative z-10 order-2 flex flex-col items-start justify-center px-6 pb-6 md:order-1 md:py-10 md:pl-10">
          <h2 key={`t${at}`} aria-label={s.title} className="text-2xl leading-tight font-bold sm:text-4xl">
            {s.title.split(" ").map((word, w) => <span key={w} aria-hidden className="mr-[.28em] inline-block">{[...word].map((c, i) => <span key={i} className="letter" style={{ "--i": n++ } as React.CSSProperties}>{c}</span>)}</span>)}</h2>
          <p key={`p${at}`} className="rise mt-3 min-h-12 max-w-sm text-white/85 sm:text-lg" style={{ "--i": 6 } as React.CSSProperties}>{s.text}</p>
          <div className="mt-5 flex w-full flex-wrap items-center gap-x-5 gap-y-4">
            <Link href={s.href} className="btn border-sky bg-white text-deep hover:bg-tint hover:text-blue">{s.button}<Icon name="arrow-right" className="size-5" /></Link>
            <div className="flex max-w-full items-center gap-0.5 sm:gap-1">
              <button type="button" aria-label={prev} onClick={() => move(at - 1)} className="round shrink-0 bg-white/10 text-white hover:bg-white/20"><Icon name="caret-left" className="size-5" /></button>
              {slides.map((x, i) => <button key={x.art} type="button" aria-label={x.title} aria-current={i === at} onClick={() => move(i)} className="grid h-8 w-5 min-w-0 place-items-center"><span className={`h-2 w-full max-w-4 rounded-full bg-white transition duration-500 ${i === at ? "" : "scale-x-50 opacity-40"}`} /></button>)}
              <button type="button" aria-label={next} onClick={() => move(at + 1)} className="round shrink-0 bg-white/10 text-white hover:bg-white/20"><Icon name="caret-right" className="size-5" /></button>
            </div>
          </div>
        </div>
        <div className="relative order-1 h-56 sm:h-72 md:order-2 md:h-auto" aria-hidden>
          {person ? <Person name={person} mood="hello" className="rise absolute! inset-x-0 top-3 bottom-0" /> : !live && <img key={s.art} {...sharp("3d", fileOf(s.art), "320px")} className="pop absolute inset-0 m-auto h-4/5 object-contain" />}
          <div ref={box} className={`absolute inset-0 size-full mask-[linear-gradient(90deg,transparent,#000_16%,#000_92%,transparent)] transition-opacity duration-500 ${live && !person ? "" : "opacity-0"}`} />
        </div>
      </div>
    </section>
  );
}
