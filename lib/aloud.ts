// Turns text into natural speech on the server. Uzbek is read by Gemini when the owner has added a key of Google and wants it (GEMINI_VOICE=on); its free share is
// small, and when it is used up the usual voices go on. The usual voices are the neural ones of Microsoft Edge's "Read aloud" (msedge-tts):
// Uzbek has two native speakers there, and no key is needed. It is a free service without promises, so what was said once
// is kept on the disk, and when it does not answer the browser reads with the voices of the device.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { googleReady, say } from "./google.ts";
import type { Mood } from "./mood.ts";
import { person, shiftOf, type Who } from "./readers.ts";
import type { Lang } from "./text.ts";

export type Spoken = { audio: Uint8Array<ArrayBuffer>; /** when each word begins: [milliseconds, place in the text] */ marks: [number, number][]; /** set for sound of Google: it is a WAV file and is played as it is */ google?: true };
export type Wish = { who: Who; lang: Lang; text: string; /** the speed the listener hears */ rate: number; /** percent */ pitch: number; mood?: Mood };

const escape = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const percent = (n: number) => `${n < 0 ? "-" : "+"}${Math.abs(Math.round(n))}%`, REGION: Record<Lang, string> = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" };
/** A child's voice is played faster, so it is read slower to end at the same time. */
export function ssml({ who, lang, text, rate, pitch }: Wish, voice = person(who).takes[lang].voice): string {
  const take = person(who).takes[lang], speed = Math.max(0.5, Math.min(2, (rate * (take.rate ?? 1)) / shiftOf(who, lang))), high = Math.max(-45, Math.min(50, (take.pitch ?? 0) + pitch));
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${REGION[lang]}"><voice name="${voice}"><prosody pitch="${percent(high)}" rate="${percent((speed - 1) * 100)}" volume="+0%">${escape(text)}</prosody></voice></speak>`;
}
/** The service names each word and its time; the place of the word is found by going through the text once. */
export function placeWords(text: string, words: { ms: number; word: string }[]): [number, number][] {
  let from = 0; const low = text.toLowerCase();
  return words.flatMap(({ ms, word }): [number, number][] => { const at = low.indexOf(word.toLowerCase(), from); if (at < 0) return []; from = at + word.length; return [[Math.round(ms), at]]; });
}

const lines = new Map<string, MsEdgeTTS>();
async function edge(wish: Wish, voice: string | undefined, place: string, over: AbortSignal): Promise<Spoken> {
  const line = lines.get(place) ?? new MsEdgeTTS({ connectionTimeoutMs: 5000, synthesisTimeoutMs: 9000 }); lines.set(place, line); // a line of its own for each language and try: when one breaks off, the others go on
  const leave = () => { if (lines.get(place) === line) lines.delete(place); line.close(); };
  try {
    await line.setMetadata("uz-UZ-MadinaNeural", OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true, voiceLocale: "uz-UZ" }); // opens the line; the voice itself is named in every request
    if (over.aborted) throw new Error("not needed any more");
    const { audioStream, metadataStream } = line.rawToStream(ssml(wish, voice)), words: { ms: number; word: string }[] = [], parts: Buffer[] = [];
    metadataStream?.on("data", (d: Buffer) => { try { for (const m of JSON.parse(d.toString()).Metadata) if (m.Type === "WordBoundary") words.push({ ms: m.Data.Offset / 10_000, word: m.Data.text.Text }); } catch { /* only the mouth needs it */ } });
    for await (const part of audioStream) parts.push(part as Buffer);
    const audio = new Uint8Array(Buffer.concat(parts)); if (audio.length < 500) throw new Error("no sound came");
    return { audio, marks: placeWords(wish.text, words) };
  } catch (e) { if (!over.aborted) leave(); throw e; }
}
/** Runs the tries one after another without waiting for a slow one: each begins after its delay, or at once when the one before has failed. The first that succeeds wins. */
export function firstOf<T>(tries: { after: number; run: (over: AbortSignal) => Promise<T> }[]): Promise<{ value: T; which: number }> {
  return new Promise((done, fail) => {
    const over = new AbortController(); let next = 0, left = tries.length, timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      clearTimeout(timer); const which = next++, one = tries[which]; if (!one || over.signal.aborted) return;
      if (tries[next]) timer = setTimeout(go, tries[next].after);
      one.run(over.signal).then((value) => { if (over.signal.aborted) return; over.abort(); clearTimeout(timer); done({ value, which }); }, (e) => { if (over.signal.aborted) return; if (--left === 0) fail(e); else if (next === which + 1) go(); });
    };
    go();
  });
}
let poorUntil = 0; // a Russian voice that broke off is replaced for a while, so that one answer is not read by two people
/** How Gemini should sound. Short and always in the same words, so that the voice stays the same person. */
const STYLE: Partial<Record<Mood, string>> = { happy: "cheerful and delighted", proud: "warm and proud", wow: "amazed and excited", sorry: "gentle and reassuring", think: "calm and thoughtful", hello: "cheerful and welcoming", wink: "playful", love: "tender and touched" };
const styleOf = ({ mood = "calm", rate }: Wish) => `${STYLE[mood] ?? "warm and friendly"}${rate < 0.85 ? ", speaking slowly and clearly" : rate > 1.2 ? ", speaking rapidly" : ""}`;
/** Gemini's voice begins after 4 to 8 seconds and its free share is a few pieces a day; the usual one begins after a second and has no limit. So Gemini reads only when GEMINI_VOICE=on. */
const byGoogle = ({ who, lang }: Wish) => process.env.GEMINI_VOICE === "on" && !!person(who).takes[lang].google && googleReady("say");
async function speak(wish: Wish): Promise<Spoken> {
  if (byGoogle(wish)) try { return { audio: await say(wish.text, person(wish.who).takes[wish.lang].google!, styleOf(wish), AbortSignal.timeout(9000)), marks: [], google: true }; } catch (e) { console.error("voice of Google:", (e as Error).message); }
  const woman = person(wish.who).sex === "f", own = person(wish.who).takes.ru.voice, spare = (woman ? ["en-US-EmmaMultilingualNeural", "en-US-AvaMultilingualNeural"] : ["en-US-BrianMultilingualNeural", "en-US-AndrewMultilingualNeural"]).find((v) => v !== own)!, native = woman ? "ru-RU-SvetlanaNeural" : "ru-RU-DmitryNeural", ru = wish.lang === "ru";
  const voices = ru ? (Date.now() < poorUntil ? [spare, undefined, native] : [undefined, spare, native]) : [undefined, undefined, wish.lang === "en" ? (woman ? "en-US-EmmaNeural" : "en-US-GuyNeural") : undefined]; // some English voices break off at certain words every time
  const { value, which } = await firstOf(voices.map((voice, i) => ({ after: ru ? (i === 1 && voices[0] === undefined ? 900 : 2500) : wish.lang === "en" ? 2500 : 3500, run: (over: AbortSignal) => edge(wish, voice, `${wish.lang}${i}${voice ?? ""}`, over) })));
  if (ru && voices[0] === undefined && which > 0) poorUntil = Date.now() + 600_000; return value;
}

