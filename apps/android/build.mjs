// Builds the Android app into public/app/Wonders.apk with the tools of the Android SDK alone (no Gradle): npm run apk
// Needs ANDROID_HOME (build-tools and a platform) and JAVA_HOME. The key that signs the app lives in data/android, which git leaves out:
// keep a copy of that folder, a phone accepts an update only when it is signed with the same key.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes, X509Certificate } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { android as opening } from "../opening.mjs";

// A new APK needs a higher CODE, and lib/phone.ts has to name the same version. The other values are for trying out how a version renews itself: WONDERS_APK=<file> WONDERS_APK_CODE=1 WONDERS_APK_FROM=<address> npm run apk
const { WONDERS_APK, WONDERS_APK_FROM = "https://wonders-sigma.vercel.app/app/Wonders.apk", WONDERS_APK_CODE, WONDERS_APK_VERSION } = process.env, VERSION = WONDERS_APK_VERSION ?? "1.3", CODE = Number(WONDERS_APK_CODE ?? 5);
const here = import.meta.dirname, home = resolve(here, "../.."), out = join(home, ".next/apk"), keys = join(home, "data/android"), art = join(here, "res/drawable-nodpi"), exe = process.platform === "win32" ? ".exe" : "";
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT, jdk = process.env.JAVA_HOME; if (!sdk || !jdk) throw new Error("ANDROID_HOME va JAVA_HOME kerak");
const newest = (dir) => join(dir, readdirSync(dir).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).at(-1)), tools = newest(join(sdk, "build-tools")), android = join(newest(join(sdk, "platforms")), "android.jar");
const run = (file, ...args) => execFileSync(file, args, { stdio: ["ignore", "inherit", "inherit"] }), java = (...args) => run(join(jdk, "bin/java" + exe), "-Xmx512m", ...args), tool = (name, ...args) => run(join(tools, name + exe), ...args);
const files = (dir, end) => readdirSync(dir, { recursive: true }).map((f) => join(dir, String(f))).filter((f) => f.endsWith(end) && statSync(f).isFile());

rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, "classes"), { recursive: true }); mkdirSync(art, { recursive: true });
// The sign: the whole picture lies behind, wide enough for every shape a phone cuts out of it.
await sharp(join(home, "public/app/full-512.png")).extend({ top: 72, bottom: 72, left: 72, right: 72, extendWith: "copy" }).resize(432).webp({ quality: 92 }).toFile(join(art, "deep.webp"));
// The opening is drawn from the numbers of the site.
for (const [name, text] of Object.entries(opening(320))) { const file = join(out, "res", name); mkdirSync(join(file, ".."), { recursive: true }); writeFileSync(file, text); }

mkdirSync(join(out, "res/values"), { recursive: true }); writeFileSync(join(out, "res/values/newest.xml"), `<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="newest" translatable="false">${WONDERS_APK_FROM}</string></resources>\n`);

const res = join(out, "res.zip"), more = join(out, "more.zip"), raw = join(out, "raw.apk"), even = join(out, "even.apk"), done = WONDERS_APK ? resolve(WONDERS_APK) : join(home, "public/app/Wonders.apk");
tool("aapt2", "compile", "--dir", join(here, "res"), "-o", res); tool("aapt2", "compile", "--dir", join(out, "res"), "-o", more);
tool("aapt2", "link", "-o", raw, "-I", android, "--manifest", join(here, "AndroidManifest.xml"), "--java", join(out, "gen"), "--min-sdk-version", "26", "--target-sdk-version", "36", "--version-code", String(CODE), "--version-name", VERSION, ...(WONDERS_APK ? ["--debug-mode"] : []), res, more);
run(join(jdk, "bin/javac" + exe), "-encoding", "UTF-8", "-source", "17", "-target", "17", "-Xlint:-options", "-nowarn", "-cp", android, "-d", join(out, "classes"), ...files(join(here, "src"), ".java"), ...files(join(out, "gen"), ".java"));
java("-cp", join(tools, "lib/d8.jar"), "com.android.tools.r8.D8", "--release", "--min-api", "26", "--lib", android, "--output", out, ...files(join(out, "classes"), ".class"));
execFileSync(join(tools, "aapt" + exe), ["add", "raw.apk", "classes.dex"], { cwd: out, stdio: ["ignore", "ignore", "inherit"] });
tool("zipalign", "-f", "-P", "16", "4", raw, even);

const store = join(keys, "wonders.jks"), word = join(keys, "parol.txt"), cert = join(out, "cert.der"), keytool = join(jdk, "bin/keytool" + exe);
if (!existsSync(store)) {
  mkdirSync(keys, { recursive: true }); writeFileSync(word, randomBytes(24).toString("base64url"));
  run(keytool, "-genkeypair", "-keystore", store, "-storetype", "PKCS12", "-storepass:file", word, "-alias", "wonders", "-keyalg", "RSA", "-keysize", "3072", "-validity", "14600", "-dname", "CN=Wonders");
}
java("-jar", join(tools, "lib/apksigner.jar"), "sign", "--ks", store, "--ks-pass", `file:${word}`, "--ks-key-alias", "wonders", "--v4-signing-enabled", "false", "--out", done, even);
java("-jar", join(tools, "lib/apksigner.jar"), "verify", "--min-sdk-version", "26", done);
// The site names the app it trusts, so that links to the site open in it.
run(keytool, "-exportcert", "-keystore", store, "-storepass:file", word, "-alias", "wonders", "-file", cert);
const print = new X509Certificate(readFileSync(cert)).fingerprint256; mkdirSync(join(home, "public/.well-known"), { recursive: true });
writeFileSync(join(home, "public/.well-known/assetlinks.json"), JSON.stringify([{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: "uz.wonders.app", sha256_cert_fingerprints: [print] } }], null, 2) + "\n");
console.log(`${done} ${(statSync(done).size / 1024).toFixed(0)} KB, sha256 ${createHash("sha256").update(readFileSync(done)).digest("hex").slice(0, 16)}`);
