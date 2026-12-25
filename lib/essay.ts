// The essay of a lesson: how long it is and which words of the lesson stand in it.
export const MAX_ESSAY = 2_000;
export const wordCount = (text: string) => (text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? []).length;
/** Words of the lesson that are used, also with an ending: "walk" in "walked", "city" in "cities". */
export function used(text: string, words: readonly string[]): string[] {
  const all = new Set((text.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g) ?? []));
  return words.filter((w) => { const s = w.toLowerCase(); if (s.includes(" ")) return ` ${text.toLowerCase().replace(/\s+/g, " ")} `.includes(s); const stem = s.replace(/[ey]$/, ""), last = s.at(-1)!; return all.has(s) || ["s", "es", "ed", "d", "ing", "er", "ers", "ly"].some((e) => all.has(s + e) || all.has(s + last + e)) || (stem !== s && ["ies", "ied", "ing", "ier", "iest", "ily"].some((e) => (s.endsWith("y") || e === "ing") && all.has(stem + e))); });
}
/** Single sentences, for the site's own check. */
export const sentences = (text: string) => (text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) ?? []).map((s) => s.trim()).filter((s) => /[A-Za-z]/.test(s));
