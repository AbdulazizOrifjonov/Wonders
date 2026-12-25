import { daily, visitor } from "@/lib/limit";
import { players } from "@/lib/players";

const LIVE = { headers: { "Cache-Control": "no-store" } }, writes = daily(300, 20_000), looks = daily(1_500, 60_000);
const no = (error: string, status: number) => Response.json({ error }, { status, ...LIVE });
/** The card of a learner by username. */
export async function GET(request: Request) {
  if (!looks(visitor(request))) return no("many", 429);
  const ask = new URL(request.url).searchParams;
  try { if (ask.has("top")) return Response.json(await players().ranking(ask.get("top")), LIVE); const found = await players().find(ask.get("u")); return found ? Response.json({ ...found, now: Date.now() }, LIVE) : no("nobody", 404); } catch (e) { console.error(e); return no("store", 503); }
}
/** Takes a username or brings its card up to date. */
export async function POST(request: Request) {
  const ask = await request.json().catch(() => null); if (!ask || typeof ask !== "object") return no("name", 400);
  if (!writes(visitor(request))) return no("many", 429);
  try { const mine = await players().claim(ask); return typeof mine === "string" ? no(mine, mine === "taken" ? 409 : 400) : Response.json(mine, LIVE); } catch (e) { console.error(e); return no("store", 503); }
}
