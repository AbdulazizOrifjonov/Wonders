import { gloss } from "@/lib/gloss";
import { MAX_TEXT } from "@/lib/target";
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.text !== "string" || body.text.length > MAX_TEXT) return Response.json({ error: "text" }, { status: 400 });
  return Response.json(gloss(body.text));
}
