// Dictionary forms a changed Uzbek or Russian word may come from. Guesses are cheap: only those in the dictionary are used.
const UZ_NOUN = ["larining", "lariga", "larida", "laridan", "larini", "larim", "laring", "lari", "lar", "imizning", "imiz", "ingiz", "ngiz", "miz", "ining", "iga", "ida", "idan", "ini", "ning", "gacha", "dagi", "dan", "da", "ga", "ka", "qa", "ni", "im", "ing", "si", "i", "m", "ng", "niki", "man", "san", "siz", "dir", "mi", "chi", "roq", "dek", "day"];
/** The endings of an Uzbek verb, put together from their parts: "kelma-yap-man", "bor-gan-imiz-da". */
const WHO = ["man", "san", "miz", "siz", ""], OF = ["im", "ing", "i", "imiz", "ingiz", "lari", ""], CASE = ["ni", "ga", "da", "dan", "ning", ""];
const join = (...parts: string[][]) => parts.reduce((all, part) => all.flatMap((a) => part.map((b) => a + b)));
const UZ_VERB = [...new Set([
  ...join(["y", "a", ""], ["man", "san", "miz", "siz", "di", "dilar", "digan"]), ...join(["yap", "yotib", "ayotib", "yotir"], ["man", "san", "miz", "siz", "ti", "tilar", "di"]), ...join(["moqda", "moqchi"], WHO),
  ...join(["di"], ["m", "ng", "k", "ngiz", "lar", "nglar", ""]), ...join(["ti"], ["m", ""]), ...join(["gan", "kan", "qan"], [...WHO, "lar"]), ...join(["gan", "kan", "qan", "ayotgan", "yotgan"], OF, CASE), ...join(["ib", "b"], ["man", "san", "miz", "siz", "di", "dilar", ""]),
  ...join(["sa"], ["m", "ng", "k", "ngiz", "lar", ""]), ...join(["ish", "sh"], OF, CASE), "ing", "ng", "inglar", "nglar", "sin", "sinlar", "ay", "y", "aylik", "ylik", "a", "gin", "gach", "guncha", "gani", "gali", "ar", "r", "arman", "armiz", "s", "sdan", "slik", "uvchi", "vchi", "ingiz",
])].filter(Boolean).sort((a, b) => b.length - a.length);
/** Two letters are too few for a guess, but these are words. */
const TINY = new Set(["uy", "oy", "it", "ot", "un", "er", "ov", "ip", "iz", "el", "ol", "os", "oq", "ko'"]);
const VOWELS = /[aeiou]/;
/** Russian words whose forms cannot be guessed from the ending. */
const ODD: Record<string, string> = Object.fromEntries(`идти: иду идет идут идем идешь идете шел шла шло шли;пойти: пошел пошла пошло пошли пойду пойдет пойдем пойдут;прийти: пришел пришла пришли приду придет придут;уйти: ушел ушла ушли уйду уйдет;найти: нашел нашла нашли найду найдет;выйти: вышел вышла вышли выйду выйдет;войти: вошел вошла вошли войду;зайти: зашел зашла зашли;дойти: дошел дошла дошли;ехать: еду едет едем едут едешь;поехать: поеду поедет поедем поедут;ребенок: дети детей детям детьми детях ребенка ребенку ребенком;люди: людей людям людьми людях;быть: был была было были буду будет будем будут будешь будете;год: лет;мочь: могу может можем могут можешь можете мог могла могли;хотеть: хочу хочет хочешь хотим хотят хотите;есть: ем ест едим едят ешь ел ела ели;дать: дам даст дадим дадут дашь;видеть: вижу;сидеть: сижу;писать: пишу пишет пишут пишем пишешь пишете;любить: люблю;спать: сплю спит спят;пить: пью пьет пьют пьем;жить: живу живет живут живем живешь;брать: беру берет берут;взять: возьму возьмет возьмут;сказать: скажу скажет скажут скажи скажите;искать: ищу ищет ищут;купить: куплю;готовить: готовлю;ждать: жду ждет ждут;звать: зову зовет зовут;петь: пою поет поют;мыть: мою моет моют;помочь: помогу поможет помогут помог помогла помогли;стать: стану станет станут стал стала стали;хороший: лучше лучший лучшая;плохой: хуже худший;большой: больше;маленький: меньше;друг: друзья друзей друзьям друзьями друзьях;брат: братья братьев братьям;сын: сыновья сыновей;время: времени временем времена;имя: имени именем имена;день: дня дни дней дню дням;отец: отца отцу отцом отцы;мать: матери матерью;дочь: дочери дочерью;конец: конца концу концом;я: меня мне мной;ты: тебя тебе тобой;он: его ему ним нем;она: ее ей ней нее;мы: нас нам нами;вы: вас вам вами;они: их им ими них`
  .split(";").flatMap((line) => { const [word, forms] = line.split(": "); return forms.split(" ").map((f) => [f, word]); }));
const RU: [string[], string[]][] = [ // endings to take off, endings of the dictionary form to try
  [["ого", "его", "ому", "ему", "ыми", "ими", "ая", "яя", "ое", "ее", "ые", "ие", "ую", "юю", "ым", "им", "ых", "их", "ом", "ем", "ой", "ей"], ["ый", "ий", "ой"]],
  [["ами", "ями", "ах", "ях", "ам", "ям", "ов", "ев", "ей", "ой", "ом", "ем", "ью", "ы", "и", "а", "я", "у", "ю", "е", "о", "ь"], ["", "а", "я", "о", "е", "ь", "й"]],
  [["ешь", "ишь", "ете", "ите", "ла", "ло", "ли", "л", "ет", "ит", "ют", "ут", "ат", "ят", "ем", "им", "ю", "у", "й"], ["ть", "ить", "ать", "еть", "ться", "ти"]],
  [["лась", "лось", "лись", "лся", "ется", "ится", "ются", "утся", "ятся", "юсь", "усь"], ["ться", "иться", "аться"]],
];