const FOLDER = process.env.VERCEL ? "/tmp/voice" : join(process.cwd(), "data", "voice"), MOST = 4000, ROOM = process.env.VERCEL ? 200e6 : 400e6; // on Vercel only /tmp can be written to
const file = (key: string) => join(FOLDER, createHash("sha1").update(key).digest("hex"));
const load = (key: string): Spoken | undefined => { try { const all = readFileSync(file(key)), end = all.indexOf(10), marks = JSON.parse(all.toString("utf8", 0, end)); return { audio: new Uint8Array(all.subarray(end + 1)), ...(marks === "google" ? { marks: [], google: true } : { marks }) }; } catch { return undefined; } };
let written = 0;
function save(key: string, { marks, audio, google }: Spoken) {
  try {
    mkdirSync(FOLDER, { recursive: true }); writeFileSync(file(key), Buffer.concat([Buffer.from(`${JSON.stringify(google ? "google" : marks)}\n`), audio]));
    if (written++ % 200 === 0) { let room = ROOM; readdirSync(FOLDER).map((f) => join(FOLDER, f)).map((f) => { const { mtimeMs, size } = statSync(f); return { f, mtimeMs, size }; }).sort((a, b) => b.mtimeMs - a.mtimeMs).forEach(({ f, size }, i) => { if ((room -= size) < 0 || i >= MOST) unlinkSync(f); }); } // the oldest go first
  } catch { /* a full or read-only disk: it is said anew next time */ }
}

const making = new Map<string, Promise<Spoken>>(), queue: (() => void)[] = []; let busy = 0;
export function aloud(wish: Wish): Promise<Spoken> {
  const { voice, google, pitch, rate, shift } = person(wish.who).takes[wish.lang], usual = JSON.stringify([wish.who, wish.lang, wish.rate, wish.pitch, wish.text, { voice, pitch, rate, shift }]), fine = JSON.stringify([google, styleOf(wish), wish.text]), key = byGoogle(wish) ? fine : usual, old = load(key); if (old) return Promise.resolve(old);
  const same = making.get(key); if (same) return same;
  const made = (async () => { if (busy >= 3) await new Promise<void>((go) => queue.push(go)); busy++; try { const got = await speak(wish); save(got.google ? fine : usual, got); return got; } finally { busy--; queue.shift()?.(); making.delete(key); } })();
  making.set(key, made); return made;
}
