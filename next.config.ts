import type { NextConfig } from "next";

// Files named *.dev.tsx are pages for making the site, not part of it.
const dev = process.env.NODE_ENV === "development" ? ["dev.tsx", "dev.ts"] : [];
// On this computer the finished site has a folder of its own: a server still running from the older build in .next keeps its files. (WONDERS_DIR=.next/try builds a copy to try things in while the site is running.)
const distDir = process.env.WONDERS_DIR ?? (process.env.VERCEL ? ".next" : ".next/site");
// Two helpers instead of one per processor core: a computer with 8 GB of memory builds faster that way.
// What only this computer needs stays out of the packages of Vercel, which may weigh 250 MB: the dictionary alone is 209.
const config: NextConfig = {
  experimental: { cpus: 2 }, distDir, agentRules: false, poweredByHeader: false, pageExtensions: [...dev, "tsx", "ts"],
  outputFileTracingExcludes: { "*": ["node_modules/sharp/**", "node_modules/@img/**"] /* resizes pictures on request, which this site never does */, "/**": ["data-raw/**", "data/db/**", "data/ear/**", "data/voice/**", "data/phone/**", "data/uz/**", "data/fix/**", "data/*.json", "public/**", "docs/**", "tests/**", "scripts/**", ".next/shots/**", ".next/look/**", "node_modules/onnxruntime-node/**", "node_modules/typescript/**", "node_modules/@typescript/**"] },
};
export default config;
