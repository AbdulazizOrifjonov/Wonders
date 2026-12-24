// A word that is not in the dictionary is looked for in two open projects that need no key: Wikidata (names and terms in three languages, CC0)
// and the English Wiktionary (meanings, CC BY-SA). The reader's own browser asks them, because they limit how often one address may ask, and
// on a server all readers would share one. Only the word itself is sent.
import { norm, queryLangs, uzToLatin, type Lang } from "./text.ts";

export type Far = { word: string; uz: string; ru: string; en: string; note: string; url: string; from: "Wikidata" | "Wiktionary" };
type Get = (url: string) => Promise<unknown>;
const get: Get = async (url) => { const res = await fetch(url, { signal: AbortSignal.timeout(7000) }); if (!res.ok) throw new Error(`${res.status}`); return res.json(); };
const wiki = (params: Record<string, string>) => `https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: "json", origin: "*", ...params })}`;

type Label = Partial<Record<Lang, { value: string }>>;
type Found = { search?: { id: string; match?: { text?: string } }[] };
type Things = { entities?: Record<string, { labels?: Label; descriptions?: Label }> };
async function wikidata(word: string, langs: Lang[], reader: Lang, ask: Get): Promise<Far[]> {
  const same = (text: string) => norm(uzToLatin(text)) === norm(uzToLatin(word)), ids = new Set<string>();
  const lists = await Promise.allSettled(langs.map((l) => ask(wiki({ action: "wbsearchentities", limit: "6", search: word, language: l, uselang: l })) as Promise<Found>));
  if (lists.every((l) => l.status === "rejected")) throw new Error("Wikidata cannot be reached");
  for (const list of lists.flatMap((l) => (l.status === "fulfilled" ? l.value : []))) for (const x of list.search ?? []) if (same(x.match?.text ?? "") && ids.size < 8) ids.add(x.id);
  if (!ids.size) return [];
  const { entities = {} } = await ask(wiki({ action: "wbgetentities", props: "labels|descriptions", languages: "uz|ru|en", ids: [...ids].join("|") })) as Things;
  return [...ids].flatMap((id): Far[] => {
    const e = entities[id], say = (l: Lang) => e?.labels?.[l]?.value ?? "", uz = say("uz"), ru = say("ru"), en = say("en");
    // A thing that has a name in one language only translates nothing; family names and article lists are of no use either.
    if ([uz, ru, en].filter(Boolean).length < 2 || /disambiguation|family name|surname|category|template/i.test(e?.descriptions?.en?.value ?? "")) return [];
    return [{ word, uz, ru, en, note: e?.descriptions?.[reader]?.value ?? e?.descriptions?.en?.value ?? "", url: `https://www.wikidata.org/wiki/${id}`, from: "Wikidata" }];
  }).slice(0, 4);
}

type Pages = Record<string, { partOfSpeech?: string; definitions?: { definition?: string }[] }[]>;
const plain = (html: string) => html.replace(/<(style|script)[\s\S]*?<\/\1>|<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
async function wiktionary(word: string, langs: Lang[], ask: Get): Promise<Far[]> {
  const page = await ask(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word)}`) as Pages;
  return langs.flatMap((l) => {
    const all = (Array.isArray(page?.[l]) ? page[l] : []).flatMap((p) => (p.definitions ?? []).map((d) => plain(d.definition ?? ""))).filter(Boolean);
    if (!all.length) return [];
    const far: Far = { word, uz: "", ru: "", en: "", note: all.slice(0, 3).join("; ").slice(0, 240), url: `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`, from: "Wiktionary" };
    return [{ ...far, [l]: word }];
  });
}

const kept = new Map<string, Far[]>();
/** What the open projects know about a word. Throws when neither could be reached. */
export async function far(query: string, reader: Lang, ask: Get = get): Promise<Far[]> {
  const word = query.trim().replace(/\s+/g, " "), langs = queryLangs(word), key = `${reader} ${word}`;
  if (norm(word).length < 2) return [];
  const old = kept.get(key); if (old) return old;
  const both = await Promise.allSettled([wikidata(word, langs, reader, ask), wiktionary(word.toLowerCase(), langs, ask)]);
  if (both[0].status === "rejected") throw both[0].reason; // Wiktionary answers "404" for a word it does not have
  const found = both.flatMap((x) => (x.status === "fulfilled" ? x.value : []));
  if (kept.size > 500) kept.clear();
  kept.set(key, found); return found;
}
