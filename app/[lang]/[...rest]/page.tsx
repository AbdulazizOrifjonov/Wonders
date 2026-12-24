import { notFound } from "next/navigation";
/** Every address that no page has: without it the "not found" page would lose the menu and the language. */
export const dynamic = "force-dynamic";
export default function Nowhere() { notFound(); }
