// Builds the program for Windows into public/app/Wonders-Setup.exe with the C# compiler that Windows itself carries: npm run exe
// Microsoft's WebView2 (BSD licence, LICENSE.txt inside the program) is fetched once from nuget.org into .next/exe.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { windows as numbers } from "../opening.mjs";

const KIT = "1.0.2365.46", SUM = "1b0146d842344b8462520fb38ad8eff46e52031c19b955376c227bec619faefd";
const here = import.meta.dirname, home = resolve(here, "../.."), out = join(home, ".next/exe"), kit = join(out, "kit"), zip = join(out, `webview2-${KIT}.zip`), done = join(home, "public/app/Wonders-Setup.exe"), csc = join(process.env.WINDIR ?? "C:/Windows", "Microsoft.NET/Framework64/v4.0.30319/csc.exe");
mkdirSync(kit, { recursive: true });
if (!existsSync(zip)) writeFileSync(zip, Buffer.from(await (await fetch(`https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/${KIT}`)).arrayBuffer()));
const sum = createHash("sha256").update(readFileSync(zip)).digest("hex"); if (sum !== SUM) throw new Error(`WebView2: boshqa fayl keldi (${sum})`);
execFileSync(join(process.env.WINDIR ?? "C:/Windows", "System32/tar.exe"), ["-xf", zip, "-C", kit]);

const icon = join(home, "public/app/icon-512.png"), sizes = [16, 24, 32, 48, 64, 128, 256], pics = await Promise.all(sizes.map((n) => sharp(icon).resize(n).png().toBuffer()));
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let at = head.length;
sizes.forEach((n, i) => { const p = 6 + 16 * i; head[p] = head[p + 1] = n % 256; head.writeUInt16LE(1, p + 4); head.writeUInt16LE(32, p + 6); head.writeUInt32LE(pics[i].length, p + 8); head.writeUInt32LE(at, p + 12); at += pics[i].length; });
const ico = join(out, "wonders.ico"), sign = join(out, "sign.png"); writeFileSync(ico, Buffer.concat([head, ...pics])); await sharp(icon).resize(320).png().toFile(sign);

const star = join(out, "Star.cs"); writeFileSync(star, numbers());
const lib = (n) => join(kit, "lib/net45", n), loader = (k) => `/resource:${join(kit, `runtimes/win-${k}/native/WebView2Loader.dll`)},loader-${k}.dll`, core = "Microsoft.Web.WebView2.Core.dll", forms = "Microsoft.Web.WebView2.WinForms.dll";
execFileSync(csc, ["/nologo", "/target:winexe", "/platform:anycpu", "/optimize+", "/codepage:65001", `/out:${done}`, `/win32icon:${ico}`, `/win32manifest:${join(here, "app.manifest")}`,
  "/r:System.dll", "/r:System.Core.dll", "/r:System.Drawing.dll", "/r:System.Windows.Forms.dll", "/r:Microsoft.CSharp.dll", `/r:${lib(core)}`, `/r:${lib(forms)}`,
  `/resource:${lib(core)},${core}`, `/resource:${lib(forms)},${forms}`, ...["x64", "x86", "arm64"].map(loader), `/resource:${ico},wonders.ico`, `/resource:${sign},sign.png`, `/resource:${join(kit, "LICENSE.txt")},LICENSE.txt`, join(here, "Wonders.cs"), star], { stdio: "inherit" });
console.log(`${done} ${(statSync(done).size / 1024).toFixed(0)} KB`);
