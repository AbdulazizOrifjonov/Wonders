// npm run pack: divides data/wonders.db into pieces for GitHub. npm run unpack: puts it together again.
import { pack, unpack } from "../lib/pack.ts";
const DB = "data/wonders.db", DIR = "data/db", began = performance.now(), time = () => `${((performance.now() - began) / 1000).toFixed(1)} s`;
if (process.argv[2] === "un") console.log(unpack(DIR, DB) === "there" ? "Lug'at bazasi joyida." : `Lug'at bazasi yig'ildi (${time()}).`);
else { console.log("Lug'at bazasi siqilmoqda, bir necha daqiqa kuting..."); const { parts, size } = pack(DB, DIR); console.log(`Tayyor: ${Math.round(size / 1e6)} MB, ${parts.length} bo'lak (${time()}).`); }
