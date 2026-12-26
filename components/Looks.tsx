import { LOOKS, type Look } from "@/lib/looks";
import type { Ui } from "@/lib/ui";
import { Art } from "./Art";

/** The light behind a person. */
export const LIGHT = "bg-[radial-gradient(90%_90%_at_50%_15%,#fff_0%,#cfe0ff_55%,#8fb6fb_100%)] bg-origin-border dark:bg-[radial-gradient(90%_90%_at_50%_15%,#3f74dc_0%,#1c47a0_55%,#0f2a68_100%)]";
/** The eighteen people, one of whom can be chosen: as the learner's own figure or as the teacher (`group` keeps the two choices apart). */
export function Looks({ value, onPick, group, t }: { value: Look; onPick: (l: Look) => void; group: string; t: Ui }) {
  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2">{LOOKS.map((l) => (
      <label key={l} title={t[`look_${l}`]} className={`tap block cursor-pointer overflow-hidden rounded-xl border-3 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-sky sm:rounded-2xl ${LIGHT} ${value === l ? "border-fill dark:border-white" : "border-transparent"}`}>
        <input type="radio" name={group} aria-label={t[`look_${l}`]} checked={value === l} onChange={() => onPick(l)} className="sr-only" /><Art name={l} className="mx-auto size-full translate-y-[4%] scale-105" /></label>))}</div>
  );
}