export function stems(word: string, lang: "uz" | "ru"): string[] {
  const found = new Set<string>();
  if (lang === "ru") {
    if (ODD[word]) return [ODD[word]];
    for (const [off, on] of RU) for (const end of off) if (word.endsWith(end) && word.length - end.length >= 3) for (const tail of on) found.add(word.slice(0, -end.length) + tail);
  } else {
    const cut = (w: string, end: string) => w.endsWith(end) && (w.length - end.length >= 3 || TINY.has(w.slice(0, -end.length)));
    let left = [word];
    for (let round = 0; round < 3; round++) left = left.flatMap((w) => UZ_NOUN.filter((end) => cut(w, end)).map((end) => w.slice(0, -end.length))).filter((w) => {
      const isNew = !found.has(w), n = w.length;
      found.add(w);
      if (w.endsWith("g'")) found.add(w.slice(0, -2) + "q"); else if (w.endsWith("g")) found.add(w.slice(0, -1) + "k"); // qishlog'im, yuragim
      if (n > 2 && /[a-z]/.test(w[n - 1]) && !VOWELS.test(w[n - 1]) && !VOWELS.test(w[n - 2])) for (const v of "iua") found.add(w.slice(0, -1) + v + w[n - 1]); // singlim, burnim, shahrim
      return isNew;
    });
    const stem = (w: string) => { found.add(w + "moq"); if (/[iu]l$|in$/.test(w) && w.length > 4) found.add(w.slice(0, -2) + "moq"); }; // yozilgan
    for (const end of UZ_VERB) if (word.endsWith(end) && word.length - end.length >= 2) { const w = word.slice(0, -end.length); stem(w); if (w.endsWith("ma") && w.length > 3) stem(w.slice(0, -2)); } // kelmadi
    if (word.endsWith("ma") && word.length > 4) found.add(word.slice(0, -2) + "moq");
  }
  found.delete(word);
  return [...found];
}

/** Letters that are taken for each other by somebody who writes as they hear, and how little that means. The apostrophe of o' and g' is left out the most often. */
const ALIKE = [[0.3, "xh qk щш"], [0.4, "uo bp dt zs gk оа еи бп дт зс гк вф ыи цс жш"], [0.5, "ie ea ao ey iy ck cs vw vf jg qg xk йи эе яа юу"]] as const;
const LETTERS = "?abcdefghijklmnopqrstuvwxyz' -абвгдежзийклмнопрстуфхцчшщъыьэюя0123456789", SIZE = LETTERS.length, NUMBER = new Map([...LETTERS].map((c, i) => [c, i])), codes = (s: string) => Array.from(s, (c) => NUMBER.get(c) ?? 0);
const COST = new Float32Array(SIZE * SIZE).fill(1); for (let i = 1; i < SIZE; i++) COST[i * SIZE + i] = 0;
for (const [cost, pairs] of ALIKE) for (const p of pairs.split(" ")) { const [a, b] = codes(p); COST[a * SIZE + b] = COST[b * SIZE + a] = cost; }
/** What it costs to leave a letter out: little for an apostrophe, one of two equal letters or an h that nobody hears. */
const lost = (s: string, i: number) => (/[' -]/.test(s[i]) ? 0.25 : s[i] === s[i - 1] || s[i] === s[i + 1] || (s[i] === "h" && /[wcstgpr]/.test(s[i - 1] ?? "")) ? 0.4 : /[hьъ]/.test(s[i]) ? 0.5 : /[aeiouyаеиоуыэюя]/.test(s[i]) ? 0.8 : 1);
/** Finds the words of a list that a misspelled one is close to; a real mistake counts about 1. The letters are kept as numbers: tens of thousands of words are compared while somebody is typing. */
export function speller(list: string[]): (typed: string, max: number) => { at: number; d: number }[] {
  const from = new Uint32Array(list.length + 1); list.forEach((w, i) => { from[i + 1] = from[i] + w.length; });
  const letter = new Uint8Array(from[list.length]), gone = new Float32Array(from[list.length]); list.forEach((w, i) => { codes(w).slice(0, w.length).forEach((c, j) => { letter[from[i] + j] = c; gone[from[i] + j] = lost(w, j); }); });
  return (typed, max) => {
    const t = codes(typed), out = t.map((_, i) => lost(typed, i)), n = t.length, found: { at: number; d: number }[] = []; let a = new Float32Array(64), b = new Float32Array(64), c = new Float32Array(64);
    for (let w = 0; w < list.length; w++) {
      const start = from[w], m = from[w + 1] - start; if (m > n + 3 || m < n - 3 || m > 60) continue;
      b[0] = 0; for (let j = 1; j <= m; j++) b[j] = b[j - 1] + gone[start + j - 1]; let i = 1;
      for (; i <= n; i++) {
        const x = t[i - 1], off = out[i - 1]; let least = (c[0] = b[0] + off);
        for (let j = 1; j <= m; j++) {
          const y = letter[start + j - 1]; let d = b[j - 1] + COST[x * SIZE + y]; const up = b[j] + off, left = c[j - 1] + gone[start + j - 1]; if (up < d) d = up; if (left < d) d = left;
          if (i > 1 && j > 1 && x === letter[start + j - 2] && t[i - 2] === y && a[j - 2] + 0.6 < d) d = a[j - 2] + 0.6; // two letters in each other's place
          c[j] = d; if (d < least) least = d;
        }
        if (least > max) break; const old = a; a = b; b = c; c = old;
      }
      if (i > n && b[m] <= max) found.push({ at: w, d: b[m] });
    }
    return found;
  };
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
