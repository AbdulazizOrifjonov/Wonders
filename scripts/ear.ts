// The ear of the site: a process of its own that keeps the hearing model open and writes down what was said.
// lib/ear.ts starts it. The model is GigaAM-Multilingual v2 (MIT licence), prepared by `npm run ear`.
import { openSync, readFileSync, readSync } from "node:fs";
import { join } from "node:path";
import { InferenceSession, Tensor } from "onnxruntime-node";
import { level, MEL, mel } from "../lib/mel.ts";

/** How much of each language to expect. */
export type Tongue = { uz?: number; en?: number; ru?: number };
/** A piece of a word ("▁" stands before the first one), the second it was said at and how sure the model is (0 is certain). */
export type Piece = [piece: string, at: number, sure: number];
export type Order = { id: number; sound: Int16Array; tongue: Tongue };
/** Somebody is about to speak. */
export type Warm = { warm: true };
export type Report = { ready: true } | { id: number; pieces: Piece[] } | { id: number; failed: string };

const DIR = process.argv[2] ?? join(process.cwd(), "data", "ear"), PLACE = { ru: 1, en: 2, uz: 5 }, STEP = 0.04, WIDE = 320, LOOK = 8, MOST = 3; // MOST: pieces in one step
const say = (r: Report) => process.send?.(r), floats = (from: Float32Array, ...dims: number[]) => new Tensor("float32", from, dims), nothing = () => floats(new Float32Array(WIDE), 1, 1, WIDE);
process.on("disconnect", () => process.exit()); // the site was closed
const open = (name: string, threads: number) => InferenceSession.create(join(DIR, name), { intraOpNumThreads: threads, graphOptimizationLevel: "disabled", logSeverityLevel: 3 });
// The model is read in place, and a computer short of memory soon puts it out again. Fetched page by page while a phrase
// waits it takes many seconds, read in one go less than one: so it is read as soon as somebody presses the microphone.
const list = readFileSync(join(DIR, "ear.onnx"), "latin1"), used: [at: number, long: number][] = [];
for (const [, at, long, ready] of list.matchAll(/offset\x12.(\d+)j.\n\x06length\x12.(\d+)(?:j.\n\x0bprepacked_0\x12.[^|]{1,60}\|(\d+;\d+))?/gs)) used.push(ready ? (ready.split(";").map(Number) as [number, number]) : [Number(at), Number(long)]);
const file = openSync(join(DIR, "ear.bin"), "r"), part = Buffer.allocUnsafeSlow(1 << 22); let fresh = 0;
const old = () => Date.now() - fresh > 20_000, fetchAll = () => { if (old()) for (const [at, long] of used) for (let i = 0; i < long; i += part.length) readSync(file, part, 0, Math.min(part.length, long - i), at + i); fresh = Date.now(); };
fetchAll();
const small = await Promise.all([open("decoder.onnx", 1), open("joiner.onnx", 1)]), decoder = small[0], joiner = small[1], encoder = await open("ear.onnx", 3);
const names = readFileSync(join(DIR, "tokens.txt"), "utf8").split("\n").filter(Boolean).map((l) => l.slice(0, l.lastIndexOf(" "))), blank = names.length - 1, size = names.length, CODE = encoder.outputNames.includes("encoded") ? "encoded" : "/Cast_13_output_0";

async function hear(sound: Int16Array, tongue: Tongue): Promise<Piece[]> {
  const { data, frames } = mel(level(sound)), vector = new Float32Array(32), sum = Object.values(tongue).reduce((a, b) => a + b, 0); for (const [l, w] of Object.entries(tongue)) vector[PLACE[l as keyof Tongue]] = w / sum;
  const out = await encoder.run({ audio_signal: floats(data, 1, MEL, frames), length: new Tensor("int64", BigInt64Array.of(BigInt(frames)), [1]), language_vector: floats(vector, 1, 32) }, [CODE, "encoded_len"]);
  const code = out[CODE].data as Float32Array, [, deep, long] = out[CODE].dims, end = Number(out.encoded_len.data[0]), pieces: Piece[] = [];
  let h = nothing(), c = nothing(), last = blank, state: InferenceSession.OnnxValueMapType | null = null, same = 0;
  for (let t = 0; t < end;) {
    state ??= await decoder.run({ x: new Tensor("int32", Int32Array.of(last), [1, 1]), "unused_x_len.1": new Tensor("int32", Int32Array.of(1), [1]), "h.1": h, "c.1": c });
    const n = Math.min(LOOK, end - t), a = new Float32Array(n * deep), b = new Float32Array(n * WIDE); // several steps at once: most of them are empty
    for (let i = 0; i < n; i++) { for (let d = 0; d < deep; d++) a[i * deep + d] = code[d * long + t + i]; b.set(state.dec.data as Float32Array, i * WIDE); }
    const joint = (await joiner.run({ enc: floats(a, n, deep, 1), dec: floats(b, n, WIDE, 1) })).joint.data as Float32Array;
    let i = 0, id = blank, best = -Infinity;
    for (; i < n; i++) { best = -Infinity; for (let j = 0; j < size; j++) { const z = joint[i * size + j]; if (z > best) { best = z; id = j; } } if (id !== blank) break; }
    if (id === blank) { t += n; same = 0; continue; }
    pieces.push([names[id], Math.max(0, (t + i) * STEP - 0.2), best]);
    same = i ? 1 : same + 1; t += i; last = id; h = state.h as typeof h; c = state.c as typeof c; state = null; if (same >= MOST) { t++; same = 0; }
  }
  return pieces;
}
let line: Promise<unknown> = Promise.resolve();
process.on("message", (o: Order | Warm) => { line = line.then(async () => { if ("warm" in o) { if (old()) { fetchAll(); await hear(new Int16Array(4000), { uz: 1 }).catch(() => {}); } return; } try { fetchAll(); say({ id: o.id, pieces: await hear(o.sound, o.tongue) }); } catch (e) { say({ id: o.id, failed: (e as Error).message }); } fresh = Date.now(); }); });
await hear(new Int16Array(16000), { uz: 1, en: 1, ru: 1 }); // the first run is slow
say({ ready: true });
