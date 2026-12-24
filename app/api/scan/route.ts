import { MAX_SCAN, scan } from "@/lib/scan";
/** Gets only the text: the picture itself never leaves the learner's device. */
export async function POST(request: Request) {
  const text = (await request.json().catch(() => null))?.text;
  if (typeof text !== "string" || text.length > MAX_SCAN) return Response.json({ error: "text" }, { status: 400 });
  return Response.json(scan(text));
}
