import type { ModelName } from "./models";
import type { Stage } from "./plan";
import type { Ui } from "./ui";

/** How a level is drawn and named wherever it is shown. */
export const stageArt = (s: Stage): ModelName => (s === "zero" ? "book" : s === "master" ? "crown" : s);
export const stageName = (s: Stage, t: Ui) => (s === "zero" || s === "master" ? t[`lvl_${s}`] : `${s} · ${t[`lvl_${s}`]}`);
/** For a narrow place: 0, A1, B2. */
export const stageShort = (s: Stage, t: Ui) => (s === "zero" ? "0" : s === "master" ? t.lvl_master : s);
