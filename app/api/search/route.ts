import { pieces, search, suggest } from "@/lib/dictionary";
import { LANGS } from "@/lib/text";
export function GET(request: Request) {
  const asked = new URL(request.url).searchParams, q = (asked.get("q") ?? "").slice(0, 80), only = LANGS.find((l) => l === asked.get("lang"));
  const reader = LANGS.find((l) => l === request.headers.get("cookie")?.match(/(?:^|;\s*)lang=(\w+)/)?.[1]) ?? "uz";
  const own = search(q, 30, only, reader), hits = own.length || !only ? own : search(q, 30, undefined, reader); // nothing in the chosen language: look in all of them
  const split = hits.length ? [] : pieces(q); // a phrase that is not in the dictionary: its words one by one
  return Response.json({ hits: hits.length ? hits : split, split: split.length > 0, near: hits.length || split.length || !q.trim() ? [] : suggest(q) });
}
