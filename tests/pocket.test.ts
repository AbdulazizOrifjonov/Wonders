import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { before, test } from "node:test";
import { pathToFileURL } from "node:url";
import type { Shelf } from "../lib/rows.ts";

// A small dictionary cut out of the big one is packed for the device. Both must give the same answers to everything.
const OLD = "wonders-pocket-"; for (const f of readdirSync(tmpdir())) if (f.startsWith(OLD)) try { rmSync(join(tmpdir(), f), { recursive: true, force: true }); } catch { /* another run is using it */ } // the database stays open to the end, so the last run could not clean up after itself
const dir = mkdtempSync(join(tmpdir(), OLD)), small = join(dir, "small.db"); let big: Shelf, own: Shelf; const keys: Record<string, string[]> = {};
before(async () => {
  const db = new DatabaseSync(small); db.exec(`ATTACH '${pathToFileURL(process.env.WONDERS_DB ?? "data/wonders.db")}?mode=ro' AS big`);
  for (const { sql } of db.prepare("SELECT sql FROM big.sqlite_master WHERE type = 'table'").all() as { sql: string }[]) db.exec(sql);
  db.exec(`INSERT INTO entry SELECT * FROM big.entry WHERE (lang = 'en' AND ((key >= 'bo' AND key < 'bp') OR key IN ('leave', 'left', 'go', 'house', 'recognize', 'kitob')) AND (rank < 29 OR (uz <> '' AND ru <> ''))) OR (lang = 'ru' AND key >= 'кн' AND key < 'ко') OR (lang = 'uz' AND key >= 'ki' AND key < 'kj');
    CREATE INDEX entry_key ON entry (lang, key, rank); INSERT INTO term SELECT * FROM big.term WHERE entry_id IN (SELECT id FROM entry); INSERT INTO form SELECT * FROM big.form WHERE base IN (SELECT key FROM entry WHERE lang = 'en');
    INSERT INTO near SELECT * FROM big.near WHERE key LIKE 'b%'; INSERT INTO level_word SELECT * FROM big.level_word; INSERT INTO book SELECT * FROM big.book; DETACH big;`);
  for (const l of ["en", "uz", "ru"]) keys[l] = (db.prepare("SELECT key FROM term WHERE lang = ? UNION SELECT key FROM entry WHERE lang = ?").all(l, l) as { key: string }[]).map((r) => r.key);
  keys.form = (db.prepare("SELECT DISTINCT key FROM form").all() as { key: string }[]).map((r) => r.key); db.close();
  process.env.WONDERS_DB = small; const { pocket } = await import("../scripts/pocket.ts"), read = await import("../lib/pocket.ts"), { file, it } = pocket(small);
  await read.load(new Uint8Array(file), it); own = read; big = await import("../lib/shelf.ts");
  writeFileSync(join(dir, "file.bin"), file); writeFileSync(join(dir, "it.json"), JSON.stringify(it));
});

/** Numbers of entries differ, and so does the exact place of a later translation; what is shown does not. */
const plain = (rows: ReturnType<Shelf["under"]>) => rows.map(({ id: _, more, ...r }) => { const x = r as Partial<{ word: string; key: string; lang: string; head: string; pos: string; level: string | null; guess: number; uz: string; ru: string; en: string; at: string; found: string; place: number; n: number }>; return { word: x.word, head: x.head, pos: x.pos, level: x.level, guess: x.guess, uz: x.uz, ru: x.ru, en: x.en, at: x.at, found: x.found, place: x.place, n: x.n === undefined ? undefined : x.n >= 100 ? 100 : Math.min(1, x.n), more: more() }; });

