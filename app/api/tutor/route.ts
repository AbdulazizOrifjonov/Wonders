import { cookies } from "next/headers";
import { ask, close, connected, open, Stopped, sweep, type Line } from "@/lib/agent";
import { brief, exact, heard } from "@/lib/dictionary";
import { easy, quick, wiki } from "@/lib/facts";
import { answer, googleReady, Refused, type Turn } from "@/lib/google";
import { daily, foreign, visitor } from "@/lib/limit";
import type { Saved } from "@/lib/progress";
import { MAX_MESSAGE, onwards, reply, unanswered, type Locale } from "@/lib/tutor";

/** What the page receives, one JSON object on each line. */
export type Answer = Line | { type: "engine"; engine: "claude" | "google" | "own"; why?: Stopped["why"] | "day"; code?: string } | { type: "next"; items: string[] } | { type: "done" };
const PER_PERSON = 40, PER_DAY = Number(process.env.TUTOR_DAILY) || 400;
// The visitor's cookie holds only a random number; the conversation behind it is known to this server alone.
const talks = new Map<string, { session: string; busy: boolean }>(); let swept = 0;
/** Translations of the English words in a message, so that Gemini uses those of the site. */
const known = (message: string) => [...new Set(message.match(/[A-Za-z][A-Za-z'-]{2,}/g) ?? [])].map((w) => exact(w, 1)[0]).filter((h) => h?.lang === "en" && (h.uz.length || h.ru.length)).slice(0, 6).map((h) => `${h.word}: ${h.uz.slice(0, 3).join(", ")} | ${h.ru.slice(0, 3).join(", ")}`);
const cookie = { httpOnly: true, sameSite: "strict", path: "/api/tutor", maxAge: 86_400, secure: process.env.NODE_ENV === "production" && (process.env.WONDERS_HTTPS === "1" || !!process.env.VERCEL) } as const;

/** Messages to Claude and Gemini are counted. */
const allowed = daily(PER_PERSON, PER_DAY);

export async function POST(request: Request) {
  if (foreign(request)) return Response.json({ error: "origin" }, { status: 403 });
  const body = await request.json().catch(() => null), message = body?.message;
  if (typeof message !== "string" || message.length > MAX_MESSAGE) return Response.json({ error: "message" }, { status: 400 });
  const jar = await cookies(), lang = jar.get("lang")?.value, locale: Locale = lang === "ru" || lang === "en" ? lang : "uz";
  // The page sends what was said before, because the next request may reach another copy of the server: "nega?" is about it.
  const past: Turn[] = (Array.isArray(body.past) ? body.past : []).filter((x: Turn | null) => typeof x?.me === "string" && !!x.me.trim() && typeof x.you === "string").slice(-6).map((x: Turn) => ({ me: x.me.slice(0, 600), you: x.you.slice(0, 900) })), before = past.slice(-4).map((x) => x.me.slice(0, 300));
  const recent: Saved[] = (Array.isArray(body.recent) ? body.recent : []).filter((w: unknown): w is string => typeof w === "string" && !!w && w.length <= 60).slice(0, 20).map(brief), spoken = body.spoken === true;

  const claude = message.trim() ? connected() : null; let id = jar.get("talk")?.value ?? "", talk = talks.get(id);
  if (talk?.busy) return Response.json({ error: "busy" }, { status: 409 });
  const google = !claude && googleReady("answer"), may = (claude || google) && allowed(visitor(request));
  if (claude && may && !talk) { id = crypto.randomUUID(); jar.set("talk", id, cookie); }

  const text = new TextEncoder(), stop = new AbortController();
  return new Response(new ReadableStream({
    async start(out) {
      let spoke = false; const send = (line: Answer) => { if (line.type === "text" && locale !== "ru") line = { ...line, heard: heard(line.text) }; try { out.enqueue(text.encode(`${JSON.stringify(line)}\n`)); } catch { /* the visitor has left */ } };
      const mine = reply(message, locale, Math.random, recent, before);
      const quizzed = mine.blocks.some((b) => b.kind === "quiz"); // "ha" after "Mashq qilamizmi?" opens the quiz, after anything else it is a word of the talk
      const own = async (why?: Stopped["why"] | "day", code?: string) => {
        send({ type: "engine", engine: "own", why, code }); let away = false;
        const soon = AbortSignal.any([stop.signal, AbortSignal.timeout(7000)]), search = mine.lost && message.trim().split(/\s+/).length > 1;
        const fact = quick(message, locale) ?? (search ? await wiki(message, locale, soon).catch(() => { away = true; return null; }) : null) ?? (search && !away && locale !== "en" && mine.keys?.length ? await easy(mine.keys, locale, soon).catch(() => null) : null);
        const other = fact || !mine.lost ? mine : unanswered(message, locale, mine, away);
        if (fact) { send({ type: "block", block: { kind: "text", text: fact.text, ...(locale === "ru" ? {} : { heard: heard(fact.text) }) } }); if (fact.link) send({ type: "block", block: { kind: "link", ...fact.link } }); } else other.blocks.forEach((block) => send({ type: "block", block }));
        send({ type: "next", items: fact ? onwards(locale) : other.next });
      };
      if (google && may && (!mine.sure || (mine.talk && !(quizzed && /mashq|test|quiz|sina|тест|упражн|провер|exercise|practi/i.test(past.at(-1)?.you ?? "")) && (past.length > 0 || message.trim().split(/\s+/).length > 2)))) { // a bare "Salom" is answered at once; in a talk that goes on everything is about what was said before
        const site = mine.lost || mine.talk ? "" : mine.blocks.flatMap((b) => (b.kind === "text" ? [b.text] : [])).join("\n").slice(0, 900); let all = "";
        try {
          send({ type: "engine", engine: "google" });
          for await (const part of answer(message, past, { words: known(message), site, spoken }, locale, AbortSignal.any([stop.signal, AbortSignal.timeout(60_000)]))) { all += part; spoke = true; send({ type: "delta", id: "g", text: part }); }
          send({ type: "text", id: "g", text: all });
          if (!mine.lost && !mine.talk) mine.blocks.filter((b) => b.kind === "cards" || b.kind === "link").forEach((block) => send({ type: "block", block }));
          send({ type: "next", items: onwards(locale) });
        } catch (e) { const code = e instanceof Refused ? String(e.status) : (e as Error).message === "silent" ? "silent" : "broken"; console.error("tutor:", (e as Error).message); if (spoke) send({ type: "engine", engine: "google", why: "failed", code }); else await own("failed", code); } // the code tells whoever looks into it why Gemini did not answer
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
  if (talk) { talks.delete(id); await close(talk.session); }
  jar.delete({ name: "talk", path: "/api/tutor" }); return new Response(null, { status: 204 });
}
