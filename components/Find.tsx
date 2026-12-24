import { Icon } from "./Icon";
/** Rounded field that filters the list below it. */
export const Find = ({ value, set, label }: { value: string; set: (v: string) => void; label: string }) => (
  <label className="rise mb-5 flex items-center gap-3 rounded-3xl border-[1.5px] border-line bg-card px-5 transition-colors focus-within:border-fill dark:focus-within:border-sky"><Icon name="magnifying-glass" className="size-5 text-blue" /><input value={value} onChange={(e) => set(e.target.value)} placeholder={label} aria-label={label} autoComplete="off" className="min-w-0 flex-1 bg-transparent py-3.5 placeholder:text-soft" /></label>
);
