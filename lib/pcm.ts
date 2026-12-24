// Sound from the microphone: made into 16 000 numbers a second, and watched for where a phrase begins and ends.
export const RATE = 16_000;
/** Changes the speed of numbering without letting high tones turn into noise. Give it the sound piece by piece. */
export function resampler(from: number): (x: Float32Array) => Float32Array {
  if (from === RATE) return (x) => x;
  const step = from / RATE, cut = Math.min(1, RATE / from) * 0.94, half = Math.ceil(12 / cut), wide = 2 * half + 1, FINE = 128; let past = new Float32Array(half), at = half; // `at` is the place of the next number to give, counted in `past`
  const kernels = Array.from({ length: FINE }, (_, f) => { const k = Float32Array.from({ length: wide }, (_, i) => { const d = i - half - f / FINE, p = Math.PI * d * cut; return (d ? Math.sin(p) / p : 1) * (0.5 + 0.5 * Math.cos((Math.PI * d) / (half + 1))); }), sum = k.reduce((x, y) => x + y); return k.map((v) => v / sum); });
  return (x) => {
    const all = new Float32Array(past.length + x.length); all.set(past); all.set(x, past.length); const out: number[] = [];
    for (; at + half + 1 < all.length; at += step) { const near = Math.round(at * FINE), whole = Math.floor(near / FINE), k = kernels[near % FINE]; let s = 0; for (let i = 0, j = whole - half; i < wide; i++, j++) s += (all[j] ?? 0) * k[i]; out.push(s); }
    const drop = Math.max(0, Math.min(all.length, Math.floor(at) - half - 1)); past = all.slice(drop); at -= drop; return Float32Array.from(out);
  };
}
const FRAME = 320, MS = 20, BEFORE = 15, AFTER = 15; // 20 ms each: 0.3 s are kept on both sides of the voice
/** Follows the voice. The noise of the room is learned as it goes and a voice stands out from it. */
export class Phrase {
  private parts: Float32Array[] = []; private rest = new Float32Array(0); private noise = 0.004; private loud = 0; private first = -1; private last = -1; private levels: number[] = [];
  /** ms of voice heard so far, in this phrase */ voiced = 0;
  push(x: Float32Array) {
    const all = new Float32Array(this.rest.length + x.length); all.set(this.rest); all.set(x, this.rest.length); let i = 0;
    for (; i + FRAME <= all.length; i += FRAME) {
      const f = all.slice(i, i + FRAME), level = Math.sqrt(f.reduce((a, v) => a + v * v, 0) / FRAME), voice = level > Math.max(0.006, this.noise * 2.6);
      this.noise = level < this.noise ? this.noise * 0.9 + level * 0.1 : this.noise * (voice ? 0.9995 : 0.98) + level * (voice ? 0.0005 : 0.02); this.parts.push(f); this.levels.push(level); this.loud = voice ? this.loud + 1 : 0;
      if (this.loud > 2) { if (this.first < 0) this.first = this.parts.length - this.loud; this.last = this.parts.length - 1; this.voiced += MS; }
      if (this.first < 0 && this.parts.length > 60) { this.parts.shift(); this.levels.shift(); }
    }
    this.rest = all.slice(i);
  }
  get spoke() { return this.first >= 0; }
  /** ms since the voice was last heard */ get quiet() { return this.spoke ? (this.parts.length - 1 - this.last) * MS : 0; }
  /** ms from the first sound of the voice to the last */ get length() { return this.spoke ? (this.last - this.first + 1) * MS : 0; }
  /** how loud it is now, 0 to 1 */ get level() { return Math.min(1, (this.levels.at(-1) ?? 0) * 7); }
  private cut(from: number, to: number) { const a = Math.max(0, from), n = Math.max(0, Math.min(this.parts.length, to) - a), out = new Int16Array(n * FRAME); for (let i = 0; i < n; i++) this.parts[a + i].forEach((v, j) => { out[i * FRAME + j] = Math.max(-1, Math.min(1, v)) * 32767; }); return out; }
  /** The phrase as it is now. */
  sound() { return this.spoke ? this.cut(this.first - BEFORE, this.last + 1 + AFTER) : new Int16Array(0); }
  /** Takes the phrase away and begins the next one. With `middle` the voice still goes on: the phrase is cut at the quietest place of its last seconds and what follows is kept. */
  next(middle = false) {
    let at = this.parts.length; if (middle) { let least = Infinity; for (let i = Math.max(this.first + 50, this.parts.length - 250); i < this.parts.length - 5; i++) { const l = this.levels.slice(i - 2, i + 3).reduce((a, b) => a + b, 0); if (l < least) { least = l; at = i; } } }
    const sound = middle ? this.cut(this.first - BEFORE, at) : this.sound(), left = this.parts.slice(at), levels = this.levels.slice(at);
    this.parts = left; this.levels = levels; this.first = middle ? 0 : -1; this.last = middle ? left.length - 1 : -1; this.voiced = this.length; this.loud = middle ? 3 : 0; return sound;
  }
}
