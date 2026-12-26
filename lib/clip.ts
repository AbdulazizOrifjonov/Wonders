// What happens to a piece of recorded speech before it is played: silence at its ends is cut, and the loudness of every
// moment is measured, because the mouth of the teacher follows it. Pure numbers, so tests can read it.
export const STEP = 0.02;
export type Shape = { /** seconds */ from: number; to: number; /** loudness from 0 to 1, one number for every STEP */ loud: Float32Array };
export function shapeOf(sound: Float32Array, rate: number): Shape {
  const size = Math.max(1, Math.round(rate * STEP)), n = Math.ceil(sound.length / size), loud = new Float32Array(n); let top = 0;
  for (let i = 0; i < n; i++) { let sum = 0; const end = Math.min(sound.length, (i + 1) * size); for (let k = i * size; k < end; k++) sum += sound[k] * sound[k]; loud[i] = Math.sqrt(sum / size); top = Math.max(top, loud[i]); }
  if (top < 1e-4) return { from: 0, to: sound.length / rate, loud };
  let a = 0, b = n - 1; while (a < b && loud[a] < top * 0.03) a++; while (b > a && loud[b] < top * 0.03) b--;
  for (let i = 0; i < n; i++) loud[i] = Math.min(1, loud[i] / (top * 0.6));
  return { from: Math.max(0, a * STEP - 0.03), to: Math.min(sound.length / rate, (b + 1) * STEP + 0.06), loud };
}
/** When nobody told the times of the words, they are guessed: the letters are spread over the time in which something is heard. */
export function guess(text: string, { loud }: Shape): [number, number][] {
  const heard: number[] = []; let sum = 0; for (const x of loud) heard.push((sum += x > 0.08 ? 1 : 0)); let i = 0;
  return [...text.matchAll(/\S+/g)].map(({ index }): [number, number] => { while (i < heard.length - 1 && heard[i] <= (index / text.length) * sum) i++; return [Math.round(i * STEP * 1000), index]; });
}
/** The place in the text at a moment of the clip: words are known, letters inside them are spread evenly. */
export function placeAt(marks: [number, number][], ms: number, end: number, length: number): number {
  let i = marks.length - 1; while (i >= 0 && marks[i][0] > ms) i--; if (i < 0) return 0;
  const [at, place] = marks[i], [next, far] = marks[i + 1] ?? [end, length]; return Math.min(length, place + (far - place) * Math.min(1, (ms - at) / Math.max(1, next - at)));
}
