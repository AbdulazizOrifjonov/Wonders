import { levelWords } from "@/lib/dictionary";
import { cleanCount, cleanLevel, RULES } from "@/lib/arena";
import { draw } from "@/lib/draw";
import { duels } from "@/lib/duel";
import { daily, visitor } from "@/lib/limit";
import { live } from "@/lib/live";
import { open, players } from "@/lib/players";

const LIVE = { headers: { "Cache-Control": "no-store" } }, calls = daily(200, 5_000);
const no = (error: string, status = 400) => Response.json({ error }, { status, ...LIVE });
const words = (level: string) => levelWords(level, 300);
/** Everything about battles: `do` says what. The rules are in lib/arena.ts. */
export async function POST(request: Request) {
  const a = await request.json().catch(() => null); if (!a || typeof a !== "object") return no("ask");
  try {
    if (a.do === "here") { const all = await players().here(a.user, a.key); if (all && a.sign) await live().sign(a.sign.device, a.sign.first, a.sign.fresh, a.sign.how); return all ? Response.json({ calls: all }, LIVE) : no("who", 401); }
    if (a.do === "bot") { if (!calls(visitor(request))) return no("many", 429); await live().game(); return Response.json(draw(words, cleanLevel(a.level), cleanCount(a.count)), LIVE); } // a battle with an AI player is played on the phone alone
    if (a.v !== RULES && a.do !== "leave") return no("old", 409); // a page of a former version counts otherwise, so the two would see different games
    const game = duels(words, undefined, undefined, () => live().game()), small = ["look", "start", "pick", "leave", "say"].includes(a.do), user = small ? await players().who(a.user, a.key) : null; // a link may be opened before one has a name
    if (a.do === "look") { const v = await game.look(a.id, user ?? undefined, !!a.full, a.memo); return v ? Response.json(v, LIVE) : no("gone", 404); }
    if (small) {
      if (!user) return no("who", 401);
      if (a.do === "say") return (await game.say(a.id, user, a.n)) ? Response.json({ said: true }, LIVE) : no("gone", 404);
      const v = a.do === "start" ? await game.start(a.id, user, a.memo) : a.do === "pick" ? await game.pick(a.id, user, a.word, a.option, a.took, a.memo) : await game.leave(a.id, user, a.memo);
      return v ? Response.json(v, LIVE) : no("gone", 404);
    }
    const me = await players().own(a.user, a.key); if (!me) return no("who", 401);
    if ((a.do === "make" || (a.do === "seek" && !a.id)) && !calls(visitor(request))) return no("many", 429);
    const v = a.do === "make" ? await game.make(open(me), a.to, a.count, a.level) : a.do === "seek" ? await game.seek(open(me), a.id, a.count, a.level, a.memo) : a.do === "yes" || a.do === "no" ? await game.reply(a.id, open(me), a.do === "yes", a.memo) : "ask";
    return !v ? no("gone", 404) : typeof v === "string" ? no(v, v === "nobody" ? 404 : 409) : Response.json(v, LIVE);
  } catch (e) { console.error(e); return no("store", 503); }
}
