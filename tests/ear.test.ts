import assert from "node:assert/strict";
import test from "node:test";
import { level, MEL, mel } from "../lib/mel.ts";
import { Phrase, RATE, resampler } from "../lib/pcm.ts";

const tone = (hz: number, rate: number, seconds: number, loud = 0.3) => Float32Array.from({ length: Math.round(rate * seconds) }, (_, i) => loud * Math.sin((2 * Math.PI * hz * i) / rate));
const rms = (x: ArrayLike<number>) => Math.sqrt(Array.from(x).reduce((a, v) => a + v * v, 0) / x.length);
test("a tone is loudest in the band of its own height", () => {
  const { data, frames } = mel(tone(1000, RATE, 0.5)); assert.equal(data.length, MEL * frames); assert.equal(frames, 49);
  const at20 = Array.from({ length: MEL }, (_, m) => data[m * frames + 20]), top = at20.indexOf(Math.max(...at20)); assert.ok(top >= 21 && top <= 23, `band ${top}`);
});
test("quiet and loud voices are given to the model equally loud", () => {
  for (const loud of [0.02, 0.8]) { const x = Int16Array.from(tone(300, RATE, 1, loud), (v) => v * 32767), y = level(x); assert.equal(y.length, x.length + 6400); assert.ok(Math.abs(rms(y.slice(3200, -3200)) - 0.1) < 0.01); }
  assert.ok(level(new Int16Array(1600)).every((v) => Math.abs(v) < 0.001)); // silence stays silence
});
test("the sound is renumbered to 16 kHz without new tones, whatever the size of the pieces", () => {
  for (const from of [48_000, 44_100, 16_000]) {
    const whole = tone(1000, from, 1), change = resampler(from), out: number[] = []; for (let i = 0; i < whole.length; i += 1763) out.push(...change(whole.slice(i, i + 1763)));
    assert.ok(Math.abs(out.length - RATE) < 60, `${from}: ${out.length}`); const mid = out.slice(4000, 12000); assert.ok(Math.abs(rms(mid) - 0.3 / Math.SQRT2) < 0.005, `${from}: ${rms(mid)}`);
    let turns = 0; for (let i = 1; i < mid.length; i++) if (mid[i - 1] < 0 !== mid[i] < 0) turns++; assert.ok(Math.abs(turns - 1000) <= 2, `${from}: ${turns}`);
  }
  assert.ok(rms(resampler(48_000)(tone(11_000, 48_000, 1)).slice(200)) < 0.01); // too high for 16 kHz: left out, not turned into another tone
});
const hush = (seconds: number) => Float32Array.from({ length: RATE * seconds }, (_, i) => 0.002 * Math.sin(i * 1.7) * Math.cos(i * 0.31));
test("a phrase is found in the noise of a room, with a little silence around it", () => {
  const p = new Phrase(); p.push(hush(1)); assert.equal(p.spoke, false); assert.equal(p.sound().length, 0);
  p.push(tone(200, RATE, 1)); assert.equal(p.spoke, true); assert.ok(p.quiet < 60); p.push(hush(0.6)); assert.ok(p.quiet >= 540 && p.quiet <= 620, `${p.quiet}`); assert.ok(Math.abs(p.length - 1000) < 80);
  const s = p.next(); assert.ok(Math.abs(s.length / RATE - 1.6) < 0.1, `${s.length / RATE}`); assert.equal(p.spoke, false); p.push(tone(200, RATE, 0.5)); assert.equal(p.spoke, true);
});
test("a click is not a voice, and long speech is cut where it is quietest", () => {
  const p = new Phrase(); p.push(hush(0.5)); p.push(tone(200, RATE, 0.03)); p.push(hush(0.5)); assert.equal(p.spoke, false);
  p.push(tone(200, RATE, 4)); p.push(hush(0.1)); p.push(tone(200, RATE, 2)); const s = p.next(true); assert.ok(Math.abs(s.length / RATE - 4.35) < 0.15, `${s.length / RATE}`); assert.equal(p.spoke, true); assert.ok(Math.abs(p.length - 2050) < 120, `${p.length}`);
});
