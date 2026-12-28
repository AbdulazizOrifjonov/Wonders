// Counts the words of the dictionary for the admin panel (components/Stock.tsx) and writes lib/words.json. It reads the whole dictionary, so it does so only when that has changed.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { NAME, UNSURE } from "../lib/rows.ts";

const OUT = "lib/words.json";
/** What the numbers were counted from: the dictionary and its corrections. */
export const source = () => createHash("sha256").update(JSON.parse(readFileSync("data/db/wonders.json", "utf8")).sha256).update(readFileSync("data/mends.txt", "utf8").replaceAll("\r\n", "\n")).digest("hex").slice(0, 16);
/** Everyday words that show what is meant by "one word in three languages". */
const SHOW = ["hello:noun", "book", "water", "friend", "house", "school", "mother", "bread", "beautiful", "read", "tomorrow", "city"];

if (process.argv[1]?.endsWith("count.ts")) {
  const of = source(); if (existsSync(OUT) && JSON.parse(readFileSync(OUT, "utf8")).of === of) { console.log("So'zlar soni joyida."); process.exit(0); }
  const db = new DatabaseSync("data/wonders.db", { readOnly: true }), one = (sql: string) => db.prepare(sql).get() as Record<string, number>, full = "uz <> '' AND ru <> ''";
  // names of people and places stand apart: rank NAME and above
  const en = one(`SELECT count(DISTINCT CASE WHEN rank < ${NAME} THEN key END) words, count(DISTINCT CASE WHEN rank >= ${NAME} THEN key END) names, count(DISTINCT CASE WHEN rank < ${NAME} AND ${full} THEN key END) three, count(DISTINCT CASE WHEN rank < ${NAME} AND ${full} AND guess = 0 THEN key END) sure FROM entry WHERE lang = 'en'`);
  const other = (lang: string) => one(`SELECT count(DISTINCT CASE WHEN rank < ${NAME} THEN key END) words, count(DISTINCT CASE WHEN rank < ${NAME} AND n < ${UNSURE} THEN key END) sure FROM term WHERE lang = '${lang}'`);
  const levels = Object.fromEntries((db.prepare("SELECT level, count(DISTINCT key) n FROM entry WHERE lang = 'en' AND level IS NOT NULL GROUP BY level ORDER BY level").all() as { level: string; n: number }[]).map((r) => [r.level, r.n]));
  const show = SHOW.map((x) => { const [w, pos = ""] = x.split(":"), r = db.prepare(`SELECT word, uz, ru FROM entry WHERE lang = 'en' AND key = ? AND ${full} ORDER BY pos = ? DESC, rank, id LIMIT 1`).get(w, pos) as { word: string; uz: string; ru: string }; return [r.uz.split("\n")[0], r.word, r.ru.split("\n")[0]]; });
  writeFileSync(OUT, `${JSON.stringify({ of, three: en.three, sure: en.sure, words: { uz: other("uz"), en: { words: en.words, names: en.names }, ru: other("ru") }, levels, show }, null, 1)}\n`); console.log("So'zlar sanaldi.");
}
