import { snowfall, type Order, type Snowfall } from "./snow";

let snow: Snowfall | undefined;
self.onmessage = ({ data }: MessageEvent<Order | { canvas: OffscreenCanvas; start: Parameters<typeof snowfall>[1] }>) => {
  if (!Array.isArray(data)) { snow = snowfall(data.canvas, data.start); return; }
  const [name, ...values] = data;
  (snow?.[name] as ((...v: unknown[]) => void) | undefined)?.(...values);
};
