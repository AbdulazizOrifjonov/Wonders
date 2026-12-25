import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { mend, merge, read } from "../scripts/mend.ts";

test("the list of better translations is read whole, and a slip of the pen stops the build", () => {
  const { mends, forms } = read(readFileSync("data/mends.txt", "utf8")); assert.ok(mends.length > 150 && forms.length > 10);
  assert.ok(mends.every((m) => [...m.uz.add, ...m.ru.add].every((w) => (w.match(/\(/g)?.length ?? 0) === (w.match(/\)/g)?.length ?? 0) && !/[!|=]/.test(w)) && m.uz.add.every((w) => !/[а-яё]/i.test(w)) && m.ru.add.every((w) => !/[a-z]/i.test(w))));
  assert.throws(() => read("book kitob"), /mends/); assert.throws(() => read("a.noun = b |\na.noun = c |"), /twice/);
  assert.deepEqual(merge(["a", "b", "c"], { add: ["d", "b"], drop: ["a"] }), ["d", "b", "c"]); assert.deepEqual(merge(["a", "b"], { add: ["c"], drop: ["*"] }), ["c"]);
});
test("a better translation is put in once, with its spelling, its level and the lists that repeat it", () => {
  const dir = mkdtempSync(join(tmpdir(), "mend-")), file = join(dir, "a.db"), db = new DatabaseSync(file);
  try {
    db.exec(`CREATE TABLE entry (id INTEGER PRIMARY KEY, lang TEXT, word TEXT, key TEXT, pos TEXT, level TEXT, rank INTEGER, curated INTEGER, guess INTEGER, uz TEXT, ru TEXT, en TEXT, more BLOB); CREATE TABLE term (lang TEXT, key TEXT, n INTEGER, rank INTEGER, entry_id INTEGER, PRIMARY KEY (lang, key, n, rank, entry_id)) WITHOUT ROWID;
      CREATE TABLE book (name TEXT PRIMARY KEY, value BLOB); CREATE TABLE form (key TEXT, base TEXT); CREATE TABLE level_word (level TEXT, place INTEGER, word TEXT, uz TEXT, ru TEXT); CREATE TABLE near (key TEXT PRIMARY KEY, word TEXT);
      INSERT INTO entry VALUES (1, 'en', 'maths', 'maths', 'noun', 'A1', 1, 0, 1, 'matemalika' || char(10) || 'hisob', '', '', NULL); INSERT INTO term VALUES ('uz', 'matemalika', 0, 1, 1), ('uz', 'hisob', 101, 1, 1); INSERT INTO near VALUES ('matemalika', 'matemalika'); INSERT INTO level_word VALUES ('A1', 1, 'maths', '["matemalika"]', '[]'); INSERT INTO form VALUES ('is', 'i'), ('is', 'be');`); db.close();
    const list = "is > be\nmaths.noun A2 = matematika, !matemalika | математика\nnosuch.noun = a |"; assert.deepEqual(mend(file, list), { done: 1, missing: ["nosuch.noun"] }); assert.deepEqual(mend(file, list), { done: 0, missing: [] });
    const now = new DatabaseSync(file, { readOnly: true }), all = (sql: string) => now.prepare(sql).all().map((r) => Object.values(r));
    assert.deepEqual(all("SELECT level, rank, guess, uz, ru FROM entry"), [["A2", 3, 0, "matematika\nhisob", "математика"]]); assert.deepEqual(all("SELECT lang, key, n FROM term ORDER BY lang, n"), [["ru", "математика", 0], ["uz", "matematika", 0], ["uz", "hisob", 101]]);
    assert.deepEqual(all("SELECT key FROM near ORDER BY key"), [["hisob"], ["matematika"], ["maths"], ["математика"]]); assert.deepEqual(all("SELECT base FROM form"), [["be"]]); now.close();
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 9, retryDelay: 100 }); }
});
