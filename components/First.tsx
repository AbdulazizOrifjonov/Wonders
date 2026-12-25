"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { greets } from "@/lib/first";
import { afterIntro } from "@/lib/intro";
import { parse } from "@/lib/progress";
import type { Ui } from "@/lib/ui";

const Welcome = dynamic(() => import("./Welcome"), { ssr: false });
/** On the home page. Only a newcomer's phone loads what is behind it. */
export function First({ t }: { t: Ui & { search: string } }) {
  const [on, setOn] = useState(false);
  useEffect(() => { let p: string | null = null, user = null; try { p = localStorage.getItem("wonders.progress"); user = JSON.parse(localStorage.getItem("wonders.me") ?? "{}").user ?? null; } catch { /* nothing is kept yet */ } if (greets(parse(p), user)) return afterIntro(() => setOn(true)); }, []);
  return on ? <Welcome t={t} onEnd={() => setOn(false)} /> : null;
}
