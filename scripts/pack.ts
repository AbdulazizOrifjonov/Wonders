// npm run pack: divides data/wonders.db into pieces for GitHub. npm run unpack: puts it together again.
import { pack, unpack } from "../lib/pack.ts";
import { mend } from "./mend.ts";
const DB = "data/wonders.db", DIR = "data/db", began = performance.now(), time = () => `${((performance.now() - began) / 1000).toFixed(1)} s`;
if (process.argv[2] === "un") { const there = unpack(DIR, DB) === "there", { done, missing } = mend(DB); if (missing.length) throw new Error(`data/mends.txt: no such word: ${missing.join(", ")}`); console.log(`${there ? "Lug'at bazasi joyida" : "Lug'at bazasi yig'ildi"}${done ? `, ${done} ta tarjima tuzatildi` : ""} (${time()}).`); }
else { console.log("Lug'at bazasi siqilmoqda, bir necha daqiqa kuting..."); const { parts, size } = pack(DB, DIR); console.log(`Tayyor: ${Math.round(size / 1e6)} MB, ${parts.length} bo'lak (${time()}).`); }
