import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { daily } from "../lib/limit.ts";
import { pack, unpack } from "../lib/pack.ts";

test("the dictionary comes out of its pieces as it went in, and damage is noticed", () => {
  const dir = mkdtempSync(join(tmpdir(), "wonders-")), from = join(dir, "a.db"), to = join(dir, "b.db"), some = Buffer.from(Array.from({ length: 300_000 }, (_, i) => (i * i) % 251)); writeFileSync(from, some);
  try {
    const { parts } = pack(from, join(dir, "db"), 3); assert.equal(parts.length, 1); assert.equal(unpack(join(dir, "db"), to), "made"); assert.ok(readFileSync(to).equals(some)); assert.equal(unpack(join(dir, "db"), to), "there");
    rmSync(to); const f = join(dir, "db", parts[0]), x = readFileSync(f); x[x.length >> 1] ^= 255; writeFileSync(f, x); assert.throws(() => unpack(join(dir, "db"), to)); assert.equal(existsSync(to), false);
  } finally { rmSync(dir, { recursive: true }); }
});
test("the pieces in the project belong to the dictionary beside them and fit GitHub", () => {
  const note = JSON.parse(readFileSync("data/db/wonders.json", "utf8")); const size = statSync("data/wonders.db").size; assert.ok(size >= note.size && size < note.size * 1.02, `${size}: scripts/mend.ts adds a little to what was unpacked`); for (const p of note.parts) assert.ok(statSync(`data/db/${p}`).size < 50_000_000);
});
test("a visitor has a share of the day, and so have all of them", () => {
  const may = daily(2, 3); assert.deepEqual([may("a"), may("a"), may("a"), may("b"), may("c")], [true, true, false, true, false]);
});
