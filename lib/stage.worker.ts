// Draws the 3D scenes away from the page: however heavy a scene is, a press on the page is answered at once.
import { stage, type Say, type Scene, type Setup, type View } from "./stage";

/** From the page: a new scene with its canvas, or an order for one that is there. */
export type ToWorker = { id: number; canvas: OffscreenCanvas; setup: Setup; view: View } | { id: number; order: { [K in keyof Scene]: [K, ...Parameters<Scene[K]>] }[keyof Scene] };
export type FromWorker = { id: number; say: Say | "none" };
const scenes = new Map<number, Scene>(), answer = (message: FromWorker) => postMessage(message);

self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  const { id } = data;
  if ("canvas" in data) {
    try { scenes.set(id, stage(data.canvas, data.setup, data.view, (say) => answer({ id, say }))); } catch { answer({ id, say: "none" }); } // no WebGL here
    return;
  }
  const [name, ...values] = data.order;
  (scenes.get(id)?.[name] as ((...v: unknown[]) => void) | undefined)?.(...values);
  if (name === "stop") scenes.delete(id);
};
