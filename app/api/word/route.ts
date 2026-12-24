import { pageOf } from "@/lib/dictionary";
import { KEPT } from "@/lib/kept";
import { LANGS } from "@/lib/text";
/** The page of a word as data, for components/WordHost.tsx. */
export function GET(request: Request) {
  const asked = new URL(request.url).searchParams, word = (asked.get("w") ?? "").slice(0, 120), of = LANGS.find((l) => l === asked.get("of") && l !== "en"), page = pageOf(word, of);
  return Response.json(page && "go" in page ? pageOf(page.go, "en") : page, { headers: KEPT });
}
