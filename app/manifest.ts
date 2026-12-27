import type { MetadataRoute } from "next";

/** The number makes a phone that has the app already take the new sign too. */
const SIGN = "?v=3";
/** What a phone needs to install the site as an app: a sign, a name, and the whole screen for itself. An iPhone has no "fullscreen" and takes the next one. */
export default function manifest(): MetadataRoute.Manifest {
  const pic = (name: string, size: number, purpose: "any" | "maskable") => ({ src: `/app/${name}-${size}.png${SIGN}`, sizes: `${size}x${size}`, type: "image/png", purpose });
  const way = (name: string, url: string) => ({ name, url, icons: [pic("icon", 192, "any")] });
  return {
    id: "/", start_url: "/", scope: "/", name: "Wonders", short_name: "Wonders", lang: "en", categories: ["education", "books"],
    description: "English, Uzbek and Russian dictionary, exercises and an AI teacher",
    display: "fullscreen", display_override: ["fullscreen", "standalone"], background_color: "#eef4ff", theme_color: "#a4c3fb",
    icons: [pic("icon", 192, "any"), pic("icon", 512, "any"), pic("full", 192, "maskable"), pic("full", 512, "maskable")],
    shortcuts: [way("Word Battle", "/battle"), way("Search", "/search"), way("AI teacher", "/tutor"), way("Translator", "/translate")],
  };
}
