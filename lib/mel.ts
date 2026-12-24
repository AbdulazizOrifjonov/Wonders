// What the hearing model gets instead of the sound itself: 64 bands of loudness, a hundred times a second (sound of 16 kHz).
const N = 320, HOP = 160, BINS = N / 2 + 1, H = N / 2, turn = (f: (x: number) => number) => Float64Array.from({ length: N }, (_, i) => f((2 * Math.PI * i) / N));
export const MEL = 64;
const hann = turn((x) => 0.5 - 0.5 * Math.cos(x)), cos = turn(Math.cos), sin = turn(Math.sin);
const bank = (() => {
  const hz = (m: number) => 700 * (10 ** (m / 2595) - 1), top = 2595 * Math.log10(1 + 8000 / 700), p = Array.from({ length: MEL + 2 }, (_, i) => hz((top * i) / (MEL + 1)));
  return Array.from({ length: MEL }, (_, m) => { const w: [number, number][] = []; for (let k = 0; k < BINS; k++) { const f = (k * 8000) / (BINS - 1), v = Math.min((f - p[m]) / (p[m + 1] - p[m]), (p[m + 2] - f) / (p[m + 2] - p[m + 1])); if (v > 0) w.push([k, v]); } return w; });
})();
/** The bands one after another, each with `frames` numbers. */
export function mel(x: Float32Array): { data: Float32Array; frames: number } {
  const frames = Math.max(1, Math.floor((x.length - N) / HOP) + 1), data = new Float32Array(MEL * frames), even = new Float64Array(H + 1), odd = new Float64Array(H), power = new Float64Array(BINS);
  for (let t = 0; t < frames; t++) {
    const at = t * HOP;
    for (let i = 0; i <= H; i++) { const a = (x[at + i] ?? 0) * hann[i], b = i && i < H ? (x[at + N - i] ?? 0) * hann[N - i] : 0; even[i] = a + b; if (i < H) odd[i] = a - b; }
    for (let k = 0; k < BINS; k++) { let re = 0, im = 0; for (let i = 0, j = 0; i < H; i++, j = (j + k) % N) { re += even[i] * cos[j]; im += odd[i] * sin[j]; } re += even[H] * (k % 2 ? -1 : 1); power[k] = re * re + im * im; }
    for (let m = 0; m < MEL; m++) { let s = 0; for (const [k, w] of bank[m]) s += power[k] * w; data[m * frames + t] = Math.log(Math.min(1e9, Math.max(1e-9, s))); }
  }
  return { data, frames };
}
/** One loudness for every voice, a little silence on both sides and the faint noise every room has: words at the edges are heard better. */
export function level(x: Int16Array, side = 3200): Float32Array {
  let sum = 0, n = 0; for (let i = 0; i + N <= x.length; i += N) { let e = 0; for (let j = i; j < i + N; j++) e += x[j] * x[j]; e /= N * 32768 * 32768; if (e > 1e-5) { sum += e; n++; } }
  const gain = Math.min(20, 0.1 / (Math.sqrt(sum / (n || 1)) || 1)) / 32768, y = new Float32Array(x.length + 2 * side); let seed = 1;
  for (let i = 0; i < y.length; i++) { seed = (seed * 48271) % 2147483647; y[i] = Math.max(-1, Math.min(1, (x[i - side] ?? 0) * gain)) + (seed / 1073741824 - 1) * 0.0006; }
  return y;
}
