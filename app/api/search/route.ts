import { answer } from "@/lib/dictionary";
import { KEPT } from "@/lib/kept";
import { LANGS } from "@/lib/text";
/** `lang` is the language to look in, `ui` the reader's own. */
export function GET(request: Request) {
  const asked = new URL(request.url).searchParams, lang = (name: string) => LANGS.find((l) => l === asked.get(name));
  return Response.json(answer((asked.get("q") ?? "").slice(0, 80), lang("lang"), lang("ui") ?? "uz"), { headers: KEPT });
}
