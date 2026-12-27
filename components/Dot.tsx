/** The red point: something new waits in the profile (lib/useUpdate.ts). */
export const Dot = ({ says }: { says?: string }) => <span className="pop absolute -top-1 -right-1.5 size-3.5 rounded-full border-2 border-card bg-[#e5253f]">{says && <span className="sr-only">{says}</span>}</span>;
