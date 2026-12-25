import { ESSAY_WORDS } from "@/content/readings";
import { MAX_ESSAY, sentences, wordCount } from "@/lib/essay";
import { assess, googleReady } from "@/lib/google";
import { daily, foreign, visitor } from "@/lib/limit";
import { END } from "@/lib/target";
import { LANGS } from "@/lib/text";
import { correct } from "@/lib/tutor";

/** Essays are counted apart from translations and from messages to the teacher. */
const allowed = daily(12, 150), HEAD = { "Cache-Control": "no-store" };
const no = (status: number, error: string) => Response.json({ error }, { status, headers: HEAD });

/** A mark and corrections as plain text, piece by piece. When the AI has no answer, the site's own check comes instead: { own: [...] }. */
export async function POST(request: Request) {
  if (foreign(request)) return no(403, "origin");
  const body = await request.json().catch(() => null), text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX_ESSAY) : "", level = (Object.keys(ESSAY_WORDS) as (keyof typeof ESSAY_WORDS)[]).find((l) => l === body?.level), l = LANGS.find((x) => x === body?.locale), topic = typeof body?.topic === "string" ? body.topic.slice(0, 200) : "";
  const words = (Array.isArray(body?.words) ? body.words : []).filter((w: unknown): w is string => typeof w === "string" && /^[A-Za-z' -]{1,40}$/.test(w)).slice(0, 25);
  if (!level || !l || wordCount(text) < 5) return no(400, "text");
  const own = () => { const at = { uz: 0, ru: 1, en: 2 }[l]; return Response.json({ own: sentences(text).slice(0, 40).flatMap((was) => { const { right, notes } = correct(was); return notes.length ? [{ was, now: right, note: notes[0][at] }] : []; }).slice(0, 6) }, { headers: HEAD }); };
  if (!googleReady("answer") || !allowed(visitor(request))) return own();
  const stop = new AbortController(), parts = assess(text, { level, topic, words }, l, AbortSignal.any([stop.signal, request.signal, AbortSignal.timeout(60_000)])), bytes = new TextEncoder();
  let first: IteratorResult<string>;
  try { first = await parts.next(); } catch (e) { console.error("essay:", (e as Error).message); return own(); }
  return new Response(new ReadableStream({
    async start(out) { try { if (!first.done) out.enqueue(bytes.encode(first.value)); for await (const part of parts) out.enqueue(bytes.encode(part)); out.enqueue(bytes.encode(END)); out.close(); } catch (e) { console.error("essay:", (e as Error).message); try { out.error(e); } catch { /* the visitor has left */ } } },
    cancel() { stop.abort(); },
  }), { headers: { ...HEAD, "Content-Type": "text/plain; charset=utf-8", "X-Accel-Buffering": "no" } });
}
