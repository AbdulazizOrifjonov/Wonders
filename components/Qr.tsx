import { encode } from "uqr";

/** A QR code, always dark on white: many phones cannot read one the other way round. */
export function Qr({ text, label, className = "" }: { text: string; label: string; className?: string }) {
  const { data, size } = encode(text, { ecc: "M", border: 2 });
  return <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className={`bg-white text-[#0a1b40] ${className}`}><path fill="currentColor" d={data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("")} /></svg>;
}
