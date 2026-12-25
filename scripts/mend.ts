// Puts data/mends.txt into the finished dictionary: better translations, levels and dictionary forms. scripts/pack.ts does it right after unpacking,
// so the site and the copy for the time without internet both have them. A second time with the same list does nothing.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { HEAD, NAME, UNSURE } from "../lib/rows.ts";
import { norm } from "../lib/text.ts";

export const MENDS = "data/mends.txt", LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
type Side = { add: string[]; drop: string[] };
export type Mend = { word: string; pos: string; level?: string | null; uz: Side; ru: Side };
const side = (text = ""): Side => { const all = text.split(/,(?![^(]*\))/).map((w) => w.trim()).filter(Boolean); return { add: all.filter((w) => !w.startsWith("!")), drop: all.filter((w) => w.startsWith("!")).map((w) => w.slice(1)) }; };
/** Reads the list; a line that nobody can read stops the build, so a slip of the pen never goes unnoticed. */
export function read(text: string): { mends: Mend[]; forms: [string, string[]][] } {
  const mends: Mend[] = [], forms: [string, string[]][] = [], seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("#")) continue;
    const form = /^([^=>]+) > (.+)$/.exec(line); if (form) { forms.push([norm(form[1]), form[2].split(",").map(norm)]); continue; }
    const m = /^(.+)\.([a-z]+)(?: ([ABC][12]|0))? = ([^|]*)\|([^|]*)$/.exec(line); if (!m) throw new Error(`mends: ${line}`);
    const [, word, pos, level, uz, ru] = m; if (seen.has(`${word}.${pos}`)) throw new Error(`mends: ${word} (${pos}) twice`); seen.add(`${word}.${pos}`);
    mends.push({ word, pos, level: level === "0" ? null : level, uz: side(uz), ru: side(ru) });
  }
  return { mends, forms };
}
/** What is written stands first, then what was there before, without the words that were taken away. */
export const merge = (old: string[], { add, drop }: Side) => { const no = new Set([...add, ...drop].map(norm)); return drop.includes("*") ? add : [...add, ...old.filter((w) => !no.has(norm(w)))]; };

export function mend(file: string, text = readFileSync(MENDS, "utf8")): { done: number; missing: string[] } {
  const db = new DatabaseSync(file), mark = createHash("sha256").update(text).digest("hex").slice(0, 16), was = db.prepare("SELECT value FROM book WHERE name = 'mends'").get() as { value: Uint8Array } | undefined;
  if (was && Buffer.from(was.value).toString() === mark) { db.close(); return { done: 0, missing: [] }; }
  const { mends, forms } = read(text), missing: string[] = []; let done = 0; db.exec("BEGIN");
  const terms = db.prepare("SELECT n FROM term WHERE lang = ? AND key = ? AND entry_id = ?"), cut = db.prepare("DELETE FROM term WHERE lang = ? AND key = ? AND entry_id = ?"), put = db.prepare("INSERT OR IGNORE INTO term VALUES (?, ?, ?, ?, ?)");
  const nobody = db.prepare("SELECT 1 FROM term WHERE lang = ? AND key = ? LIMIT 1"), near = db.prepare("INSERT OR IGNORE INTO near VALUES (?, ?)"), far = db.prepare("DELETE FROM near WHERE key = ?"), levels = new Set<string>();
  for (const m of mends) {
    const key = norm(m.word), all = db.prepare("SELECT id, word, level, rank, curated, guess, uz, ru FROM entry WHERE lang = 'en' AND key = ? AND pos = ? ORDER BY rank, id").all(key, m.pos) as { id: number; word: string; level: string | null; rank: number; curated: number; guess: number; uz: string; ru: string }[];
    const row = all[0]; if (!row) { missing.push(`${m.word}.${m.pos}`); continue; }
    const level = m.level === undefined ? row.level : m.level, rank = m.level === undefined ? row.rank : level ? 2 * LEVELS.indexOf(level) + Number(!row.curated) : HEAD + 1 + Number(!row.curated), next = { uz: "", ru: "" }; let guess = row.guess;
    for (const l of ["uz", "ru"] as const) {
      const old = row[l] ? row[l].split("\n") : [], list = merge(old, m[l]), unsure = new Map(old.map((w) => [norm(w), ((terms.get(l, norm(w), row.id) as { n: number } | undefined)?.n ?? 0) >= UNSURE]));
      for (const w of old) cut.run(l, norm(w), row.id); list.forEach((w, n) => put.run(l, norm(w), n + (unsure.get(norm(w)) ? UNSURE : 0), rank, row.id));
      for (const w of m[l].drop) if (!nobody.get(l, norm(w))) far.run(norm(w)); if (level && rank < NAME) for (const w of list.slice(0, 3)) near.run(norm(w), w);
      if (m[l].add.length) guess &= l === "uz" ? ~1 : ~2; next[l] = list.join("\n");
    }
    db.prepare("UPDATE entry SET level = ?, rank = ?, guess = ?, uz = ?, ru = ? WHERE id = ?").run(level, rank, guess, next.uz, next.ru, row.id); if (level) near.run(key, row.word); levels.add(key); done++;
  }
  // The lists of the levels carry their own copy of the first entry of a word.
  for (const key of levels) for (const r of db.prepare("SELECT word, level, uz, ru FROM entry WHERE lang = 'en' AND key = ? AND level IS NOT NULL ORDER BY id DESC").all(key) as { word: string; level: string; uz: string; ru: string }[])
    db.prepare("UPDATE level_word SET uz = ?, ru = ? WHERE level = ? AND word = ?").run(JSON.stringify(r.uz ? r.uz.split("\n") : []), JSON.stringify(r.ru ? r.ru.split("\n") : []), r.level, r.word);
  for (const [form, bases] of forms) { db.prepare("DELETE FROM form WHERE key = ?").run(form); for (const b of bases) db.prepare("INSERT INTO form VALUES (?, ?)").run(form, b); }
  db.prepare("INSERT OR REPLACE INTO book VALUES ('mends', ?)").run(Buffer.from(mark)); db.exec("COMMIT"); db.close(); return { done, missing };
}
if (import.meta.main) { const began = performance.now(), { done, missing } = mend(process.argv[2] ?? process.env.WONDERS_DB ?? "data/wonders.db"); console.log(`Tarjimalar tuzatildi: ${done} ta (${((performance.now() - began) / 1000).toFixed(1)} s).${missing.length ? ` Lug'atda yo'q: ${missing.join(", ")}` : ""}`); }
