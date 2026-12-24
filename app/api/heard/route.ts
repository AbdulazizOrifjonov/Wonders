import { earReady, hasEar, Late, wakeEar, write } from "@/lib/ear";
import { googleReady, hear } from "@/lib/google";
import { daily, visitor } from "@/lib/limit";
import { known, tidy, typed } from "@/lib/mixed";
import { LANGS } from "@/lib/text";

const LONGEST = 1_300_000, foreign = (r: Request) => { const from = r.headers.get("origin"); try { return !!from && new URL(from).host !== r.headers.get("host"); } catch { return true; } }; // 40 seconds of sound
const TERMS = ["Present Simple", "Present Continuous", "Present Perfect", "Past Simple", "Past Continuous", "Past Perfect", "Future Simple", "Future Perfect", "Wonders", "IELTS", "TOEFL", "CEFR", "fleshkarta", "tarjima", "so'z", "gap", "qoida", "zamon", "foiz"];
const allowed = daily(300, 3000); // phrases a day sent to Google
const wav = (x: Int16Array) => { const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + x.byteLength, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(16_000, 24); h.writeUInt32LE(32_000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(x.byteLength, 40); return new Uint8Array(Buffer.concat([h, Buffer.from(x.buffer)])); };
/** Whether the site itself can turn sound into text. If not, the browser does it. The ear wakes up here, before anybody speaks. */
export const GET = () => { const own = hasEar(); if (own) wakeEar(); return Response.json({ ear: own || googleReady("hear"), ready: earReady() }, { headers: { "Cache-Control": "no-store" } }); };
/** Sound (audio/pcm: 16-bit numbers, 16 000 a second) or the raw words of the browser (JSON) come in, a well typed text goes out. */
export async function POST(request: Request) {
  if (foreign(request)) return new Response(null, { status: 403 });
  const type = (request.headers.get("content-type") ?? "").split(";")[0], asked = new URL(request.url).searchParams, lang = LANGS.find((l) => l === asked.get("lang")) ?? "uz", whole = asked.get("whole") !== "0";
  if (type === "audio/pcm") {
    const own = hasEar(); if (!own && !googleReady("hear")) return Response.json({ error: "off" }, { status: 503 });
    if (Number(request.headers.get("content-length") ?? 0) > LONGEST) return new Response(null, { status: 413 });
    const body = await request.arrayBuffer(); if (body.byteLength < 3200 || body.byteLength > LONGEST || body.byteLength % 2) return new Response(null, { status: 400 });
    const sound = new Int16Array(body), draft = asked.get("draft") === "1"; if (draft && !(own && earReady())) { if (own) wakeEar(); return new Response(null, { status: 204 }); }
    if (own) try { return Response.json({ text: tidy(await write(sound, known, draft ? (asked.get("who") ?? "") : null, request.signal), whole, { middle: asked.get("middle") === "1", on: asked.get("on") === "1" }) }); } catch (e) { if (e instanceof Late) return new Response(null, { status: 204 }); console.error("hearing:", (e as Error).message); }
    if (googleReady("hear") && !draft && allowed(visitor(request))) try { const text = await hear(wav(sound), "audio/wav", TERMS, AbortSignal.any([request.signal, AbortSignal.timeout(25_000)])); return Response.json({ text: whole ? text : text.replace(/[.!…]+$/, "") }); } catch (e) { console.error("hearing:", (e as Error).message); }
    return Response.json({ error: "failed" }, { status: 502 });
  }
  const body = await request.json().catch(() => null), text = body?.text; if (typeof text !== "string" || text.length > 3000) return new Response(null, { status: 400 });
  return Response.json({ text: typed(text, lang, whole) });
}
