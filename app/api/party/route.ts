import { cleanName, CROWD, type Mate } from "@/lib/crowd";
import { levelWords } from "@/lib/dictionary";
import { daily, foreign, visitor } from "@/lib/limit";
import { live } from "@/lib/live";
import { isLook, LEARNER } from "@/lib/looks";
import { party, seatOf } from "@/lib/party";
import { players } from "@/lib/players";

// A whole class sits behind one address of the internet, so coming in is generous; opening rooms and trying numbers that do not exist are not.
const LIVE = { headers: { "Cache-Control": "no-store" } }, opens = daily(100, 3_000), comes = daily(5_000, 60_000), misses = daily(400, 20_000);
const no = (error: string, status = 400) => Response.json({ error }, { status, ...LIVE }), words = (level: string) => levelWords(level, 300);
/** Everything about the group game: `do` says what. The rules are in lib/crowd.ts, the rooms in lib/party.ts. */
export async function POST(request: Request) {
  if (foreign(request)) return no("who", 403); const a = await request.json().catch(() => null), id = seatOf(a?.seat); if (!id) return no("ask");
  if (a.v !== CROWD && a.do !== "leave") return no("old", 409);
  try {
    const room = party(words, undefined, undefined, () => live().game()), who = visitor(request);
    /** A username that is really theirs brings its picture and name along; anybody else plays with the name they write. */
    const mate = async (): Promise<Omit<Mate, "joined"> | null> => { const me = a.user ? await players().own(a.user, a.key) : null, name = cleanName(me?.card.name || (me ? me.user : a.name)); return name ? { id, name, look: me?.card.look ?? (isLook(a.look) ? a.look : LEARNER), photo: me?.photo ?? 0, user: me?.user, frame: me?.card.frame } : null; };
    if (a.do === "leave") return Response.json({ left: await room.leave(a.code, id) }, LIVE);
    if (a.do === "open" || a.do === "join") { if (!(a.do === "open" ? opens : comes)(who)) return no("many", 429); const me = await mate(); if (!me) return no("noname"); const v = a.do === "open" ? await room.open(me, a.rule) : await room.join(a.code, me); return typeof v === "string" ? no(v, 409) : v ? Response.json(v, LIVE) : misses(who) ? no("room", 404) : no("many", 429); }
    const v = a.do === "look" ? await room.look(a.code, id, a) : a.do === "pick" ? await room.pick(a.code, id, a.n, a.i, a.option, a.took) : a.do === "side" ? await room.side(a.code, id, a.team) : a.do === "rule" ? await room.rule(a.code, id, a.rule, a.out) : a.do === "begin" ? await room.begin(a.code, id, a.rule) : "ask";
    return typeof v === "string" ? no(v, 409) : v ? Response.json(v, LIVE) : misses(who) ? no("room", 404) : no("many", 429);
  } catch (e) { console.error(e); return no("store", 503); }
}
