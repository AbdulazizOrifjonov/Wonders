// Same rules as scripts/textnorm.py: the build and the search must agree on every spelling.
export const LANGS = ["en", "uz", "ru"] as const;
export type Lang = (typeof LANGS)[number];

export function norm(text: string): string {
  return text.normalize("NFD").replace(/[\u0300\u0301]/g, "").normalize("NFC").toLowerCase()
    .replace(/[\u2019\u2018\u02bb\u02bc`\u00b4\u02b9]/g, "'").replace(/ё/g, "е").trim().replace(/\s+/g, " ");
}

export function queryLangs(query: string): Lang[] {
  const q = query.toLowerCase();
  if (/[ўқғҳ]/.test(q)) return ["uz"];
  return /[\u0400-\u04ff]/.test(q) ? ["ru", "uz"] : ["en", "uz"];
}

const LATIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "s", ч: "ch", ш: "sh", ъ: "'", ь: "", э: "e",
  ю: "yu", я: "ya", ў: "o'", қ: "q", ғ: "g'", ҳ: "h", ы: "i", щ: "sh",
};

export function uzToLatin(text: string): string {
  let prev = "";
  return [...text.normalize("NFC").toLowerCase()].map((ch) => {
    const out = ch === "е" ? (!/\p{L}/u.test(prev) || "аеёиоуўэюяъь".includes(prev) ? "ye" : "e") : (LATIN[ch] ?? ch);
    prev = ch;
    return out;
  }).join("");
}
