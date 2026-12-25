import { googleReady, Refused, translate } from "@/lib/google";
import { daily, foreign, visitor } from "@/lib/limit";
import { END, MAX_TEXT } from "@/lib/target";
import { LANGS } from "@/lib/text";

/** Pieces of text sent to Gemini are counted apart from the messages to the teacher. */
const allowed = daily(80, Number(process.env.TRANSLATE_DAILY) || 500);
const no = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** A whole text by its meaning, sent on piece by piece as plain text. An error before the first piece has a status of its own; the page then shows the words from the dictionary. */
export async function POST(request: Request) {
  if (foreign(request)) return no(403, "origin");
  const body = await request.json().catch(() => null), text = typeof body?.text === "string" ? body.text.trim() : "", to = LANGS.find((l) => l === body?.to);
  if (!text || text.length > MAX_TEXT || !to) return no(400, "text");
  if (!googleReady("answer")) return no(503, "off");
  if (!allowed(visitor(request))) return no(429, "day");
  const stop = new AbortController(), parts = translate(text, to, AbortSignal.any([stop.signal, request.signal, AbortSignal.timeout(60_000)])), bytes = new TextEncoder();
  let first: IteratorResult<string>;
  try { first = await parts.next(); } catch (e) { const code = e instanceof Refused ? String(e.status) : (e as Error).message === "silent" ? "silent" : "broken"; console.error("translate:", (e as Error).message); return no(503, code); }
  return new Response(new ReadableStream({
    async start(out) { try { if (!first.done) out.enqueue(bytes.encode(first.value)); for await (const part of parts) out.enqueue(bytes.encode(part)); out.enqueue(bytes.encode(END)); out.close(); } catch (e) { console.error("translate:", (e as Error).message); try { out.error(e); } catch { /* the visitor has left */ } } }, // half a translation is not passed off as a whole one
    cancel() { stop.abort(); },
  }), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
