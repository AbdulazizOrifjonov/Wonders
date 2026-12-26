// What the device answers by itself when the internet is away: the same addresses and the same answers as in app/api, out of the dictionary
// that lies on the device (lib/pocket.ts). It runs in a worker (lib/offline.worker.ts). Null: this needs the internet.
import { cleanCount, cleanLevel } from "./arena.ts";
import { check } from "./check.ts";
import { answer, brief, everydayWords, heard, levelWords, pageOf } from "./dictionary.ts";
import { draw } from "./draw.ts";
import { quick } from "./facts.ts";
import { gloss } from "./gloss.ts";
import { LEVELS } from "./practice.ts";
import { rough } from "./rough.ts";
import { MAX_SCAN, scan } from "./scan.ts";
import { END, MAX_TEXT } from "./target.ts";
import { LANGS, type Lang } from "./text.ts";
import { MAX_MESSAGE, reply, unanswered, type Block } from "./tutor.ts";

export type Said = { text: string; type: string };
const json = (x: unknown): Said => ({ text: JSON.stringify(x), type: "application/json" }), list = (x: unknown): string[] => (Array.isArray(x) ? x.filter((w): w is string => typeof w === "string" && !!w) : []);

/** The teacher without the AI: rules, words, quizzes, sums and the correction of a sentence all live in lib/tutor.ts. */
function teacher(body: { message?: unknown; past?: unknown; recent?: unknown }, l: Lang): Said | null {
  const message = typeof body.message === "string" ? body.message.slice(0, MAX_MESSAGE) : ""; if (!message.trim()) return null;
  const before = (Array.isArray(body.past) ? body.past : []).filter((x) => typeof x?.me === "string").slice(-4).map((x) => x.me.slice(0, 300)), mine = reply(message, l, Math.random, list(body.recent).slice(0, 20).map(brief), before);
  const fact = quick(message, l), other = fact || !mine.lost ? mine : unanswered(message, l, mine, "offline"), blocks: Block[] = fact ? [{ kind: "text", text: fact.text }] : other.blocks;
  const lines = [{ type: "engine", engine: "own" }, ...blocks.map((block) => ({ type: "block", block: block.kind === "text" && l !== "ru" ? { ...block, heard: heard(block.text) } : block })), { type: "next", items: other.next }, { type: "done" }];
  return { text: `${lines.map((x) => JSON.stringify(x)).join("\n")}\n`, type: "application/x-ndjson" };
}

/** `address` is what the page asks for, `sent` the text it sends with it, `l` the language of the page. */
export function offline(address: string, sent: string | null, l: Lang): Said | null {
  const { pathname, searchParams: asked } = new URL(address, "https://device"), [, , what, which] = pathname.split("/"), lang = (name: string) => LANGS.find((x) => x === asked.get(name));
  let body: Record<string, unknown> = {}; if (sent) try { body = JSON.parse(sent) ?? {}; } catch { return null; }
  const text = typeof body.text === "string" ? body.text : "";
  switch (what) {
    case "search": return json(answer((asked.get("q") ?? "").slice(0, 80), lang("lang"), lang("ui") ?? "uz"));
    case "word": { const word = (asked.get("w") ?? "").slice(0, 120), of = lang("of"), page = pageOf(word, of === "en" ? undefined : of), whole = page && "go" in page ? pageOf(page.go, "en") : page; return whole && json(whole); } // a word that is not here may still be on the server
    case "words": return json(list(body.words).slice(0, 1000).map(brief));
    case "quick": return { text: everydayWords(which === "en"), type: "text/plain" };
    case "level": { const level = LEVELS.find((x) => x === which); return level ? json(levelWords(level).map((w) => [w.word, w.uz[0] ?? "", w.ru[0] ?? ""])) : null; }
    case "gloss": return text ? json(gloss(text.slice(0, MAX_TEXT))) : null;
    case "scan": return text ? json(scan(text.slice(0, MAX_SCAN))) : null;
    case "essay": return text.trim() ? json({ own: check(text, LANGS.find((x) => x === body.locale) ?? l) }) : null;
    case "translate": { const to = LANGS.find((x) => x === body.to), said = text && to ? rough(text.slice(0, MAX_TEXT), to) : null; return said ? { text: said + END, type: "text/plain" } : null; }
    case "tutor": return teacher(body, l);
    case "battle": return body.do === "bot" ? json(draw((level) => levelWords(level, 300), cleanLevel(body.level), cleanCount(body.count))) : null; // a game with an AI player is played on the device alone, with a person never
    default: return null;
  }
}
