// Everything the site says aloud goes through here: one queue, the chosen person, and the mouth of the teacher. The sound is
// made by /api/voice; when that cannot be reached, the voices of the device read instead.
import { voiceChoice } from "./choice";
import { breaths, type Breath } from "./breath";
import { guess, placeAt, shapeOf, STEP, type Shape } from "./clip";
import { gone } from "./net";
import { phone } from "./phone";
import { person, shiftOf, type Who } from "./readers";
import { COLOUR, forRussian, forTurkish, lips, short, opening, type Say } from "./speech";
import type { Lang } from "./text";
import { pickVoice, type Voice } from "./voices";

const RATE = "wonders.rate";
/** The speed chosen in settings; storage can be blocked, so a normal speed is the fallback. */
export function voiceRate(): number {
  try { const rate = Number(localStorage.getItem(RATE)); return rate >= 0.5 && rate <= 1.5 ? rate : 1; } catch { return 1; }
}
export function saveVoiceRate(rate: number) { try { localStorage.setItem(RATE, String(rate)); } catch { /* private mode: applies to this page only */ } }

export type Telling = { /** a new piece begins */ piece?: (say: Say, i: number) => void; /** called every frame: the shape of the mouth and the share of the piece already said */ mouth?: (open: number, round: number, share: number, /** lips stretched, and the lower one at the teeth */ wide: number, bite: number) => void; rate?: number; /** someone else than the chosen person */ who?: Who };
type Clip = { buffer: AudioBuffer; marks: [number, number][]; shape: Shape; /** how much faster it is played */ shift: number };
let turn = 0, cut: (() => void) | undefined, sound: AudioContext | undefined, kept: SpeechSynthesisUtterance[] = []; // browsers drop an utterance nobody holds on to, and its "end" never comes
const waiting = new Set<AbortController>(), clips = new Map<string, Promise<Clip | null>>(), down: Partial<Record<Lang, number>> = {};
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
/** Silence at once. */
export function hush() { turn++; cut?.(); cut = undefined; for (const w of waiting) w.abort(); waiting.clear(); kept = []; if (canSpeak()) speechSynthesis.cancel(); else if (typeof window !== "undefined") phone()?.hush?.(); }
/** The sound card, once a press has allowed the page to use it. */
async function card(): Promise<AudioContext | null> {
  try { sound ??= new AudioContext(); if (sound.state !== "running") await Promise.race([sound.resume(), new Promise((r) => setTimeout(r, 500))]); return sound.state === "running" ? sound : null; } catch { return null; }
}
/** Phones allow sound only after a press; this uses the press before there is anything to say. */
export function wake() { void card(); if (!canSpeak()) return; const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }

function clipOf(b: Pick<Breath, "text" | "lang" | "mood">, who: Who, rate: number, ctx: AudioContext): Promise<Clip | null> {
  if ((down[b.lang] ?? 0) > Date.now()) return Promise.resolve(null);
  const [high, fast] = COLOUR[b.mood ?? "calm"], url = `/api/voice?${new URLSearchParams({ v: "2", who, lang: b.lang, rate: (rate * (1 + (fast - 1) * 0.8)).toFixed(2), pitch: String(Math.round((high - 1) * 55)), text: b.text, ...(b.mood && b.mood !== "calm" ? { mood: b.mood } : {}) })}`, old = clips.get(url); if (old) return old;
  const stop = new AbortController(), timer = setTimeout(() => { down[b.lang] = Date.now() + 15_000; stop.abort(); }, 12_000); waiting.add(stop);
  const made = (async () => {
    try {
      const got = await fetch(url, { signal: stop.signal, ...(gone() && { mode: "same-origin" as const, cache: "only-if-cached" as const }) /* without internet only what was said before */ }); if (!got.ok) { if (got.status >= 500) down[b.lang] = Date.now() + 30_000; throw new Error(String(got.status)); }
      const buffer = await ctx.decodeAudioData(await got.arrayBuffer()); const shape = shapeOf(buffer.getChannelData(0), buffer.sampleRate), marks: Clip["marks"] = JSON.parse(got.headers.get("x-marks") ?? "[]"); return { buffer, shape, marks: marks.length ? marks : guess(b.text, shape), shift: Number(got.headers.get("x-shift")) || shiftOf(who, b.lang) };
    } catch { clips.delete(url); return null; } finally { clearTimeout(timer); waiting.delete(stop); }
  })();
  clips.set(url, made); if (clips.size > 60) clips.delete(clips.keys().next().value!); return made;
}
/** Fetches a word before the button is pressed, so that it sounds at once. */
export function prepare(text: string, lang: Lang, rate = 1) { if (text.length > 400) return; /* read in pieces, app/api/voice takes no more */ try { sound ??= new AudioContext(); void clipOf({ text, lang, mood: undefined }, voiceChoice(), rate * voiceRate(), sound); } catch { /* no sound card */ } }

