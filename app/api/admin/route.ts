import { username } from "@/lib/arena";
import { boss, fair, givePass, goodPass, goodTicket, ready } from "@/lib/boss";
import { letters, PICKED } from "@/lib/letters";
import { daily, foreign, visitor } from "@/lib/limit";
import { live } from "@/lib/live";
import { news } from "@/lib/news";
import { BOSS, OWNED, ownersName } from "@/lib/owner";
import { players } from "@/lib/players";
import { store } from "@/lib/store";

const LIVE = { headers: { "Cache-Control": "no-store" } }, tries = daily(60, 400), asks = daily(20_000, 60_000), PAGE = 50;
const no = (error: string, status: number) => Response.json({ error }, { status, ...LIVE });
/** Everything of the admin panel. "door" takes a ticket from the owner's computer; "in" takes the username and the key made of the password, and the name when ADMIN_PASSWORD is set; all the rest takes the pass that it gives. */
export async function POST(request: Request) {
  if (foreign(request)) return no("who", 403); const a = await request.json().catch(() => null), box = store(); if (!a || typeof a !== "object") return no("ask", 400);
  try {
    if (a.do === "door") return !tries(visitor(request)) ? no("many", 429) : (await goodTicket(box, a.ticket)) ? Response.json({ pass: await givePass(box, "door") }, LIVE) : no("ticket", 403);
    if (a.do === "in") {
      if (username(a.user) !== BOSS) return no("who", 403); if (!tries(visitor(request))) return no("many", 429);
      if (!ready()) { const me = await players().own(BOSS, a.key); return !me ? ((await fair(box, "", true)) ? no("who", 403) : no("many", 429)) : me.since !== OWNED ? no("lost", 409) : Response.json({ pass: await givePass(box, { own: me.trace }) }, LIVE); }
      const b = await boss(box, a.key); if (typeof b === "string") return b === "many" ? no(b, 429) : no("who", 403);
      return ownersName(a.name) ? Response.json({ pass: await givePass(box) }, LIVE) : no("name", 403);
    }
    if (!asks(visitor(request))) return no("many", 429); if (!(await goodPass(box, a.pass, ready() ? null : await players().trace(BOSS)))) return no("pass", 401);
    if (a.do === "now") return Response.json(await live().now(), LIVE);
    if (a.do === "guests") return Response.json(await live().guests(Math.max(0, Math.floor(Number(a.from)) || 0)), LIVE);
    if (a.do === "look") return Response.json(await live().numbers(await players().users(), a.days === 30 ? 30 : 14), LIVE); // an app of before draws fourteen
    if (a.do === "users") {
      const ask = String(a.find ?? "").trim().toLowerCase().replace(/^@/, "").slice(0, 60), from = Math.max(0, Math.floor(Number(a.from)) || 0), all = (await players().users()).filter((u) => !ask || [u.user, u.name.toLowerCase(), u.mail ?? ""].some((x) => x.includes(ask)));
      if (a.by === "new") all.sort((x, y) => y.since - x.since); else if (a.by === "top") all.sort((x, y) => (y.xp ?? 0) - (x.xp ?? 0) || y.level - x.level || y.seen - x.seen); // else: those who were here last first
      return Response.json({ now: Date.now(), all: all.length, users: all.slice(from, from + (a.most === PICKED ? PICKED : PAGE)) }, LIVE);
    }
    if (a.do === "remove") { const bad = await players().remove(a.user); return bad ? no(bad, bad === "nobody" ? 404 : 409) : Response.json({ user: String(a.user) }, LIVE); }
    if (a.do === "rename") { const got = await players().rename(a.user, a.to); return typeof got === "string" ? no(got, got === "nobody" ? 404 : got === "name" ? 400 : 409) : Response.json(got, LIVE); }
    const written = async (users?: Awaited<ReturnType<ReturnType<typeof players>["users"]>>) => Response.json({ news: await news().all(), letters: await letters().sent(users ?? (await players().users())) }, LIVE);
    if (a.do === "news") { const made = await news().add(a); return typeof made === "string" ? no(made, 400) : written(); }
    if (a.do === "send") { const users = await players().users(), made = await letters().add(a, users); return typeof made === "string" ? no(made, 400) : written(users); }
    if (a.do === "drop") { if (!(await news().drop(a.id))) await letters().drop(a.id); return written(); }
    if (a.do === "list") return written();
    return no("ask", 400);
  } catch (e) { console.error(e); return no("store", 503); }
}
