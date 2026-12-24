// Dictionary forms a changed Uzbek or Russian word may come from. Guesses are cheap: only those in the dictionary are used.
const UZ_NOUN = ["larining", "lariga", "larida", "laridan", "larini", "larim", "laring", "lari", "lar", "imizning", "imiz", "ingiz", "ining", "iga", "ida", "idan", "ini", "ning", "gacha", "dagi", "dan", "da", "ga", "ka", "qa", "ni", "im", "ing", "si", "i", "m", "ng"];
const UZ_VERB = ["yapmiz", "yapman", "yapsiz", "yapsan", "yapti", "yaptilar", "moqda", "moqchi", "ganman", "ganmiz", "gansan", "ganlar", "gan", "kan", "qan", "adilar", "aman", "amiz", "asan", "asiz", "adi", "ydilar", "yman", "ymiz", "ysan", "ysiz", "ydi", "dingiz", "dilar", "dim", "dik", "ding", "di", "tim", "ti", "sam", "sang", "sa", "ing", "ib", "ish", "a", "y", "b"];
const RU: [string[], string[]][] = [ // endings to take off, endings of the dictionary form to try
  [["ого", "его", "ому", "ему", "ыми", "ими", "ая", "яя", "ое", "ее", "ые", "ие", "ую", "юю", "ым", "им", "ых", "их", "ом", "ем", "ой", "ей"], ["ый", "ий", "ой"]],
  [["ами", "ями", "ах", "ях", "ам", "ям", "ов", "ев", "ей", "ой", "ом", "ем", "ью", "ы", "и", "а", "я", "у", "ю", "е", "о", "ь"], ["", "а", "я", "о", "е", "ь", "й"]],
  [["ешь", "ишь", "ете", "ите", "ла", "ло", "ли", "л", "ет", "ит", "ют", "ут", "ат", "ят", "ем", "им", "ю", "у", "й"], ["ть", "ить", "ать", "еть", "ться", "ти"]],
  [["лась", "лось", "лись", "лся", "ется", "ится", "ются", "утся", "ятся", "юсь", "усь"], ["ться", "иться", "аться"]],
];

export function stems(word: string, lang: "uz" | "ru"): string[] {
  const found = new Set<string>();
  if (lang === "ru") {
    for (const [off, on] of RU) for (const end of off) if (word.endsWith(end) && word.length - end.length >= 3) for (const tail of on) found.add(word.slice(0, -end.length) + tail);
  } else {
    let left = [word];
    for (let round = 0; round < 3; round++) left = left.flatMap((w) => UZ_NOUN.filter((end) => w.endsWith(end) && w.length - end.length >= 3).map((end) => w.slice(0, -end.length))).filter((w) => {
      const isNew = !found.has(w);
      found.add(w);
      if (w.endsWith("g'")) found.add(w.slice(0, -2) + "q"); else if (w.endsWith("g")) found.add(w.slice(0, -1) + "k"); // qishlog'im, yuragim
      return isNew;
    });
    for (const end of UZ_VERB) if (word.endsWith(end) && word.length - end.length >= 2) found.add(word.slice(0, -end.length) + "moq");
  }
  found.delete(word);
  return [...found];
}

/** Letters to change, add, remove or swap; stops counting above `max`. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    before = last; last = row;
  }
  return last[b.length];
}
