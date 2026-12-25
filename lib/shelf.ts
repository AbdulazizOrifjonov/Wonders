// The big dictionary of the server: data/wonders.db, made by scripts/build_dictionary.py.
import path from "node:path";
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { inflateRawSync } from "node:zlib";
import { FAR, HEAD, NAME, UNSURE, type More, type Raw, type Row, type Shelf } from "./rows.ts";
import type { Lang } from "./text.ts";

let db: DatabaseSync | undefined, book: Uint8Array | undefined;
const open = () => (db ??= new DatabaseSync(process.env.WONDERS_DB ?? path.join(process.cwd(), "data", "wonders.db"), { readOnly: true }));
/** Sound, meanings and synonyms are kept small in the database: scripts/build_dictionary.py deflates them with a list of usual phrases. */
function unpack(more: Uint8Array | null): More {
  if (!more) return {};
  book ??= (open().prepare("SELECT value FROM book WHERE name = 'phrases'").get() as { value: Uint8Array }).value;
  return JSON.parse(inflateRawSync(more, book.length ? { dictionary: book } : {}).toString("utf8"));
}
const ready = new Map<string, StatementSync>();
const ask = (sql: string) => { let s = ready.get(sql); if (!s) ready.set(sql, s = open().prepare(sql)); return s; };
const all = <T extends Row>(sql: string, ...of: (string | number)[]): T[] => (ask(sql).all(...of) as unknown as (Omit<T, "more"> & { more: Uint8Array | null })[]).map((r) => ({ ...r, more: () => unpack(r.more) }) as unknown as T);

const WORDS = `AND rank <> ${HEAD} AND rank < ${FAR}`; // entries with an English headword
// Sorting needs only the index; the long entries are opened for the few rows that are shown.
const FIND = (lang: Lang, where: string, only = "") => lang === "en"
  ? `SELECT e.*, e.lang AS head, e.key AS at, e.rank AS place, 0 AS n, 'en' AS found FROM (SELECT id FROM entry WHERE lang = ? AND ${where} ${only} ORDER BY rank, length(key), key, id LIMIT ?) best JOIN entry e ON e.id = best.id ORDER BY e.rank, length(e.key), e.key, e.id`
  : `SELECT e.*, e.lang AS head, best.key AS at, best.rank AS place, best.n, best.lang AS found FROM (SELECT * FROM term WHERE lang = ? AND ${where} ${only} ORDER BY rank >= ${FAR}, n >= ${UNSURE}, n > 0, rank, length(key), key, entry_id LIMIT ?) best JOIN entry e ON e.id = best.entry_id ORDER BY best.rank >= ${FAR}, best.n >= ${UNSURE}, best.n > 0, best.rank, length(best.key), best.key, e.id`;
const SURE = (lang: Lang) => (lang === "en" ? `entry WHERE lang = ? AND rank < ${NAME}` : `term WHERE lang = ? AND rank < ${NAME} AND n < ${UNSURE}`);

export const same: Shelf["same"] = (lang, key, most, words) => all<Raw>(FIND(lang, "key = ?", words ? WORDS : ""), lang, key, most);
export const begins: Shelf["begins"] = (lang, start, most) => all<Raw>(FIND(lang, "key > ? AND key < ?"), lang, start, start + "\u{10ffff}", most);
export const under: Shelf["under"] = (lang, key) => all("SELECT *, lang AS head FROM entry WHERE lang = ? AND key = ? ORDER BY level IS NULL, level, curated DESC, id", lang, key);
export const basesOf: Shelf["basesOf"] = (key) => (ask("SELECT base FROM form WHERE key = ? LIMIT 5").all(key) as { base: string }[]).map((r) => r.base);
export const near: Shelf["near"] = () => ask("SELECT key, word FROM near").all() as { key: string; word: string }[];
export const learners: Shelf["learners"] = () => all("SELECT *, lang AS head FROM entry WHERE lang = 'en' AND level IS NOT NULL ORDER BY rank, length(key), key, id");
export const curated: Shelf["curated"] = () => (ask("SELECT DISTINCT key FROM entry WHERE curated = 1 ORDER BY key").all() as { key: string }[]).map((r) => r.key);
export const levelled: Shelf["levelled"] = (level, limit) => (ask("SELECT word, uz, ru FROM level_word WHERE level = ? ORDER BY place LIMIT ?").all(level, limit) as { word: string; uz: string; ru: string }[]).map((r) => ({ word: r.word, uz: JSON.parse(r.uz), ru: JSON.parse(r.ru) }));
export const sure: Shelf["sure"] = (lang, key) => !!ask(`SELECT 1 FROM ${SURE(lang)} AND key = ? LIMIT 1`).get(lang, key);
export const sureWords: Shelf["sureWords"] = (lang) => (ask(`SELECT DISTINCT key FROM ${SURE(lang)}`).all(lang) as { key: string }[]).map((r) => r.key);
