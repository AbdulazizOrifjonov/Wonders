/** The part of a picture inside the round window, 320 points wide, as a JPEG that weighs about 30 KB. Drawing it anew also leaves out where and with what it was taken. */
const SIDE = 320, MOST = 88_000; // lib/players.ts takes no more
export type Place = { zoom: number; x: number; y: number };
/** Keeps the window full: the picture may be moved only as far as it reaches beyond it. `x` and `y` are in widths of the window. */
export function inside(w: number, h: number, { zoom, x, y }: Place): Place {
  const z = Math.min(4, Math.max(1, zoom)), most = (side: number) => ((side / Math.min(w, h)) * z - 1) / 2, keep = (v: number, m: number) => Math.min(m, Math.max(-m, v)) || 0;
  return { zoom: z, x: keep(x, most(w)), y: keep(y, most(h)) };
}
/** Which square of the picture the window shows. */
export function square(w: number, h: number, place: Place) { const { zoom, x, y } = inside(w, h, place), size = Math.min(w, h) / zoom; return { size, left: (w - size) / 2 - x * size, top: (h - size) / 2 - y * size }; }
export function shrink(img: HTMLImageElement, place: Place): string {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, { size, left, top } = square(img.naturalWidth, img.naturalHeight, place); c.width = c.height = SIDE;
  g.fillStyle = "#fff"; g.fillRect(0, 0, SIDE, SIDE); g.imageSmoothingQuality = "high"; g.drawImage(img, left, top, size, size, 0, 0, SIDE, SIDE);
  for (const q of [0.86, 0.74, 0.6, 0.45]) { const data = c.toDataURL("image/jpeg", q); if (data.length <= MOST) return data; }
  return c.toDataURL("image/jpeg", 0.3);
}
/** Which part of the camera's picture is on the screen when it covers a window of w × h: what the person sees is what gets taken. */
export function visible(vw: number, vh: number, w: number, h: number) {
  const scale = Math.max(w / vw, h / vh) || 1, width = w && h ? Math.min(vw, Math.round(w / scale)) : vw, height = w && h ? Math.min(vh, Math.round(h / scale)) : vh;
  return { left: Math.round((vw - width) / 2), top: Math.round((vh - height) / 2), width, height };
}
