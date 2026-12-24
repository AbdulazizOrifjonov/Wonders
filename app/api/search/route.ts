import { answer } from "@/lib/dictionary";
import { LANGS } from "@/lib/text";
export function GET(request: Request) {
  const asked = new URL(request.url).searchParams, only = LANGS.find((l) => l === asked.get("lang"));
  const reader = LANGS.find((l) => l === request.headers.get("cookie")?.match(/(?:^|;\s*)lang=(\w+)/)?.[1]) ?? "uz";
  return Response.json(answer((asked.get("q") ?? "").slice(0, 80), only, reader));
}
