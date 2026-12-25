import { cookies } from "next/headers";
import { ask, close, connected, open, Stopped, sweep, type Line } from "@/lib/agent";
import { brief, exact } from "@/lib/dictionary";
import { easy, quick, wiki } from "@/lib/facts";
import { answer, googleReady, type Turn } from "@/lib/google";
import { daily, visitor } from "@/lib/limit";
import type { Saved } from "@/lib/progress";
import { MAX_MESSAGE, onwards, reply, unanswered, type Locale } from "@/lib/tutor";

/** What the page receives, one JSON object on each line. */
export type Answer = Line | { type: "engine"; engine: "claude" | "google" | "own"; why?: Stopped["why"] | "day" } | { type: "next"; items: string[] } | { type: "done" };
const PER_PERSON = 40, PER_DAY = Number(process.env.TUTOR_DAILY) || 400;
// The visitor's cookie holds only a random number; the conversation behind it is known to this server alone.
const talks = new Map<string, { session: string; busy: boolean }>(); let swept = 0;
const pasts = new Map<string, Turn[]>(); // what was said to Gemini, kept in memory only
/** Translations of the English words in a message, so that Gemini uses those of the site. */
const known = (message: string) => [...new Set(message.match(/[A-Za-z][A-Za-z'-]{2,}/g) ?? [])].map((w) => exact(w, 1)[0]).filter((h) => h?.lang === "en" && (h.uz.length || h.ru.length)).slice(0, 6).map((h) => `${h.word}: ${h.uz.slice(0, 3).join(", ")} | ${h.ru.slice(0, 3).join(", ")}`);
const cookie = { httpOnly: true, sameSite: "strict", path: "/api/tutor", maxAge: 86_400, secure: process.env.NODE_ENV === "production" && (process.env.WONDERS_HTTPS === "1" || !!process.env.VERCEL) } as const;

/** Messages to Claude and Gemini are counted. */
const allowed = daily(PER_PERSON, PER_DAY);
const foreign = (r: Request) => { const from = r.headers.get("origin"); try { return !!from && new URL(from).host !== r.headers.get("host"); } catch { return true; } };

export async function POST(request: Request) {
  if (foreign(request)) return Response.json({ error: "origin" }, { status: 403 });
  const body = await request.json().catch(() => null), message = body?.message;
  if (typeof message !== "string" || message.length > MAX_MESSAGE) return Response.json({ error: "message" }, { status: 400 });
  const jar = await cookies(), lang = jar.get("lang")?.value, locale: Locale = lang === "ru" || lang === "en" ? lang : "uz";
  const before = (Array.isArray(body.before) ? body.before : []).filter((x: unknown): x is string => typeof x === "string" && !!x.trim()).slice(-4).map((x: string) => x.slice(0, 300)); // the learner's earlier questions: "nega?" is about them
  const recent: Saved[] = (Array.isArray(body.recent) ? body.recent : []).filter((w: unknown): w is string => typeof w === "string" && !!w && w.length <= 60).slice(0, 20).map(brief);

  const claude = message.trim() ? connected() : null; let id = jar.get("talk")?.value ?? "", talk = talks.get(id);
  if (talk?.busy) return Response.json({ error: "busy" }, { status: 409 });
  const google = !claude && googleReady("answer"), may = (claude || google) && allowed(visitor(request));
  if (may && !talk && !(google && pasts.has(id))) { id = crypto.randomUUID(); jar.set("talk", id, cookie); }

  const text = new TextEncoder(), stop = new AbortController();
  return new Response(new ReadableStream({
    async start(out) {
      let spoke = false; const send = (line: Answer) => { try { out.enqueue(text.encode(`${JSON.stringify(line)}\n`)); } catch { /* the visitor has left */ } };
      const mine = reply(message, locale, Math.random, recent, before);
      const own = async (why?: Stopped["why"] | "day") => {
        send({ type: "engine", engine: "own", why }); let away = false;
        const soon = AbortSignal.any([stop.signal, AbortSignal.timeout(7000)]), search = mine.lost && message.trim().split(/\s+/).length > 1;
        const fact = quick(message, locale) ?? (search ? await wiki(message, locale, soon).catch(() => { away = true; return null; }) : null) ?? (search && !away && locale !== "en" && mine.keys?.length ? await easy(mine.keys, locale, soon).catch(() => null) : null);
        const other = fact || !mine.lost ? mine : unanswered(message, locale, mine, away);
        if (fact) { send({ type: "block", block: { kind: "text", text: fact.text } }); if (fact.link) send({ type: "block", block: { kind: "link", ...fact.link } }); } else other.blocks.forEach((block) => send({ type: "block", block }));
        send({ type: "next", items: fact ? onwards(locale) : other.next });
      };
      if (google && may && !mine.sure) {
        const past = pasts.get(id) ?? []; let all = "";
        try {
          send({ type: "engine", engine: "google" });
          for await (const part of answer(message, past, known(message), locale, AbortSignal.any([stop.signal, AbortSignal.timeout(60_000)]))) { all += part; spoke = true; send({ type: "delta", id: "g", text: part }); }
          send({ type: "text", id: "g", text: all }); pasts.delete(id); pasts.set(id, [...past, { me: message, you: all }].slice(-8)); if (pasts.size > 500) pasts.delete(pasts.keys().next().value!);
          if (!mine.lost) mine.blocks.filter((b) => b.kind === "cards" || b.kind === "link").forEach((block) => send({ type: "block", block }));
          send({ type: "next", items: onwards(locale) });
        } catch (e) { console.error("tutor:", (e as Error).message); if (spoke) send({ type: "engine", engine: "google", why: "failed" }); else await own("failed"); }
      } else if (!claude || !may) await own(claude || (google && !may) ? "day" : undefined);
      else {
        const timer = setTimeout(() => stop.abort(), 90_000);
        try {
          if (Date.now() - swept > 21_600_000) { swept = Date.now(); void sweep(claude); }
          if (!talk) talks.set(id, (talk = { session: await open(claude), busy: true })); talk.busy = true;
          send({ type: "engine", engine: "claude" });
          await ask(talk.session, message, { locale, recent }, (line) => { spoke = true; send(line); }, stop.signal);
          send({ type: "next", items: onwards(locale) });
        } catch (e) {
          const why = e instanceof Stopped ? e.why : "failed"; if (!(e instanceof Stopped)) console.error("tutor:", (e as Error).message);
          if (why !== "refused" && why !== "slow") { if (talk) void close(talk.session); talks.delete(id); }
          if (spoke) send({ type: "engine", engine: "claude", why }); else await own(why);
        } finally { clearTimeout(timer); if (talk) talk.busy = false; }
      }
      send({ type: "done" }); try { out.close(); } catch { /* already closed */ }
    },
    cancel() { stop.abort(); },
  }), { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}

/** "New conversation": the old one is deleted at Anthropic too. */
export async function DELETE(request: Request) {
  if (foreign(request)) return Response.json({ error: "origin" }, { status: 403 });
  const jar = await cookies(), id = jar.get("talk")?.value ?? "", talk = talks.get(id);
  pasts.delete(id); if (talk) { talks.delete(id); await close(talk.session); }
  jar.delete({ name: "talk", path: "/api/tutor" }); return new Response(null, { status: 204 });
}
