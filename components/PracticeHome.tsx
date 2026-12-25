"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/net";
import { LEVELS, STEP } from "@/lib/practice";
import { SETS } from "@/lib/progress";
import type { Lang } from "@/lib/text";
import type { Ui } from "@/lib/ui";
import { useAsked } from "@/lib/useAsked";
import { Icon } from "./Icon";
import { PageHead } from "./PageHead";
import { Practice, type PracticeWord } from "./Practice";

const levels = new Map<string, [word: string, uz: string, ru: string][]>();
/** The words of a level; undefined while they are on their way. */
export function useLevel(level: string | null) {
  const [lost, setLost] = useState<string | null>(null), [, again] = useState(0);
  useEffect(() => { let gone = false; if (level && !levels.has(level)) api(`/api/level/${level}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((words) => { levels.set(level, words); if (!gone) again((n) => n + 1); }, () => { if (!gone) setLost(level); }); return () => { gone = true; }; }, [level]);
  return level ? (levels.get(level) ?? (lost === level ? [] : undefined)) : undefined;
}

/** Practice of what the address asks for: a level or one step of it, one of the learner's lists, a group, or a mix of everything (`every`). */
export function PracticeHome({ t, back, locale, every }: { t: Ui; back: string; locale: Lang; every: PracticeWord[] }) {
  const asked = useAsked(), level = LEVELS.find((l) => l === asked?.get("level")) ?? null, step = level && /^[1-9]$/.test(asked?.get("step") ?? "") ? Number(asked!.get("step")) : null;
  const set = SETS.find((s) => s === asked?.get("set")), group = asked?.get("group")?.slice(0, 40), found = useLevel(level);
  const words = found?.slice(step ? (step - 1) * STEP : 0, step ? step * STEP : undefined).map(([word, uz, ru]) => ({ word, meaning: locale === "ru" ? ru || uz : uz || ru }));
  const title = set ? { new: t.setNew, today: t.setToday, missed: t.setMissed, learned: t.setLearned }[set] : (group ?? (level ? `${level}${step ? `, ${step}-${t.step}` : ""}` : t.practice));
  const to = set ? `/library?list=${set}` : group ? `/library?group=${encodeURIComponent(group)}` : step ? "/journey" : level ? `/frequent/${level}` : "/";
  return <><PageHead title={title} art="cards" back={to} backLabel={back} />{level && !words && <Icon name="arrows-clockwise" className="mx-auto mt-20 block size-9 animate-spin text-soft" />}{asked && (!level || words) && <Practice key={title} pool={set || group ? null : (words ?? every)} set={set} group={group} mix={!level && !set && !group} others={every.map((w) => w.meaning)} locale={locale} t={t} play={(["cards", "quiz", "match"] as const).find((k) => k === asked.get("play"))} />}</>;
}
