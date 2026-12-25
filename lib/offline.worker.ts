// The dictionary of the device lives here, on a thread of its own: 25 MB are taken apart once, and no press waits for it.
import { offline } from "./offline.ts";
import { load, loaded } from "./pocket.ts";
import { BOX, LIST, type List } from "./keep.ts";
import type { Lang } from "./text.ts";

export type Ask = { n: number; address: string; sent: string | null; lang: Lang };
let coming: Promise<void> | undefined;
/** Puts the pieces together that public/sw.js has brought. */
const bring = () => (coming ??= (async () => {
  const box = await caches.open(BOX), { words } = (await (await box.match(LIST))!.json()) as List, file = new Uint8Array(words.size); let at = 0;
  for (const [name] of words.pieces) { const piece = new Uint8Array(await (await box.match(`/offline/${name}`))!.arrayBuffer()); file.set(piece, at); at += piece.length; }
  await load(file, words.it);
})().catch((e) => { coming = undefined; throw e; }));

self.onmessage = async ({ data }: MessageEvent<Ask | "wake">) => {
  if (data === "wake") return void bring().catch(() => {});
  let said = null; try { if (!loaded()) await bring(); said = offline(data.address, data.sent, data.lang); } catch (e) { console.warn("offline:", (e as Error).message); }
  self.postMessage({ n: data.n, said });
};