test("every spelling gives the same entries in the same order as the big dictionary", () => {
  assert.ok(keys.en.length > 2000 && keys.uz.length > 2000 && keys.ru.length > 3000, JSON.stringify(Object.entries(keys).map(([k, v]) => [k, v.length])));
  for (const l of ["en", "uz", "ru"] as const) for (const [i, key] of keys[l].entries()) {
    if (i % 3 === 0) for (const words of [true, false]) assert.deepEqual(plain(own.same(l, key, 8, words)), plain(big.same(l, key, 8, words)), `${l} ${key}`);
    if (i % 5 === 0) { assert.deepEqual(plain(own.under(l, key)), plain(big.under(l, key)), `${l} ${key}`); assert.equal(own.sure(l, key), big.sure(l, key), `${l} ${key}`); }
  }
  for (const key of ["", "zzz", "bo\u0001", "book\u0000", "\u{1f600}", "книгаа"]) for (const l of ["en", "uz", "ru"] as const) { assert.deepEqual(own.same(l, key, 8, false), []); assert.deepEqual(own.under(l, key), []); assert.equal(own.sure(l, key), false); }
});
test("what only begins like the letters typed so far comes in the same order", () => {
  for (const [l, starts] of [["en", ["b", "bo", "boo", "book", "bow", "bon", "z", "l"]], ["uz", ["k", "ki", "kit", "kitob", "b", "o'", "q", "zz"]], ["ru", ["к", "кн", "кни", "книга", "п", "по", "я"]]] as const)
    for (const s of starts) for (const most of [1, 30]) assert.deepEqual(plain(own.begins(l, s, most)), plain(big.begins(l, s, most)), `${l} ${s} ${most}`);
});
test("forms, lists and close spellings are the same too", () => {
  for (const key of [...keys.form.filter((_, i) => i % 4 === 0), "left", "went", "books", "none here"]) assert.deepEqual(own.basesOf(key), big.basesOf(key), key);
  assert.deepEqual(plain(own.learners()), plain(big.learners())); assert.deepEqual(own.curated(), big.curated()); for (const l of ["A1", "C2", "D7"]) assert.deepEqual(own.levelled(l, 50), big.levelled(l, 50));
  const sorted = (x: { key: string; word: string }[]) => x.map((r) => `${r.key}\t${r.word}`).sort(); assert.deepEqual(sorted(own.near()), sorted(big.near())); for (const l of ["en", "uz", "ru"] as const) assert.deepEqual(own.sureWords(l).sort(), big.sureWords(l).sort());
});
test("a broken file is not taken", async () => {
  const { load } = await import("../lib/pocket.ts"), it = JSON.parse(readFileSync(join(dir, "it.json"), "utf8")), file = new Uint8Array(readFileSync(join(dir, "file.bin")));
  await assert.rejects(load(file.subarray(0, file.length - 9), it)); const bad = file.slice(); bad.fill(7, 100, 400); await assert.rejects(load(bad, it));
});
test("the copy begins by itself: in an app at once and whole, in a browser only on another day and without the reader of pictures, never against the visitor's wish", async () => {
  const kept = new Map<string, string>(), sent: string[] = [], was = Object.getOwnPropertyDescriptor(globalThis, "navigator"), every = globalThis.setInterval, mode = process.env.NODE_ENV, g = globalThis as Record<string, unknown>; let saving = false;
  const worker = { ready: Promise.resolve({ active: { postMessage: (m: { keep: string }) => sent.push(m.keep) } }), addEventListener() {} };
  Object.defineProperty(globalThis, "navigator", { value: { serviceWorker: worker, onLine: true, get connection() { return { saveData: saving }; } }, configurable: true }); Object.assign(g, { caches: {}, addEventListener() {}, setInterval: () => 0, localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } }); (process.env as Record<string, string>).NODE_ENV = "production";
  const { begin } = await import("../lib/keep.ts"), run = async (app: boolean, with_: Record<string, string> = {}) => { kept.clear(); for (const k in with_) kept.set(k, with_[k]); sent.length = 0; begin(app); await new Promise((r) => setTimeout(r, 1)); return sent.join(); }, days = (n: number) => String(Date.now() - n * 86_400_000);
  try {
    assert.equal(await run(true), "camera", "an app brings everything"); assert.equal(await run(false), "", "a first visit in a browser costs nothing"); assert.ok(kept.get("wonders.first")); assert.equal(await run(false, { "wonders.first": days(0.2) }), ""); assert.equal(await run(false, { "wonders.first": days(2) }), "all");
    assert.equal(await run(true, { "wonders.pocket": "no" }), "", "whoever has removed it is left in peace"); assert.equal(await run(true, { "wonders.pocket": "no", "wonders.pocket.later": days(1) }), "camera", "a former \"later\" is no refusal");
    assert.equal(await run(true, { "wonders.pocket": "ready" }), "camera", "an older copy gets the reader of pictures"); assert.equal(await run(true, { "wonders.pocket": "ready", "wonders.pocket.camera": "1" }), ""); saving = true; assert.equal(await run(true), "", "a phone that saves internet is asked first");
  } finally { if (was) Object.defineProperty(globalThis, "navigator", was); globalThis.setInterval = every; (process.env as Record<string, string | undefined>).NODE_ENV = mode; for (const k of ["caches", "addEventListener", "localStorage"]) delete g[k]; }
});
