// Opens the admin panel of the live site for its owner, without a password and without settings in Vercel.
//   Admin.cmd (npm run admin)              a page with a QR code for the phone and a button for this computer
//   npm run admin -- http://localhost:3000 the same for a site on this computer
//   npm run admin -- new                   a new key: every device that came in with the old one is shut out
// This computer keeps a secret key (data/admin.json). It signs a ticket that is good for ten minutes and for one device; the site knows only the open half of the key (lib/door.ts).
import { spawn } from "node:child_process";
import { createPrivateKey, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSVG } from "uqr";
import { signedPart } from "../lib/owner.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), SECRET = join(root, "data", "admin.json"), OPEN = join(root, "lib", "door.ts"), LIFE = 10 * 60_000, say = (s: string) => console.log(s);
const asked = process.argv.slice(2), site = (asked.find((x) => /^https?:\/\//.test(x)) ?? "https://wonders-sigma.vercel.app").replace(/\/+$/, "");
if (asked.includes("new") || !existsSync(SECRET)) {
  const { d, x } = generateKeyPairSync("ed25519").privateKey.export({ format: "jwk" }); mkdirSync(dirname(SECRET), { recursive: true });
  writeFileSync(SECRET, JSON.stringify({ d, x }), { mode: 0o600 }); writeFileSync(OPEN, readFileSync(OPEN, "utf8").replace(/DOOR: string = "[^"]*"/, `DOOR: string = "${x}"`));
  say("Yangi admin kaliti yasaldi. Sayt uni tanishi uchun lib/door.ts dagi o'zgarish GitHub'ga yuklanishi kerak.");
}
const { d, x } = JSON.parse(readFileSync(SECRET, "utf8")) as { d: string; x: string };
if (!readFileSync(OPEN, "utf8").includes(`"${x}"`)) say("Diqqat: lib/door.ts dagi kalit bu kompyuternikiga mos emas, sayt chiptani qabul qilmasligi mumkin.");
if (asked.includes("key")) process.exit(0); // only the key was wanted

const key = createPrivateKey({ key: { kty: "OKP", crv: "Ed25519", d, x }, format: "jwk" });
/** The clock of this computer may be wrong, so the site is asked for the time. */
const now = await fetch(`${site}/offline/list.json`, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(8_000) }).then((r) => Date.parse(r.headers.get("date") ?? "") || Date.now(), () => { say("Sayt javob bermadi. Internetni tekshiring."); return Date.now(); });
const ticket = () => { const until = (now + LIFE).toString(36), once = randomBytes(15).toString("base64url"); return `${until}.${once}.${sign(null, Buffer.from(signedPart(until, once)), key).toString("base64url")}`; };
const address = () => `${site}/admin#k=${ticket()}`, page = join(tmpdir(), "wonders-admin.html");
writeFileSync(page, `<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Wonders admin</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:18px/1.5 system-ui,sans-serif;color:#0a1b40;background:linear-gradient(#a4c3fb,#eef4ff)}main{max-width:30rem;margin:1rem;padding:2rem;text-align:center;background:#fff;border-radius:2rem;border-bottom:6px solid #c3d5f7}h1{margin:0 0 .5rem;font-size:1.6rem}svg{width:min(20rem,100%);height:auto}a{display:block;padding:.9rem;border-radius:1rem;background:#1554d1;color:#fff;font-weight:600;text-decoration:none}p{margin:.6rem 0;color:#4d5f88}</style>
<main><h1>Admin panelga kirish</h1><p>Telefonda Wonders'ni oching: Profil, Admin panel, «QR kodni skaner qilish». Keyin telefonni shu kodga tuting.</p>${renderSVG(address(), { ecc: "L", border: 3 })}<p>Yoki shu kompyuterda:</p><a href="${address()}">Admin panelni ochish</a><p>Kod 10 daqiqa va bitta qurilma uchun ishlaydi. Uni hech kimga ko'rsatmang.</p></main></html>`, { mode: 0o600 });
if (asked.includes("quiet")) say(page); else { spawn("cmd", ["/c", "start", "", page], { detached: true, stdio: "ignore" }).unref(); say("Brauzerda QR kodli sahifa ochildi. U 10 daqiqa ishlaydi."); }
