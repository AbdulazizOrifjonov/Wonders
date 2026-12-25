// Which language a text is in, and into which one it should go when the person has not chosen.
import { norm, type Lang } from "./text.ts";
import { tongue } from "./tongue.ts";

/** The most that is sent at a time. A text may have any length: a longer one goes piece by piece. */
export const MAX_TEXT = 3000;
/** Cuts a long text where a paragraph, a line, a sentence or at least a word ends. Put together, the pieces are the text again. */
export function slices(text: string, most = MAX_TEXT): string[] {
  const out: string[] = []; let rest = text;
  while (rest.length > most) {
    const part = rest.slice(0, most), after = (end: RegExp) => { const at = [...part.matchAll(end)].at(-1), to = at ? at.index + at[0].length : 0; return to > most / 3 ? to : 0; };
    const cut = after(/\n\s*\n/g) || after(/\n/g) || after(/[.!?…]["'»”)]*\s+/g) || after(/\s+/g) || (/[\ud800-\udbff]$/.test(part) ? most - 1 : most);
    out.push(rest.slice(0, cut)); rest = rest.slice(cut);
  }
  return [...out, rest];
}
/** In the middle of a long text a busy service is waited out; a refusal for the day or for good is not. */
export async function patient<T>(ask: () => Promise<T>, stop: AbortSignal, waits = [4_000, 20_000, 40_000]): Promise<T> {
  for (let i = 0; ; i++) try { return await ask(); } catch (e) { if (stop.aborted || i >= waits.length || /^4\d\d$/.test((e as Error).message)) throw e; await new Promise((r) => setTimeout(r, waits[i])); }
}
/** A longer text that stands there twice in a row was put in twice by mistake: a keyboard and a paste do that. */
export const once = (text: string) => { const m = /^(\S+(?:\s+\S+){3,}?)\s*\1$/u.exec(text); return m ? m[1] : text; };
/** Stands after the last word of a translation. A broken line looks like a finished one to the browser, this sign does not come over it. */
export const END = "\u0004";
/** Reads a translation as it comes. One that breaks off, or a line that does not open, is asked for once more; a refusal (its message is a number) is not. */
export async function received(ask: () => Promise<Response>, show: (text: string) => void): Promise<string> {
  const read = async () => {
    const reader = (await ask()).body!.pipeThrough(new TextDecoderStream()).getReader(); let all = "";
    for (let part = await reader.read(); !part.done; part = await reader.read()) { all += part.value; show(all.replace(END, "").trimStart()); }
    if (!all.endsWith(END)) throw new Error("cut"); return all.slice(0, -1).trim();
  };
  return read().catch((e: Error) => { if (/^\d+$/.test(e.message) || e.name === "AbortError") throw e; return read(); });
}
/** The language of most of the text: names and single foreign words do not change it. */
export function spoken(text: string): Lang {
  const words = norm(text).match(/[\p{L}\p{M}']+/gu) ?? [], cyrillic = words.filter((w) => /[\u0400-\u04ff]/.test(w));
  if (cyrillic.length * 2 > words.length) return cyrillic.some((w) => /[ўқғҳ]/.test(w)) ? "uz" : "ru";
  return words.filter((w) => !/[\u0400-\u04ff]/.test(w)).reduce((sum, w) => sum + tongue(w), 0) > 0 ? "en" : "uz";
}
/** A foreign text goes into the visitor's language, their own goes into English; `wish` is what they picked, unless the text is already in it. */
export function target(text: string, locale: Lang, wish: Lang | null = null): Lang {
  const from = spoken(text); if (wish && wish !== from) return wish;
  return from !== locale ? locale : locale === "en" ? "uz" : "en";
}
