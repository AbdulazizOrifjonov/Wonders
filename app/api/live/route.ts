import { daily, foreign, visitor } from "@/lib/limit";
import { live } from "@/lib/live";
const signs = daily(6_000, 1_000_000); // a whole school may stand behind one address
/** "Wonders is open on this device." */
export async function POST(request: Request) {
  const a = foreign(request) || !signs(visitor(request)) ? null : await request.json().catch(() => null);
  try { return new Response(null, { status: a && (await live().sign(a.device, a.first, a.fresh, a.how)) ? 204 : 400 }); } catch (e) { console.error(e); return new Response(null, { status: 503 }); }
}
