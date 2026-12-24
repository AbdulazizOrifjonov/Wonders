import { everydayWords } from "@/lib/dictionary";
/** The everyday words for the search inside the browser (lib/quick.ts); an English reader gets the meanings as well. Made once, at the build. */
export const dynamic = "force-static", dynamicParams = false;
export const generateStaticParams = () => [{ reader: "uz" }, { reader: "en" }];
export async function GET(_: Request, { params }: { params: Promise<{ reader: string }> }) {
  return new Response(everydayWords((await params).reader === "en"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400, stale-while-revalidate=31536000" } });
}
