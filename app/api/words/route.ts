import { brief } from "@/lib/dictionary";
/** Translations for words that the browser knows only by name. */
export async function POST(request: Request) {
  const words = (await request.json().catch(() => null))?.words;
  if (!Array.isArray(words) || words.length > 1000 || words.some((w) => typeof w !== "string" || w.length > 80)) return Response.json({ error: "words" }, { status: 400 });
  return Response.json(words.map(brief));
}
