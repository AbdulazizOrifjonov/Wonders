import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

// Files named *.dev.tsx are pages for making the site, not part of it.
const dev = process.env.NODE_ENV === "development" ? ["dev.tsx", "dev.ts"] : [];
// On this computer the finished site has a folder of its own: a server still running from the older build in .next keeps its files. (WONDERS_DIR=.next/try builds a copy to try things in while the site is running.)
const distDir = process.env.WONDERS_DIR ?? (process.env.VERCEL ? ".next" : ".next/site");
const LANGS = ["uz", "ru", "en"]; // the last one is for everybody who has not chosen
/** Pictures and icons that keep their name: shown at once from the visitor's own device, and looked up again in the background. */
const PICTURES = { headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=31536000" }] };
/** The apps for Android and Windows: a phone installs the file only when it is told what it is, and an update must be seen at once. */
const FILES = [["Wonders.apk", "application/vnd.android.package-archive"], ["Wonders-Setup.exe", "application/vnd.microsoft.portable-executable"]].map(([name, type]) => ({ source: `/app/${name}`, headers: [{ key: "Content-Type", value: type }, { key: "Content-Disposition", value: `attachment; filename="${name}"` }, { key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] }));
/** When this version was made (scripts/version.ts); every page carries it, and lib/useUpdate.ts compares it with the newest one of the site. */
const BUILT = existsSync("public/version.json") ? String(JSON.parse(readFileSync("public/version.json", "utf8")).at) : "";
/** The icons change now and then while devices keep the sheet for a week: its address carries what is in it, so a new icon is never missing on an old copy. */
const ICONS = createHash("sha256").update(readFileSync("public/icons.svg")).digest("hex").slice(0, 8);
const config: NextConfig = {
  env: { BUILT, ICONS },
  // Every page exists ready-made in app/[lang]. The visitor sees no language in the address: their cookie leads them to the right folder.
  rewrites: async () => ({ beforeFiles: [], fallback: [], afterFiles: LANGS.flatMap((lang) => {
    const has = lang === "en" ? undefined : [{ type: "cookie" as const, key: "lang", value: lang }];
    return [{ source: "/", has, destination: `/${lang}` }, { source: `/:path((?!(?:api|_next|${LANGS.join("|")})(?:/|$)).+)`, has, destination: `/${lang}/:path` }];
  }) }),
  redirects: async () => [{ source: "/word/:slug", has: [{ type: "query", key: "of", value: "(?<of>uz|ru)" }], destination: "/word/:slug/:of", permanent: true }],
  headers: async () => ["/3d/:path*", "/emoji/:path*", "/app/:path*.png", "/icons.svg"].map((source) => ({ source, ...PICTURES })).concat(FILES),
  // Two helpers instead of one per processor core: a computer with 8 GB of memory builds faster that way.
  // Without this the server of this computer lets the browser show an old copy first, in the old language too. Vercel has its own rule.
  ...(process.env.VERCEL ? {} : { expireTime: 86400 }),
  staticPageGenerationTimeout: 300, // the word lists read the whole dictionary, which takes a while from a slow disk
  experimental: { cpus: 2, staleTimes: { static: 86400 } /* a section loaded ahead stays ready for a day, not for five minutes */ }, distDir, agentRules: false, poweredByHeader: false, pageExtensions: [...dev, "tsx", "ts"],
  // What only this computer needs stays out of the packages of Vercel, which may weigh 250 MB: the dictionary alone is 209.
  outputFileTracingExcludes: { "*": ["node_modules/sharp/**", "node_modules/@img/**"] /* resizes pictures on request, which this site never does */, "/**": ["data-raw/**", "data/db/**", "data/ear/**", "data/voice/**", "data/phone/**", "data/android/**", "apps/**", "data/uz/**", "data/fix/**", "data/*.json", "public/**", "docs/**", "tests/**", "scripts/**", ".next/shots/**", ".next/look/**", "node_modules/onnxruntime-node/**", "node_modules/typescript/**", "node_modules/@typescript/**"] },
};
export default config;
