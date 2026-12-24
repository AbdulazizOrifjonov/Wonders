/** The mark of Wonders, drawn flat for small places: a star of eight tips cut like a gem, with a W. In 3D it is the model "star" in lib/models.ts.
    Every facet has its own plain colour: a shared gradient disappears wherever the first star of the page is hidden. */
const spot = (i: number, r: number) => { const a = (i * Math.PI) / 8; return `${(24 + Math.sin(a) * r).toFixed(2)} ${(24 - Math.cos(a) * r).toFixed(2)}`; };
const RIM = `M${Array.from({ length: 16 }, (_, i) => spot(i, i % 2 ? 17.8 : 23.2)).join("L")}z`;
/** From dark over a full blue to light: mixing only the ends would give a grey middle. */
const BLUE = [[9, 48, 148], [32, 102, 246], [158, 200, 255]];
const blue = (light: number) => { const [a, b] = light < 0.5 ? [BLUE[0], BLUE[1]] : [BLUE[1], BLUE[2]], part = (light % 0.5) * 2; return `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * part)).join(" ")})`; };
/** Both sides of the eight ridges, lit from above on the left. */
const FACETS = Array.from({ length: 16 }, (_, i) => {
  const tip = i - (i % 2), side = i % 2 ? 1 : -1, light = 0.46 + 0.26 * Math.cos(((tip + side / 2 + 2) * Math.PI) / 8) - side * 0.2;
  return { d: `M24 24L${spot(tip, 20.4)}L${spot(tip + side, 15.6)}z`, fill: blue(light) };
});
export function Star({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path d={RIM} fill="#f4f8ff" stroke="#b4caf3" strokeWidth=".9" strokeLinejoin="round" />{FACETS.map((f) => <path key={f.d} {...f} />)}
      <circle cx="24" cy="24" r="10.6" fill="#081f55" stroke="#dbe7ff" strokeWidth="1.5" />
      <path d="M16.9 19.8h2.7l1.4 4.9 1.8-4.2h2.4l1.8 4.2 1.4-4.9h2.7l-2.7 8.8h-2.4L24 24.2l-2 4.4h-2.4z" fill="#fff" />
    </svg>
  );
}
