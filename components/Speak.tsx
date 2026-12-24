"use client";
import { useRef, useState } from "react";
import type { Lang } from "@/lib/text";
import { hush, prepare, tell } from "@/lib/voice";
import { Icon } from "./Icon";

/** Reads a text aloud, English unless told otherwise; a second press stops it. A round button, or a labelled one with `wide`. */
export function Speak({ text, label, lang = "en", rate = 1, wide = false, icon = "speaker-high" }: { text: string; label: string; lang?: Lang; rate?: number; wide?: boolean; icon?: string }) {
  const [on, setOn] = useState(false), n = useRef(0);
  const say = () => { const mine = ++n.current; if (on) { hush(); return setOn(false); } setOn(true); void tell([{ text, lang }], { rate }).then(() => { if (n.current === mine) setOn(false); }); };
  return <button type="button" aria-label={wide ? undefined : `${label}: ${text.slice(0, 60)}`} onPointerEnter={() => prepare(text, lang, rate)} onClick={say} className={`relative isolate ${wide ? "chip" : "round"} ${on ? "halo" : ""}`}><Icon name={icon} className="size-5" />{wide && label}</button>;
}
