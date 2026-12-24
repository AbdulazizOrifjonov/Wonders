// The dictionary in small pieces: GitHub takes no file above 100 MB, and the finished database weighs 209. `npm run pack` makes the pieces
// from data/wonders.db, and `npm run unpack` (before every build) puts the database together where it is missing.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { constants as c, zstdCompressSync, zstdDecompressSync } from "node:zlib";

type Note = { size: number; sha256: string; parts: string[] };
const PART = 45_000_000, NOTE = "wonders.json", WINDOW = 27, sha = (x: Uint8Array) => createHash("sha256").update(x).digest("hex");
export function pack(from: string, dir: string, level = 19): Note {
  const whole = readFileSync(from), small = zstdCompressSync(whole, { pledgedSrcSize: whole.length, params: { [c.ZSTD_c_compressionLevel]: level, [c.ZSTD_c_windowLog]: WINDOW, [c.ZSTD_c_enableLongDistanceMatching]: 1, [c.ZSTD_c_nbWorkers]: 3 } });
  mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) if (/^wonders\.zst\.\d+$/.test(f)) rmSync(join(dir, f));
  const parts: string[] = []; for (let at = 0; at < small.length; at += PART) { const name = `wonders.zst.${parts.length + 1}`; writeFileSync(join(dir, name), small.subarray(at, at + PART)); parts.push(name); }
  const note = { size: whole.length, sha256: sha(whole), parts }; writeFileSync(join(dir, NOTE), `${JSON.stringify(note, null, 2)}\n`); return note;
}
/** Puts the database together. One that is there already stays as it is: a running site may hold it open. */
export function unpack(dir: string, to: string): "there" | "made" {
  if (existsSync(to)) return "there"; const note: Note = JSON.parse(readFileSync(join(dir, NOTE), "utf8"));
  const whole = zstdDecompressSync(Buffer.concat(note.parts.map((f) => readFileSync(join(dir, f)))), { maxOutputLength: note.size, params: { [c.ZSTD_d_windowLogMax]: WINDOW } });
  if (whole.length !== note.size || sha(whole) !== note.sha256) throw new Error("The pieces of the dictionary are damaged. Fetch the project again.");
  writeFileSync(`${to}.part`, whole); renameSync(`${to}.part`, to); return "made";
}
