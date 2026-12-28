import { letters } from "@/lib/letters";
import { daily, foreign, visitor } from "@/lib/limit";
import { players } from "@/lib/players";
const LIVE = { headers: { "Cache-Control": "no-store" } }, asks = daily(1_500, 60_000);
/** What the owner of the site has written to one learner. The phone proves with its key who it is, and may say up to where it has read. */
export async function POST(request: Request) {
  if (foreign(request) || !asks(visitor(request))) return Response.json({ error: "many" }, { status: 429, ...LIVE }); const a = await request.json().catch(() => null);
  try { const me = a && (await players().own(a.user, a.key)); return me ? Response.json({ letters: await letters().of(me, a.read) }, LIVE) : Response.json({ error: "who" }, { status: 401, ...LIVE }); } catch (e) { console.error(e); return Response.json({ error: "store" }, { status: 503, ...LIVE }); }
}
