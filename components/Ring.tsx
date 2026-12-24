/** A ring that fills itself to `share` (0 to 1). */
export function Ring({ share, width = 9, className = "", children }: { share: number; width?: number; className?: string; children?: React.ReactNode }) {
  const full = Math.min(1, Math.max(0, share));
  return (
    <span className={`relative grid place-items-center ${className}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" fill="none" strokeWidth={width} aria-hidden>
        <circle cx="50" cy="50" r={50 - width / 2} className="stroke-tint" />
        {full > 0 && <circle cx="50" cy="50" r={50 - width / 2} pathLength={1} strokeLinecap="round" className="draw stroke-fill transition-[stroke-dashoffset] duration-700 dark:stroke-sky" style={{ strokeDashoffset: 1 - full }} />}
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}
