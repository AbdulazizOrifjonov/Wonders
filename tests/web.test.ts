import assert from "node:assert/strict";
import test from "node:test";
import { far } from "../lib/web.ts";

const label = (uz?: string, ru?: string, en?: string) => Object.fromEntries(Object.entries({ uz, ru, en }).filter(([, v]) => v).map(([k, v]) => [k, { value: v }]));
const things: Record<string, unknown> = {
  Q1: { labels: label("kvazar", "квазар", "quasar"), descriptions: label(undefined, "ядро галактики", "a bright galactic nucleus") },
  Q2: { labels: label(undefined, undefined, "Kvazar"), descriptions: label(undefined, undefined, "fishing vessel") },
  Q3: { labels: label("Kvazar", "Квазар", "Kvazar"), descriptions: label(undefined, undefined, "Wikimedia disambiguation page") },
};
const web = (asked: string[]) => async (url: string) => {
  asked.push(url); const u = new URL(url);
  if (u.host === "en.wiktionary.org") { if (!u.pathname.endsWith("/kvazar")) throw new Error("404"); return { uz: [{ definitions: [{ definition: '<a href="/x">quasar</a> &amp; more<style>.a{}</style>' }] }], tr: [{ definitions: [{ definition: "no" }] }] }; }
  if (u.searchParams.get("action") === "wbgetentities") return { entities: things };
  return { search: [{ id: "Q1", match: { text: "Kvazar" } }, { id: "Q2", match: { text: "kvazar" } }, { id: "Q3", match: { text: "kvazar" } }, { id: "Q9", match: { text: "Kvazarlar" } }] };
};

test("a word that is not in the dictionary is found in the open projects", async () => {
  const asked: string[] = [], found = await far(" kvazar ", "ru", web(asked));
  assert.deepEqual(found.map((f) => [f.from, f.uz, f.ru, f.en, f.note]), [["Wikidata", "kvazar", "квазар", "quasar", "ядро галактики"], ["Wiktionary", "kvazar", "", "", "quasar & more"]]);
  assert.ok(asked.every((u) => u.startsWith("https://www.wikidata.org/") || u.startsWith("https://en.wiktionary.org/")) && !asked.some((u) => u.includes("Q9")));
  const before = asked.length; await far("kvazar", "ru", web(asked)); assert.equal(asked.length, before, "the second time it is remembered");
});
test("nothing is asked for nothing, and a word nobody knows gives an empty list", async () => {
  const asked: string[] = []; assert.deepEqual(await far(" a ", "uz", web(asked)), []); assert.equal(asked.length, 0);
  assert.deepEqual(await far("qwrtp", "uz", web(asked)), []);
});
test("when the web cannot be reached it says so instead of remembering an empty answer", async () => {
  const down = async () => { throw new Error("offline"); };
  await assert.rejects(far("uzilish", "uz", down)); await assert.rejects(far("uzilish", "uz", down));
});
