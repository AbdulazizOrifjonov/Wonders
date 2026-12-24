import { aloud } from "@/lib/aloud";
import { MOODS } from "@/lib/mood";
import { isWho } from "@/lib/readers";
import { LANGS } from "@/lib/text";

const near = (x: string | null, low: number, high: number, usual: number) => { const n = Number(x ?? usual); return Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : usual; };
/** One piece of text as sound: /api/voice?who=madina&lang=uz&text=Salom. The header says when each word begins. */
export async function GET(request: Request) {
  const from = request.headers.get("sec-fetch-site"); if (from && from !== "same-origin" && from !== "none") return new Response(null, { status: 403 }); // other sites must not use this one as a free voice
  const asked = new URL(request.url).searchParams, who = asked.get("who"), lang = LANGS.find((l) => l === asked.get("lang")), text = (asked.get("text") ?? "").replace(/\s+/g, " ").trim();
  if (!isWho(who) || !lang || !/[\p{L}\d]/u.test(text) || text.length > 400) return new Response(null, { status: 400 });
  try {
    const { audio, marks, google } = await aloud({ who, lang, text, mood: MOODS.find((m) => m === asked.get("mood")), rate: Math.round(near(asked.get("rate"), 0.4, 1.8, 1) * 20) / 20, pitch: Math.round(near(asked.get("pitch"), -15, 15, 0)) });
    return new Response(audio, { headers: { "Content-Type": google ? "audio/wav" : "audio/mpeg", "X-Marks": JSON.stringify(marks), ...(google ? { "X-Shift": "1" } : {}), "Cache-Control": lang === "uz" ? "private, max-age=60" : "private, max-age=2592000, immutable" } }); // Uzbek may get another voice as soon as the owner adds a key; the server keeps its own copies
  } catch (e) { console.error("voice:", (e as Error).message); return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
