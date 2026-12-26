import { news } from "@/lib/news";
export const dynamic = "force-dynamic";
/** What the owner has written. Vercel's edge answers for a minute by itself, so many readers cost one question. */
export async function GET() {
  try { return Response.json({ news: await news().all() }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } }); } catch (e) { console.error(e); return Response.json({ error: "store" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
