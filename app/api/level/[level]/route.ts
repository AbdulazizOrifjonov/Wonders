import { levelWords } from "@/lib/dictionary";
import { LEVELS } from "@/lib/practice";
/** The words of a level for practice, as [word, Uzbek, Russian]. Made once, at the build. */
export const dynamic = "force-static", dynamicParams = false;
export const generateStaticParams = () => LEVELS.map((level) => ({ level }));
export async function GET(_: Request, { params }: { params: Promise<{ level: string }> }) {
  return Response.json(levelWords((await params).level).map((w) => [w.word, w.uz[0] ?? "", w.ru[0] ?? ""]), { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=31536000" } });
}
