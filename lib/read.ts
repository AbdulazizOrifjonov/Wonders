// Reads the text in a picture on the learner's own device (Tesseract, served from public/ocr).
import { api } from "./net.ts";
import type { Worker } from "tesseract.js";
import type { Scan } from "./scan";
import type { Lang } from "./text";

/** Pictures dropped on another page, waiting for the scan page to open. */
export const waiting: File[] = [];
export const pictures = (list: Iterable<File> | null | undefined) => [...(list ?? [])].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|avif|hei[cf])$/i.test(f.name));

const CODE: Record<Lang, string> = { en: "eng", uz: "uzb", ru: "rus" };
const workers = new Map<Lang, Promise<Worker>>();
let watch: (share: number) => void = () => {};
function reader(lang: Lang) {
  let w = workers.get(lang);
  if (!w) {
    w = import("tesseract.js").then(({ createWorker, PSM }) => createWorker(CODE[lang], 1, { workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr", workerBlobURL: false, logger: (m) => { if (m.status === "recognizing text") watch(m.progress); } })
      .then(async (made) => { await made.setParameters({ tessedit_pageseg_mode: PSM.AUTO, preserve_interword_spaces: "1" }); return made; }));
    workers.set(lang, w); w.catch(() => workers.delete(lang));
  }
  return w;
}
/** The reader weighs about 5 MB the first time: it starts to come while the learner is still aiming the camera. */
export const warm = (lang: Lang | null) => { void reader(lang ?? "en").catch(() => {}); };
export const rest = () => { for (const w of workers.values()) w.then((x) => x.terminate()).catch(() => {}); workers.clear(); };

/** Letters about 30 pixels high read best: small pictures grow, huge ones shrink. Then grey, full contrast, dark on light. */
export async function prepare(file: Blob): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(file), long = Math.max(image.width, image.height), scale = Math.min(3, Math.max(1500, Math.min(2300, long)) / long);
  const canvas = document.createElement("canvas"); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
  const pen = canvas.getContext("2d", { willReadFrequently: true })!; pen.fillStyle = "#fff"; pen.fillRect(0, 0, canvas.width, canvas.height); pen.imageSmoothingQuality = "high"; pen.drawImage(image, 0, 0, canvas.width, canvas.height); image.close();
  const data = pen.getImageData(0, 0, canvas.width, canvas.height), px = data.data, count = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) { const grey = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8; px[i] = grey; count[grey]++; }
  const at = (share: number) => { let sum = 0; for (let v = 0; v < 256; v++) { sum += count[v]; if (sum >= (px.length / 4) * share) return v; } return 255; };
  const low = at(0.02), high = Math.max(low + 24, at(0.92)), dark = at(0.5) < (low + high) / 2 - 20;
  for (let i = 0; i < px.length; i += 4) { let v = Math.max(0, Math.min(255, ((px[i] - low) * 255) / (high - low))); if (dark) v = 255 - v; px[i] = px[i + 1] = px[i + 2] = v; }
  pen.putImageData(data, 0, 0);
  return canvas;
}

export const words = async (text: string): Promise<Scan> => { const res = await api("/api/scan", { method: "POST", body: JSON.stringify({ text: text.slice(0, 12_000) }) }); if (!res.ok) throw new Error("scan"); return res.json(); };
/** Reads one picture. Without a chosen language English comes first; if the dictionary knows few of its words, Russian and Uzbek are tried too. */
export async function read(file: Blob, lang: Lang | null, progress: (share: number) => void): Promise<{ text: string; found: Scan }> {
  const canvas = await prepare(file), tries: Lang[] = lang ? [lang] : ["en", "ru", "uz"];
  let best: { text: string; found: Scan; score: number } | null = null;
  for (const [i, l] of tries.entries()) {
    watch = (share) => progress(Math.min(0.97, (i + share) / (i + 1)));
    const text = (await (await reader(l)).recognize(canvas, { rotateAuto: true })).data.text, found = await words(text), score = found.share * Math.sqrt(found.words.length + 0.1);
    if (!best || score > best.score) best = { text, found, score };
    if (found.share > 0.62 && found.words.length > 0) break;
  }
  progress(1);
  return best!;
}
