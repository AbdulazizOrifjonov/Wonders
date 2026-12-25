import { PARTS } from "@/lib/star";

/** The sign of Wonders. Every facet has its own plain colour: a shared gradient disappears wherever the first star of the page is hidden. */
export const Star = ({ className = "" }: { className?: string }) => <svg viewBox="0 0 48 48" className={className} aria-hidden dangerouslySetInnerHTML={{ __html: PARTS.rim + PARTS.facets + PARTS.disc }} />;
