// Writes data/sounds.tsv: every word of the levels A1 to C2 with the ways it is said. lib/mixed.ts reads it to recognise
// English words inside Uzbek and Russian speech. Run it again after the dictionary has been rebuilt: npm run sounds
import { writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { entries } from "../lib/dictionary.ts";
const db = new DatabaseSync(process.env.WONDERS_DB ?? "data/wonders.db", { readOnly: true }), all = new Map<string, Set<string>>();
for (const { word } of db.prepare("SELECT word FROM entry WHERE level IS NOT NULL GROUP BY word ORDER BY min(level), min(id)").all() as { word: string }[]) all.set(word, new Set(entries(word, "en").filter((e) => e.level && e.word === word).flatMap((e) => Object.values(e.ipa).map((x) => x.replace(/[/\t\n]/g, "")))));
const lines = [...all].filter(([w, ways]) => ways.size && /^[a-z'-]{3,}$/i.test(w)).map(([w, ways]) => [w, ...ways].join("\t")); writeFileSync("data/sounds.tsv", `${lines.join("\n")}\n`); console.log(lines.length, "words");
