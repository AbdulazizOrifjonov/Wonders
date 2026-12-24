// Writes data/sounds.tsv: every word of the levels A1 to C2 with the ways it is said. lib/mixed.ts reads it to recognise
// English words inside Uzbek and Russian speech. Run it again after the dictionary has been rebuilt: npm run sounds
import { writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("data/wonders.db", { readOnly: true }), all = new Map<string, Set<string>>();
for (const r of db.prepare("SELECT word, ipa FROM entry WHERE level IS NOT NULL ORDER BY level, id").all() as { word: string; ipa: string }[]) { const ways = all.get(r.word) ?? new Set<string>(); for (const x of Object.values(JSON.parse(r.ipa) as Record<string, string>)) ways.add(x.replace(/[/\t\n]/g, "")); all.set(r.word, ways); }
const lines = [...all].filter(([w, ways]) => ways.size && /^[a-z'-]{3,}$/i.test(w)).map(([w, ways]) => [w, ...ways].join("\t")); writeFileSync("data/sounds.tsv", `${lines.join("\n")}\n`); console.log(lines.length, "words");
