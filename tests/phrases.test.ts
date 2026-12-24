import assert from "node:assert/strict";
import test from "node:test";
import { speaking, writing } from "../content/phrases.ts";
test("every phrase appears in its own example and has both translations", () => {
  for (const s of [...speaking, ...writing]) {
    for (const t of [s.title, s.tip, s.mistake.why]) assert.ok(t.uz && t.ru && t.en, s.id);
    assert.notEqual(s.mistake.wrong, s.mistake.right);
    for (const p of s.phrases) {
      assert.ok(p.uz && p.ru, p.en);
      let at = 0;
      for (const part of p.en.toLowerCase().split("...").map((x) => x.replace(/[.,?]/g, "").trim())) { const i = p.example.toLowerCase().replace(/[.,?]/g, "").indexOf(part, at); assert.ok(i >= 0, `${p.en} | ${p.example}`); at = i + part.length; }
    }
  }
});