/** Says the pieces one after another. Resolves with true at the end, with false when it was cut off or cannot speak. */
export async function tell(items: Say[], telling: Telling = {}): Promise<boolean> {
  const { piece, mouth, rate = 1, who = voiceChoice() } = telling; if (telling.who) for (const l of ["uz", "ru", "en"] as const) delete down[l]; // someone asked to hear this very person: always try the real voice
  hush(); const mine = turn, list = breaths(short(items)); if (!list.length) return false;
  const ctx = await card(), pace = rate * voiceRate(), stale = () => mine !== turn, get = (n: number) => (ctx && list[n] ? clipOf(list[n], who, pace, ctx) : null); if (stale()) return false;
  let spoke = false, mute = false, all: SpeechSynthesisVoice[] | undefined;
  for (const [n, b] of list.entries()) {
    const first = get(n); void get(n + 1); const clip = await first; if (stale()) { mouth?.(0, 0, 1, 0, 0); return false; } void get(n + 2);
    if (clip && ctx) { spoke = (await play(b, clip, ctx, { piece, mouth })) || spoke; if (!stale()) await new Promise((r) => setTimeout(r, /[.!?]$/.test(b.text) ? 230 : 30)); }
    else {
      if (!all) { all = await allVoices(); mute = !all.length; }
      const voice = pickVoice(all, b.lang, person(who).sex);
      for (const { say, i } of b.parts) { if (stale()) break; piece?.(say, i); const good = await utter(say, voice, { pitch: { lola: 1.45, ali: 1.3, nilufar: 1.12, botir: 0.75 }[who as string] ?? 1, rate: pace, mouth, mute, stale }); if (!good) mute = true; spoke ||= good; } // without any voice the words still go by on the screen at the pace of speech
    }
    if (stale()) { mouth?.(0, 0, 1, 0, 0); return false; }
  }
  kept = []; return spoke;
}

const AHEAD = 0.065;
function play(b: Breath, { buffer, marks, shape, shift }: Clip, ctx: AudioContext, { piece, mouth }: Telling): Promise<boolean> {
  return new Promise((done) => {
    const source = ctx.createBufferSource(), long = shape.to - shape.from, began = ctx.currentTime + 0.01, move = lips(b.text, 14); let frame = 0, over = false, now = -1;
    const end = (good: boolean) => { if (over) return; over = true; clearTimeout(guard); cancelAnimationFrame(frame); source.onended = null; if (!good) try { source.stop(); } catch { /* it had not begun */ } cut = undefined; mouth?.(0, 0, 1, 0, 0); done(good); };
    const guard = setTimeout(() => end(true), (long / shift) * 1000 + 2500); // the end is not reported when a call takes the sound away
    const draw = () => {
      if (over) return; const at = shape.from + Math.max(0, ctx.currentTime - began) * shift, index = placeAt(marks, at * 1000, shape.to * 1000, b.text.length), k = b.parts.findLastIndex((p) => p.from <= index + 0.5), part = b.parts[Math.max(0, k)];
      if (k !== now) { now = k; piece?.(part.say, part.i); }
      if (mouth) { // the lips form a sound a moment before it is heard
        move.sync(Math.floor(index), 0); const m = move.at((index % 1) / 14 + AHEAD), loud = shape.loud[Math.floor((at + AHEAD / 2) / STEP)] ?? 0, on = Math.min(1, loud * 4); mouth(opening(m, loud), m.round * on, Math.min(1, (index - part.from) / (part.say.said ?? part.say.text).length), m.wide * on, m.bite * on);
      }
      frame = requestAnimationFrame(draw);
    };
    source.buffer = buffer; source.playbackRate.value = shift; source.connect(ctx.destination); source.onended = () => end(true); cut = () => end(false); source.start(began, shape.from, long); draw();
  });
}

