// The Wonders mark: two squares turned into an eight-pointed star.
export function Star({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs><linearGradient id="mark" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#4d8dff" /><stop offset="1" stopColor="#0b3a9c" /></linearGradient></defs>
      <g fill="url(#mark)"><rect x="9" y="9" width="30" height="30" rx="3" /><rect x="9" y="9" width="30" height="30" rx="3" transform="rotate(45 24 24)" /></g>
      <circle cx="24" cy="24" r="7" fill="#fff" />
    </svg>
  );
}
