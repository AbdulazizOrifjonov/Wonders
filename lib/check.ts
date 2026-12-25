// The site's own check of an essay, for when the AI is busy or the internet is away.
import { sentences } from "./essay.ts";
import type { Lang } from "./text.ts";
import { correct } from "./tutor.ts";

export type Slip = { was: string; now: string; note: string };
export const check = (text: string, l: Lang): Slip[] => sentences(text).slice(0, 40).flatMap((was) => { const { right, notes } = correct(was); return notes.length ? [{ was, now: right, note: notes[0][{ uz: 0, ru: 1, en: 2 }[l]] }] : []; }).slice(0, 6);
