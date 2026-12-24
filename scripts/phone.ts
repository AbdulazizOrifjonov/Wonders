// Opens the running site to phones on the same Wi-Fi: node scripts/phone.ts [address]
// Browsers give the microphone and the camera only to https pages, so besides plain http there is an https address with a
// certificate made on this computer. The phone warns about it once, because no authority has signed it.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import https from "node:https";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const SITE = 3000, PLAIN = 3001, SAFE = 3443, FOLDER = join(import.meta.dirname, "..", "data", "phone");

/** The address of this computer that phones can reach: Wi-Fi first, virtual networks never. */
export function address(all = networkInterfaces()): string | undefined {
  const own = Object.entries(all).flatMap(([name, list]) => (/virtual|vmware|vethernet|hyper-v|wsl|docker|tap|tun|vpn|loopback|bluetooth/i.test(name) ? [] : (list ?? []).filter((a) => a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254.")).map((a) => ({ name, at: a.address }))));
  return (own.find((a) => /wi-?fi|wlan|wireless|беспровод/i.test(a.name)) ?? own[0])?.at;
}

/** Hands a request over to the site on this computer. The host stays as the phone wrote it, because the site compares it with the origin. */
export const pass = (port: number, proto: "http" | "https") => (from: IncomingMessage, to: ServerResponse) => {
  const headers = { ...from.headers, "x-forwarded-for": from.socket.remoteAddress ?? "", "x-forwarded-proto": proto, "x-forwarded-host": from.headers.host ?? "" };
  const ask = http.request({ host: "127.0.0.1", port, method: from.method, path: from.url, headers }, (got) => { to.writeHead(got.statusCode ?? 502, got.headers); got.pipe(to); });
  ask.on("error", () => { if (to.headersSent) return to.destroy(); to.writeHead(502, { "content-type": "text/plain; charset=utf-8" }); to.end("Wonders ishlamayapti. Kompyuterda Wonders.cmd ni oching."); });
  to.on("close", () => ask.destroy()); // the phone went away: the site must stop working for it
  from.pipe(ask);
};

function certificate(at: string) {
  const key = join(FOLDER, `${at}.key`), cert = join(FOLDER, `${at}.crt`);
  if (!existsSync(key) || !existsSync(cert)) {
    mkdirSync(FOLDER, { recursive: true });
    const tool = ["C:/Program Files/Git/mingw64/bin/openssl.exe", "C:/Program Files/Git/usr/bin/openssl.exe"].find((p) => existsSync(p)) ?? "openssl";
    execFileSync(tool, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "800", "-subj", "/CN=Wonders", "-addext", `subjectAltName=IP:${at}`, "-addext", "extendedKeyUsage=serverAuth", "-keyout", key, "-out", cert], { stdio: "ignore" });
  }
  return { key: readFileSync(key), cert: readFileSync(cert) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const at = process.argv[2] ?? address();
  if (!at) { console.error("Wi-Fi topilmadi. Kompyuterni Wi-Fi ga ulang."); process.exit(1); }
  const failed = (e: NodeJS.ErrnoException) => { console.error(e.code === "EADDRINUSE" ? "Telefon havolasi allaqachon ochiq." : e.message); process.exit(1); };
  http.createServer(pass(SITE, "http")).on("error", failed).listen(PLAIN, at);
  http.get({ host: "127.0.0.1", port: SITE, path: "/icons.svg" }, (r) => r.resume()).on("error", () => console.log("  Diqqat: sayt hali ishlamayapti. Avval Wonders.cmd ni oching."));
  let safe = "";
  try { https.createServer(certificate(at), pass(SITE, "https")).on("error", failed).listen(SAFE, at); safe = `https://${at}:${SAFE}`; } catch { console.log("openssl topilmadi: mikrofon va kamera telefonda ishlamaydi."); }
  console.log(`\n  Telefonni shu Wi-Fi ga ulang va brauzerda oching:\n\n  ${safe || `http://${at}:${PLAIN}`}${safe ? `\n     (mikrofon va jonli suhbat ishlaydi; ogohlantirish chiqsa: Qo'shimcha > Saytga o'tish)\n\n  http://${at}:${PLAIN}\n     (ogohlantirishsiz, lekin mikrofonsiz)` : ""}\n\n  To'xtatish uchun shu oynani yoping.\n`);
}
