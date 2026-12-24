// npm run ear: puts the hearing model into data/ear, so that the site writes down speech by itself, free and without the internet.
// GigaAM-Multilingual v2 by Sber (MIT licence), made smaller for ordinary processors by mercxry on Hugging Face.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, createReadStream, createWriteStream, existsSync, mkdirSync, openSync, readSync, renameSync, rmSync, statfsSync, statSync, writeFileSync, writeSync, closeSync } from "node:fs";
import { homedir } from "node:os";
import { join, parse } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { InferenceSession } from "onnxruntime-node";
import { earPlace, earStands, HOME, NOTE } from "../lib/earplace.ts";

/** Whether a Windows disk has no moving parts; undefined when Windows does not say. */
const quick = (dir: string): boolean | undefined => { try { const type = execFileSync("powershell", ["-NoProfile", "-Command", `(Get-Partition -DriveLetter ${parse(dir).root[0]} | Get-Disk | Get-PhysicalDisk).MediaType`], { encoding: "utf8", windowsHide: true }).trim(); return type === "SSD" ? true : type === "HDD" ? false : undefined; } catch { return undefined; } };
const room = (dir: string) => { const d = statfsSync(dir); return d.bavail * d.bsize; }, NEED = 3.5e9;
const other = join(homedir(), ".wonders", "ear"), move = process.platform === "win32" && parse(HOME).root !== parse(other).root && quick(HOME) === false && quick(other) === true && room(homedir()) > NEED + 3e9;
const FROM = "https://huggingface.co/mercxry/sherpa-onnx-gigaam-multilingual-v2-e2e-int8/resolve/main", DIR = move ? other : HOME, at = (f: string) => join(DIR, f);
const FILES: [name: string, size: number, sha256: string][] = [
  ["tokens.txt", 40_401, "0d6873073f5ba056dcd2ecd57654f27ff84c2474c7b399b6d39a9dfecdf533f1"],
  ["joiner.onnx", 6_895_150, "e752fc91d782eccec993ce1e9fc8b3edc100cc3c0e0a1e796189ac6122fc4234"],
  ["decoder.onnx", 8_442_683, "0aa0e1987a497ba6c4350728128045bf1938470a61b182531bd6292b528226a7"],
  ["encoder.int8.onnx", 777_709_751, "bc67832ad5d1a8ede9950e91227c6545bdea9d9f8fb3b1590280e8a674fdd912"],
];
const sha = async (f: string) => { const h = createHash("sha256"); await pipeline(createReadStream(f), h); return h.digest("hex"); }, stop = (why: string): never => { console.error(why); process.exit(1); };

/** Fetches a file; what is already here is not fetched again. */
async function get(name: string, size: number, sum: string) {
  if (existsSync(at(name)) && statSync(at(name)).size === size && (await sha(at(name))) === sum) return console.log(`${name}: bor`);
  const part = at(`${name}.part`), have = existsSync(part) ? statSync(part).size : 0, res = await fetch(`${FROM}/${name}`, { headers: have ? { Range: `bytes=${have}-` } : {} });
  if (!res.ok || !res.body) stop(`${name} yuklanmadi: ${res.status}`);
  let got = res.status === 206 ? have : 0, told = 0; const count = new TransformStream<Uint8Array, Uint8Array>({ transform(x, out) { got += x.length; if (got - told > size / 20) { told = got; process.stdout.write(`\r${name}: ${Math.round((got / size) * 100)}%   `); } out.enqueue(x); } });
  await pipeline(Readable.fromWeb(res.body!.pipeThrough(count) as Parameters<typeof Readable.fromWeb>[0]), createWriteStream(part, { flags: res.status === 206 ? "a" : "w" })); console.log();
  if ((await sha(part)) !== sum) { rmSync(part); stop(`${name} buzilib yuklandi, qaytadan urinib ko'ring.`); } renameSync(part, at(name));
}
/** The model keeps the choice of languages as a fixed number inside. This makes it something that can be given with every phrase. */
function openLanguages(file: string) {
  const NAME = "language_vector", f = openSync(file, "r+"), head = Buffer.alloc(3_000_000); readSync(f, head, 0, head.length, 0); const places: number[] = [];
  for (let i = head.indexOf(NAME); i >= 0; i = head.indexOf(NAME, i + 1)) places.push(i);
  if (places.length !== 2) stop("Model kutilganidek emas."); writeSync(f, "language_vectoR", places[1]); closeSync(f); // the fixed number gets another name, so nothing uses it
  const vary = (n: number) => { const b: number[] = []; do { b.push((n & 127) | (n > 127 ? 128 : 0)); n >>>= 7; } while (n); return Buffer.from(b); }, field = (n: number, body: Buffer) => Buffer.concat([vary((n << 3) | 2), vary(body.length), body]), num = (n: number, v: number) => Buffer.concat([vary(n << 3), vary(v)]);
  const shape = field(2, Buffer.concat([1, 32].map((d) => field(1, num(1, d))))), type = field(2, field(1, Buffer.concat([num(1, 1), shape])));
  appendFileSync(file, field(7, field(11, Buffer.concat([field(1, Buffer.from(NAME)), type])))); // and an input takes the old one (ONNX files may be written in parts that are joined when read)
}

if (earStands()) { console.log("Quloq tayyor:", earPlace()); process.exit(0); }
mkdirSync(HOME, { recursive: true }); mkdirSync(DIR, { recursive: true }); if (room(DIR) < NEED) stop("Diskda kamida 3,5 GB bo'sh joy kerak.");
console.log("Diktofon uchun model yuklanadi (790 MB), bu bir marta bo'ladi."); for (const f of FILES) await get(...f);
console.log("Shu kompyuterga moslanmoqda, bir daqiqacha kuting..."); const whole = at("encoder.int8.onnx"), raw = at("ear.raw"); renameSync(whole, raw); openLanguages(raw);
// The weights go to a file of their own in the order this processor reads them: it is opened in place and takes little memory.
await (await InferenceSession.create(raw, { graphOptimizationLevel: "extended", optimizedModelFilePath: at("new.onnx"), intraOpNumThreads: 4, logSeverityLevel: 3, extra: { session: { optimized_model_external_initializers_file_name: "ear.bin", optimized_model_external_initializers_min_size_in_bytes: "1024", save_external_prepacked_constant_initializers: "1" } } })).release();
renameSync(at("new.onnx"), at("ear.onnx")); rmSync(raw); if (DIR !== HOME) writeFileSync(NOTE, DIR); console.log("Tayyor. Saytni qayta yoqing.");
