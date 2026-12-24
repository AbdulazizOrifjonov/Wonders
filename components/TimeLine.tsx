import type { Tense } from "@/content/tenses";

/** A tense as a picture: the past is on the left, now is the mark in the middle, the future is on the right. */
export function TimeLine({ tense, names }: { tense: Pick<Tense, "dots" | "bars">; names?: [past: string, now: string, next: string] }) {
  const x = (n: number) => 6 + n * 1.88;
  return (
    <div>
      <svg viewBox="0 0 200 30" role="presentation" className="w-full overflow-visible">
        <path d="M4 15H194M189 10.5l5.5 4.5-5.5 4.5" fill="none" stroke="var(--line)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${x(50)} 5V25`} stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
        {tense.bars?.map(([a, b]) => <path key={a} d={`M${x(a)} 15H${x(b)}`} stroke="var(--color-sky)" strokeWidth="9" strokeLinecap="round" />)}
        {tense.dots?.map((d) => <circle key={d} cx={x(d)} cy="15" r="5.2" fill="var(--blue)" stroke="var(--card)" strokeWidth="1.6" />)}
      </svg>
      {names && <p aria-hidden className="mt-1 flex justify-between text-sm text-soft">{names.map((n) => <span key={n}>{n}</span>)}</p>}
    </div>
  );
}
