// Draws the icons of the site from lib/star.ts into public/app: npm run logo
// "icon" is the star alone, "full" and "apple" have the white ground of the sign: a phone cuts its own shape out of them.
import { join } from "node:path";
import sharp from "sharp";
import { PARTS, svg } from "../lib/star.ts";

const at = join(import.meta.dirname, "../public/app"), star = PARTS.rim + PARTS.facets + PARTS.disc;
/** `part`: how much of the width the star takes. Phones keep a circle of 80 % of a "maskable" icon. */
const draw = (name: string, size: number, part: number, ground = "") => {
  const field = 47.4 / part, edge = (field - 48) / 2, box = `${-edge} ${-edge} ${field} ${field}`;
  const text = svg((ground && `<rect x="${-edge}" y="${-edge}" width="${field}" height="${field}" fill="${ground}"/>`) + star).replace('viewBox="0 0 48 48"', `viewBox="${box}" width="${size}" height="${size}"`);
  return sharp(Buffer.from(text), { density: 72 }).png({ compressionLevel: 9 }).toFile(join(at, `${name}-${size}.png`));
};
await Promise.all([draw("icon", 48, 1), draw("icon", 192, 1), draw("icon", 512, 1), draw("full", 192, 0.76, "#ffffff"), draw("full", 512, 0.76, "#ffffff"), draw("apple", 180, 0.86, "#ffffff")]);
