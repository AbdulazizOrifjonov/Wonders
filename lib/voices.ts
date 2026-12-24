// Which of the device's voices can read a language, best first: they stand in when the natural voices of the site cannot be
// reached. Kept apart from the browser so that tests can use it.
import type { Lang } from "./text.ts";

export type Voice = { /** "own" speaks the language itself; a Turkish or Russian voice can read Uzbek spelled for it */ how: "own" | "tr" | "ru"; sex?: "f" | "m"; raw: SpeechSynthesisVoice };
const WOMEN = /female|madina|zira|hazel|susan|sonia|libby|aria|jenny|michelle|ana\b|emma|ava|irina|svetlana|dariya|samantha|karen|moira|tessa|milena|katya|victoria|catherine|linda|heera|yelda|emel|natasha|clara|maisie|fiona|serena|martha|nicky/i, MEN = /\bmale|sardor|david|mark|george|ryan|thomas|guy|eric|roger|christopher|steffan|andrew|brian|pavel|dmitry|daniel|yuri|alex\b|james|richard|ravi|sean|william|liam|ahmet|tolga|arthur|aaron|oliver|fred/i;
const code = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
const worth = (v: SpeechSynthesisVoice, lang: Lang) => (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 20 : 0) + (v.localService ? 0 : 5) + (lang === "en" ? (code(v) === "en-us" ? 8 : code(v) === "en-gb" ? 6 : 0) : 0) - (/compact|espeak|eloquence|whisper|novelty|bad news|bells|zarvox|trinoids|albert|jester|organ|bubbles|cellos|boing|superstar|wobble/i.test(v.name) ? 60 : 0);
const of = (all: SpeechSynthesisVoice[], tongue: string, lang: Lang, how: Voice["how"]): Voice[] => all.filter((v) => code(v).split("-")[0] === tongue).sort((a, b) => worth(b, lang) - worth(a, lang)).map((raw) => ({ how, sex: WOMEN.test(raw.name) ? "f" : MEN.test(raw.name) ? "m" : undefined, raw }));
export function voicesFor(all: SpeechSynthesisVoice[], lang: Lang): Voice[] {
  const own = of(all, lang, lang, "own"); if (own.length || lang !== "uz") return own;
  return [...of(all, "tr", lang, "tr"), ...of(all, "ru", lang, "ru")];
}
/** The best voice, of a man or a woman as asked when the device has one. */
export const pickVoice = (all: SpeechSynthesisVoice[], lang: Lang, sex?: "f" | "m"): Voice | undefined => { const list = voicesFor(all, lang); return list.find((v) => v.sex === sex && v.how === list[0].how) ?? list[0]; };
