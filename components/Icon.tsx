/** One icon of public/icons.svg, drawn in the colour of the text around it. */
export const Icon = ({ name, className = "size-6" }: { name: string; className?: string }) => <svg className={`shrink-0 fill-current ${className}`} aria-hidden><use href={`/icons.svg?v=${process.env.ICONS}#${name}`} /></svg>;