/** The voices of the Android app; the phone needs a moment to make them ready. */
async function phoneVoices(wait: number): Promise<SpeechSynthesisVoice[]> {
  const own = phone(); if (!own?.voices) return [];
  for (const end = Date.now() + wait * 2; ; await new Promise((r) => setTimeout(r, 150))) { const all = own.voices(); if (all) return JSON.parse(all); if (Date.now() > end) return []; }
}
let spoken = 0;
/** The list of the device's voices often arrives a moment after the page. */
function allVoices(wait = 1500): Promise<SpeechSynthesisVoice[]> {
  if (!canSpeak()) return phoneVoices(wait);
  const now = speechSynthesis.getVoices(); if (now.length) return Promise.resolve(now);
  return new Promise((done) => { const end = () => { clearTimeout(timer); speechSynthesis.removeEventListener("voiceschanged", end); done(speechSynthesis.getVoices()); }, timer = setTimeout(end, wait); speechSynthesis.addEventListener("voiceschanged", end); });
}
const spell = (say: Say, voice?: Voice) => (voice?.how === "ru" ? forRussian(say.text) : voice?.how === "tr" ? forTurkish(say.text) : say.text);
function utter(say: Say, voice: Voice | undefined, { pitch, rate, mouth, mute, stale }: { pitch: number; rate: number; mouth?: Telling["mouth"]; mute: boolean; stale: () => boolean }): Promise<boolean> {
  return new Promise((done) => {
    const text = spell(say.said ? { ...say, text: say.said } : say, voice), own = canSpeak() ? undefined : phone(); if (!canSpeak() && !own?.say) mute = true;
    const [high, fast] = COLOUR[say.mood ?? "calm"], speed = Math.max(0.4, Math.min(2, rate * fast)), move = lips(text, 14.5 * speed); let began = 0, frame = 0, over = false;
    const end = (good: boolean) => { if (over) return; over = true; clearTimeout(guard); cancelAnimationFrame(frame); cut = undefined; mouth?.(0, 0, 1, 0, 0); done(good); };
    // A device without voices reports nothing at all, and some never report the end: the talk must not wait for ever.
    let guard = setTimeout(() => end(false), mute ? move.seconds * 1000 + 300 : 4000); cut = () => end(false);
    const draw = () => { if (over || stale()) return; const m = move.at((performance.now() - began) / 1000); mouth?.(opening(m, 1), m.round, text ? m.index / text.length : 1, m.wide, m.bite); frame = requestAnimationFrame(draw); };
    if (mute) { began = performance.now(); return draw(); }
    const lang = voice?.raw.lang ?? { en: "en-US", uz: "uz-UZ", ru: "ru-RU" }[say.lang], started = () => { began = performance.now(); clearTimeout(guard); guard = setTimeout(() => { if (!over) hold(); end(true); }, move.seconds * 2600 + 5000); if (mouth) draw(); }, hold = () => (own ? own.hush?.() : speechSynthesis.cancel());
    if (own) {
      const id = String(++spoken); window.wondersSpoke = (who, what, at) => { if (who !== id) return; if (what === "start") started(); else if (what === "at") { if (began) move.sync(at, (performance.now() - began) / 1000); } else end(what === "end"); };
      return own.say!(id, text, voice?.raw.name ?? "", lang, speed, Math.max(0.5, Math.min(2, pitch * high)));
    }
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; if (voice) u.voice = voice.raw;
    u.pitch = Math.max(0, Math.min(2, pitch * high)); u.rate = speed; kept.push(u);
    u.onstart = started;
    u.onboundary = (e) => { if (began) move.sync(e.charIndex, (performance.now() - began) / 1000); };
    u.onend = () => end(true); u.onerror = () => end(false);
    speechSynthesis.speak(u); if (speechSynthesis.paused) speechSynthesis.resume();
  });
}

/** Two soft notes: rising when it is your turn to speak, falling when the teacher has heard you. */
export function chime(up: boolean) {
  try {
    sound ??= new AudioContext(); void sound.resume(); const now = sound.currentTime;
    for (const [i, hertz] of (up ? [660, 990] : [880, 587]).entries()) { const o = sound.createOscillator(), g = sound.createGain(), from = now + i * 0.09; o.type = "sine"; o.frequency.value = hertz; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(0.07, from + 0.015); g.gain.exponentialRampToValueAtTime(0.0008, from + 0.22); o.connect(g).connect(sound.destination); o.start(from); o.stop(from + 0.24); }
  } catch { /* no sound card */ }
}
export type { Say };
