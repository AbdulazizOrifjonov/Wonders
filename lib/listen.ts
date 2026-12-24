// Speech to text. The microphone's sound goes to /api/heard phrase by phrase and the site's own ear writes it down in three
// languages at once; the text grows while the person speaks. Without that ear the browser's own recognition is used
// (TypeScript does not know it yet), which hears one language only, and /api/heard corrects its spelling.
import { Phrase, RATE, resampler } from "./pcm";
import type { Lang } from "./text";
import { digits, sentence } from "./write";

type Heard = { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
type Ear = { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void; onstart: (() => void) | null; onresult: ((e: Heard) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
export type ListenTrouble = "none" | "blocked" | "quiet" | "network" | "language" | "insecure";
export type Listening = { /** keeps what was heard */ stop(): void; /** forgets it, `end` is not called */ drop(): void };
const VOICE: Record<Lang, string> = { en: "en-US", uz: "uz-UZ", ru: "ru-RU" };
const TROUBLE: Record<string, ListenTrouble> = { "not-allowed": "blocked", "audio-capture": "blocked", "service-not-allowed": "network", network: "network", "no-speech": "quiet", "language-not-supported": "language" };

const maker = () => { const w = window as unknown as { SpeechRecognition?: new () => Ear; webkitSpeechRecognition?: new () => Ear }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
let ear = false, asked = 0;
/** Asks the site once in a while whether it can hear by itself; called when a page with a microphone opens. */
export function prepareEar() { if (Date.now() - asked < 60_000) return; asked = Date.now(); fetch("/api/heard").then((r) => r.json()).then((r) => { ear = !!r.ear && "AudioWorkletNode" in window; }).catch(() => {}); }
/** Why this browser cannot listen here, or null when it can. */
export const deaf = (): ListenTrouble | null => (!isSecureContext ? "insecure" : ear || maker() ? null : "none");

export type Hearing = { /** the microphone is open */ open?: () => void; /** comes again and again while the person speaks */ text: (heard: string) => void; /** comes once, with everything heard or with the reason why not; `over` when nothing more is to be waited for */ end: (heard: string, trouble: ListenTrouble | null, over?: boolean) => void; /** the sound is being written down */ busy?: () => void };
/** How the text should look: as it was heard, with words and numbers put right, or as whole sentences with their marks too. */
export type Look = "raw" | "words" | "sentence";
export type How = { look?: Look; /** listen until told to stop, not to the end of a phrase */ long?: boolean };

const post = (body: BodyInit, type: string, lang: Lang, look: Look, wait: number) => fetch(`/api/heard?lang=${lang}&whole=${look === "sentence" ? 1 : 0}`, { method: "POST", headers: { "Content-Type": type }, body, signal: AbortSignal.timeout(wait) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((r) => String(r.text ?? ""));
export function listen(lang: Lang, on: Hearing, how: How = {}): Listening {
  const cannot = deaf(); if (cannot) { const wait = setTimeout(on.end, 0, "", cannot); return { stop() {}, drop: () => clearTimeout(wait) }; }
  return ear ? record(lang, on, how) : browser(lang, on, how);
}

function browser(lang: Lang, { open, text, end }: Hearing, { look = "sentence" }: How): Listening {
  const e = new (maker()!)(); let heard = "", trouble: ListenTrouble | null = null, dropped = false; // never call end() before this function has returned: the caller still has to keep what it returns
  e.lang = VOICE[lang]; e.interimResults = true; e.continuous = false; e.maxAlternatives = 1; e.onstart = () => { if (!dropped) open?.(); };
  e.onresult = ({ results }) => { heard = Array.from(results, (r) => r[0].transcript).join(" ").replace(/\s+/g, " ").trim(); if (heard && !dropped) text(look === "raw" ? heard : digits(heard, lang)); };
  e.onerror = ({ error }) => { if (error !== "aborted") trouble = TROUBLE[error] ?? "network"; };
  e.onend = async () => {
    if (dropped) return; const plain = heard.replace(/[.?!。]+$/, ""); if (!plain) return end("", trouble ?? "quiet"); if (look === "raw") return end(plain, null);
    const good = await post(JSON.stringify({ text: plain }), "application/json", lang, look, 1500).catch(() => (look === "sentence" ? sentence(digits(plain, lang), lang) : digits(plain, lang))); if (!dropped) end(good || plain, null);
  };
  try { e.start(); } catch { setTimeout(() => { if (!dropped) end("", "network"); }); }
  return { stop: () => e.stop(), drop: () => { dropped = true; e.abort(); } };
}

/** Opens the sound card while the person is still asked for the microphone: both take their time. */
async function microphone(sound: Promise<MediaStream>, on: (x: Float32Array) => void): Promise<AudioContext | null> {
  for (const sampleRate of [RATE, undefined]) { // not every browser can listen to a microphone at 16 kHz
    const ctx = new AudioContext({ sampleRate });
    try {
      await ctx.audioWorklet.addModule("/pcm.js"); const voice = await sound, node = new AudioWorkletNode(ctx, "wonders-pcm"), change = resampler(ctx.sampleRate);
      node.port.onmessage = (e: MessageEvent<Float32Array>) => on(change(e.data)); ctx.createMediaStreamSource(voice).connect(node).connect(ctx.destination); await ctx.resume(); return ctx; // the node itself is silent
    } catch { void ctx.close().catch(() => {}); } // a microphone that was refused ends here, too
  }
  return null;
}
const SURE = 380, DRAFT = 900, BREATH = 240, LONG = 7000, LONGEST = 15_000; // ms: a pause after which a phrase is written down carefully; new speech worth a draft; a pause where a phrase longer than LONG is divided; the longest phrase
/** Sends the voice to the site while the person speaks. Ends when they fall silent or, for a long text, when they stop it or say nothing for ten seconds. */
function record(lang: Lang, { open, text, end, busy }: Hearing, { look = "sentence", long = false }: How): Listening {
  const who = Math.random().toString(36).slice(2), phrase = new Phrase(), done: Promise<string | null>[] = [], written: (string | null)[] = [], away = new AbortController();
  let dropped = false, over = false, ctx: AudioContext | null = null, sound: MediaStream | null = null, last = 0, number = 0, drafting = false, drafted = 0, now = "", sure: { at: number; text: Promise<string | null> } | null = null;
  const show = () => { const all = [...written, now].filter(Boolean).join(" "); if (all && !dropped) text(all); };
  let middle = false; // this phrase goes on with a sentence that was divided
  const ask = (x: Int16Array, draft: boolean, on = false) => fetch(`/api/heard?lang=${lang}&whole=${look === "sentence" ? 1 : 0}&who=${who}${draft ? "&draft=1" : ""}${middle ? "&middle=1" : ""}${on || draft ? "&on=1" : ""}`, { method: "POST", headers: { "Content-Type": "audio/pcm" }, body: x.buffer as ArrayBuffer, signal: AbortSignal.any([away.signal, AbortSignal.timeout(90_000)]) })
    .then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return r.status === 200 ? String((await r.json()).text ?? "") : null; });
  const careful = () => { if (sure?.at !== phrase.voiced) { const mine = number, heard = ask(phrase.sound(), false).catch(() => null); sure = { at: phrase.voiced, text: heard }; void heard.then((x) => { if (x && mine === number) { now = x; show(); } }); } return sure!.text; };
  /** Puts the phrase with the finished ones; it is shown as soon as it is written. */
  const keep = (heard: Promise<string | null>) => { const i = done.push(heard) - 1; written[i] = now; now = ""; number++; drafted = 0; sure = null; void heard.then((x) => { written[i] = x ?? written[i]; show(); }); };
  const close = async () => {
    if (over) return; over = true; if (phrase.spoke) keep(careful()); sound?.getTracks().forEach((t) => t.stop()); void ctx?.close().catch(() => {}); if (dropped) return;
    if (!done.length) return end("", "quiet", true); busy?.(); const all = await Promise.all(done); if (dropped) return; const whole = written.filter(Boolean).join(" ");
    if (all.every((x) => x === null)) { ear = false; asked = Date.now(); if (!whole) return end("", maker() ? "network" : "none", true); } end(look === "sentence" ? whole : whole.replace(/[.?!…]+$/, ""), whole ? null : "quiet", true); // from now on the browser listens
  };
  const hear = (x: Float32Array) => {
    if (over || dropped) return; const before = phrase.voiced; phrase.push(x); const t = performance.now(); if (phrase.voiced !== before) last = t;
    if (!phrase.spoke) { if (t - last > (long ? 10_000 : 8000)) void close(); return; }
    if (phrase.length > LONGEST || (phrase.length > LONG && phrase.quiet >= BREATH && phrase.quiet < SURE)) { keep(ask(phrase.next(phrase.length > LONGEST), false, true).catch(() => null)); middle = true; return; }
    if (phrase.quiet >= SURE) { const heard = careful(); if (phrase.quiet >= (long ? 1300 : 1100)) { if (!long) return void close(); keep(heard); phrase.next(); middle = false; } }
    else if (!drafting && phrase.voiced - drafted > DRAFT) { const mine = number; drafting = true; drafted = phrase.voiced; ask(phrase.sound(), true).then((d) => { if (d && mine === number) { now = d; show(); } }, () => {}).finally(() => { drafting = false; }); }
  };
  void fetch("/api/heard").catch(() => {}); // the model is fetched while the person takes a breath
  void (async () => {
    const asking = navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }), card = microphone(asking, hear);
    try { sound = await asking; } catch { over = true; if (!dropped) end("", "blocked", true); return; }
    if (!dropped && !over) last = performance.now(); ctx = await card; if (!ctx && !dropped && !over) { over = true; ear = false; asked = Date.now(); end("", maker() ? "network" : "none", true); }
    if (dropped || over) { sound.getTracks().forEach((t) => t.stop()); void (ctx as AudioContext | null)?.close().catch(() => {}); } else { last = performance.now(); open?.(); }
  })();
  return { stop: () => void close(), drop: () => { dropped = true; away.abort(); void close(); } };
}
