// Where the hearing model stands. Its 1.5 GB are read in place, so on a slow disk every phrase would take half a minute:
// `npm run ear` looks for a fast one and leaves a note in data/ear/place.txt when it is not the disk of the site.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// (turbopackIgnore: without it the builder packs the whole project with the site, too much for Vercel.)
export const HOME = join(/* turbopackIgnore: true */ process.cwd(), "data", "ear"), NOTE = join(HOME, "place.txt"), PARTS = ["ear.onnx", "ear.bin", "decoder.onnx", "joiner.onnx", "tokens.txt"];
export const earPlace = (): string => { try { return readFileSync(NOTE, "utf8").trim() || HOME; } catch { return HOME; } };
export const earStands = (dir = earPlace()): boolean => PARTS.every((f) => existsSync(join(/* turbopackIgnore: true */ dir, f)));
