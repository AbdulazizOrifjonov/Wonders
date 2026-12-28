import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { username } from "../lib/arena.ts";
import { TONGUE } from "../lib/dress.ts";
import { firstDay, greets, handle, lively, nameDue, newcomer } from "../lib/first.ts";
import { empty } from "../lib/progress.ts";

test("only somebody who has done nothing yet is a newcomer, so an update never greets anybody anew", () => {
  assert.equal(newcomer(empty, null), true); assert.equal(newcomer(empty, "ali_01"), false);
  const word = { word: "book", uz: "kitob", ru: "книга" };
  for (const some of [{ name: "Ali" }, { saved: [word] }, { recent: ["book"] }, { games: 1 }, { test: { level: "A2" as const, right: 9, at: 1 } }, { days: { "2026-12-25": 3 } }, { groups: [{ name: "x", words: [] }] }]) assert.equal(newcomer({ ...empty, ...some }, null), false, JSON.stringify(some));
  assert.equal(greets(empty, null), false, "where nothing can be remembered, nobody is asked at every opening");
});
const box = (had: Record<string, string> = {}) => { const m = new Map(Object.entries(had)); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), all: m }; };
test("nobody is asked for a username on the first day, and from the second day on until there is one", () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, "localStorage"), put = (value: unknown) => Object.defineProperty(globalThis, "localStorage", { value, configurable: true });
  try {
    put(box()); const day = firstDay("2026-12-27"); assert.equal(day, "2026-12-27"); assert.equal(nameDue(null, day, "2026-12-27"), false); assert.equal(firstDay("2026-12-28"), day, "the first day does not move"); assert.equal(nameDue(null, day, "2026-12-28"), true); assert.equal(nameDue(null, day, "2027-03-01"), true); assert.equal(nameDue("ali_01", day, "2027-03-01"), false);
    put(box({ "wonders.welcome": "1" })); assert.equal(nameDue(null, firstDay("2026-12-27"), "2026-12-27"), true, "whoever was here before is reminded at once");
  } finally { if (was) Object.defineProperty(globalThis, "localStorage", was); else delete (globalThis as { localStorage?: unknown }).localStorage; }
});
test("an installed app reminds of the username as soon as somebody really learns with it", () => {
  assert.equal(lively(empty), false); assert.equal(lively({ days: { "2026-12-28": 9 }, games: 0 }), false, "a look around is not learning"); assert.equal(lively({ days: { "2026-12-28": 10 }, games: 0 }), true); assert.equal(lively({ days: { "2026-12-27": 1, "2026-12-28": 1 }, games: 0 }), true, "a second day"); assert.equal(lively({ days: {}, games: 1 }), true, "a game");
});
test("a new visitor gets English, one from before keeps Uzbek, and a choice outlives its cookie", async () => {
  const open = async (page: string, { cookie = "", had = {}, net = true, tried = false }: { cookie?: string; had?: Record<string, string>; net?: boolean; tried?: boolean } = {}) => {
    const s = box(had), d = { cookie, documentElement: { style: {} } }, gone: string[] = []; let again = 0; const caches = { keys: async () => ["wonders-2 a uz", "other"], delete: async (n: string) => { gone.push(n); return true; } };
    new Function("document", "localStorage", "sessionStorage", "navigator", "location", "window", "caches", TONGUE(page))(d, s, tried ? { tongue: "1" } : {}, { onLine: net }, { reload: () => { again++; } }, { caches }, caches); await new Promise((r) => setTimeout(r)); return { lang: d.cookie.match(/^lang=(..)/)?.[1], kept: s.all.get("wonders.lang"), again, gone };
  };
  assert.deepEqual(await open("en"), { lang: "en", kept: "en", again: 0, gone: [] }); assert.deepEqual(await open("en", { had: { "wonders.welcome": "1" } }), { lang: "uz", kept: "uz", again: 1, gone: ["wonders-2 a uz"] }); assert.deepEqual(await open("uz", { had: { "wonders.progress": "{}" } }), { lang: "uz", kept: "uz", again: 0, gone: [] });
  assert.equal((await open("en", { had: { "wonders.lang": "ru", "wonders.welcome": "1" } })).lang, "ru", "Safari threw the cookie away"); assert.deepEqual(await open("ru", { cookie: "lang=ru" }), { lang: "ru", kept: "ru", again: 0, gone: [] });
  assert.equal((await open("en", { cookie: "lang=uz", net: false })).again, 0, "without the internet the page stays as it is"); assert.equal((await open("en", { cookie: "lang=uz", tried: true })).again, 0, "it never goes round and round");
});
test("no two parts of the site keep something under the same name", () => {
  const owner = new Map<string, string>(); for (const f of readdirSync("lib").filter((x) => x.endsWith(".ts"))) for (const m of readFileSync(`lib/${f}`, "utf8").matchAll(/\b[A-Z]+ = "(wonders\.[\w.]+)"/g)) { assert.ok(!owner.has(m[1]), `${m[1]}: ${owner.get(m[1])} and ${f}`); owner.set(m[1], f); }
  assert.ok(owner.size > 8, String(owner.size));
});
test("a username is proposed from the name", () => {
  assert.deepEqual(["Jasur Rahimov", "Жасур Қодиров", "O'g'iloy G'aniyeva", "Li", "", "Abdulazizbek Orifjonovich", "5 ali vali"].map(handle), ["jasur_rahimov", "jasur_qodirov", "ogiloy_ganiyeva", "", "", "abdulazizbek", "ali_vali"]);
  for (const n of ["Jasur Rahimov", "Шахноза Юсупова", "Zoë Müller", "Abdulazizbek Orifjonovich"]) assert.ok(username(handle(n)), n);
});
