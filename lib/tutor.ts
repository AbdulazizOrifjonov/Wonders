// The AI teacher that works without the internet: it understands the request by rules and answers from the site's own
// dictionary, grammar and topics, so it cannot invent a translation. lib/agent.ts takes over when Claude is connected.
import { pairs, rules, slips, type Rule, type T3 } from "../content/grammar.ts";
import { pictures } from "../content/pictures.ts";
import { help } from "../content/support.ts";
import { topics } from "../content/topics.ts";
import { bases, brief, entries, exact, levelWords, suggest } from "./dictionary.ts";
import { gloss, LITTLE } from "./gloss.ts";
import { makeQuiz, shuffle } from "./practice.ts";
import type { Saved } from "./progress.ts";
import { repair, teach } from "./teach.ts";
import { norm, queryLangs } from "./text.ts";

export type Locale = "uz" | "ru" | "en";
export type Block =
  | { kind: "text"; text: string }
  | { kind: "examples"; items: [en: string, own: string][] }
  | { kind: "fix"; wrong: string; right: string }
  | { kind: "cards"; title: string; words: Saved[] }
  | { kind: "quiz"; items: { ask: string; options: string[]; right: number }[] }
  | { kind: "link"; href: string; label: string };
export type Reply = { blocks: Block[]; next: string[]; /** nothing here answers the question: another source may know more */ lost?: boolean; /** a task the site does best itself: cards, a quiz, help */ sure?: boolean };
export const MAX_MESSAGE = 1500;

const at = { uz: 0, ru: 1, en: 2 } as const;
const say = (t: T3, l: Locale) => t[at[l]];
const own = (w: { uz: string; ru: string }, l: Locale) => (l === "ru" ? w.ru || w.uz : w.uz || w.ru);
const text = (value: string): Block => ({ kind: "text", text: value });
const S = {
  hello: ["Salom! Men Wonders ustoziman. So'z so'rang, grammatika qoidasini tushuntiray, mavzu bo'yicha so'z beray yoki sizni sinab ko'ray.", "Привет! Я учитель Wonders. Спросите слово, правило, слова по теме или попросите проверить вас.", "Hello! I am the Wonders teacher. Ask me about a word or a grammar rule, get words on a topic, or let me test you."],
  thanks: ["Arzimaydi! Yana nimani o'rganamiz?", "Пожалуйста! Что учим дальше?", "You are welcome! What shall we learn next?"],
  lost: ["Buni tushunmadim. Men lug'at va qoidalar asosida javob beraman. Bunday so'rang:", "Я это не понял. Я отвечаю по словарю и правилам. Спросите так:", "I did not understand that. I answer from the dictionary and the grammar rules. Try asking like this:"],
  away: ["Bu savolning javobini Vikipediyadan olaman, u esa hozir javob bermayapti. Birozdan keyin qayta so'rang. So'zlar, qoidalar va hisob bo'yicha savollarga hozir ham javob beraman.", "Ответ на этот вопрос я беру из Википедии, а она сейчас не отвечает. Спросите ещё раз чуть позже. На вопросы о словах, правилах и счёте я отвечаю и сейчас.", "I take the answer to this from Wikipedia, and it is not responding at the moment. Please ask again a little later. I can still answer questions about words, grammar and sums."],
  unknown: ["Bu savolga ishonchli javob topa olmadim. Boshqacha so'z bilan so'rab ko'ring.", "Я не нашёл надёжного ответа на этот вопрос. Попробуйте спросить другими словами.", "I could not find a reliable answer to this. Try asking in other words."],
  words: ["Mana {n} ta so'z, mavzu: {x}. Kerakligini saqlang yoki hammasidan fleshkarta yasang.", "Вот слова ({n}), тема: {x}. Сохраните нужные или сделайте карточки из всех.", "Here are {n} words on {x}. Save the ones you need or make flashcards from all of them."],
  level: ["{x} daraja", "уровень {x}", "level {x}"], quiz: ["Keling, tekshiramiz. To'g'ri javobni bosing.", "Проверим. Нажмите верный ответ.", "Let us check. Press the right answer."], quizRule: ["Qaysi gap to'g'ri?", "Какое предложение верное?", "Which sentence is correct?"],
  fullRule: ["To'liq qoida va mashqlar", "Правило целиком и упражнения", "The full rule and exercises"], gram: ["Qaysi mavzuni tushuntiray?", "Какую тему объяснить?", "Which topic shall I explain?"], mistake: ["Ko'p uchraydigan xato:", "Частая ошибка:", "A common mistake:"], diff: ["{x}: farqi shunday.", "{x}: разница такая.", "{x}: here is the difference."],
  sentence: ["So'zma-so'z tarjimasi:", "Дословно:", "Word by word:"], hard: ["Shu gapdagi muhim so'zlar", "Важные слова из предложения", "Useful words from this sentence"], fine: ["Men biladigan xatolar topilmadi. Bu gap butunlay to'g'ri degani emas, lekin asosiy qoidalar joyida.", "Известных мне ошибок нет. Это не гарантия, но основные правила соблюдены.", "I found none of the mistakes I know. That is no guarantee, but the main rules are kept."],
  better: ["Bunday yozing:", "Напишите так:", "Write it like this:"], near: ["Bu so'z lug'atda yo'q. Balki shulardan biridir:", "Такого слова в словаре нет. Может быть, одно из этих:", "This word is not in the dictionary. Maybe one of these:"], none: ["Bu so'z lug'atda topilmadi. Imlosini tekshirib ko'ring.", "Слово не найдено. Проверьте написание.", "I could not find this word. Check the spelling."],
  also: ["Boshqa ma'nolari", "Другие значения", "Other meanings"], syn: ["Yaqin so'zlar", "Близкие слова", "Similar words"], open: ["To'liq sahifasi", "Полная страница", "Full page"], translator: ["Tarjimonda ochish", "Открыть в переводчике", "Open the translator"], level2: ["Darajasi", "Уровень", "Level"],
} satisfies Record<string, T3>;
const ask = { grammar: ["Artikllarni tushuntir", "Объясни артикли", "Explain the articles"], perfect: ["Present Perfect nima?", "Что такое Present Perfect?", "What is the Present Perfect?"], animals: ["Hayvonlar haqida 8 ta so'z", "8 слов о животных", "8 words about animals"], food: ["Taomlar haqida 10 ta so'z", "10 слов о еде", "10 words about food"], pair: ["say va tell farqi", "Разница между say и tell", "Difference between say and tell"], quiz: ["Meni sinab ko'r", "Проверь меня", "Test me"], check: ["Tekshir: He go to school every day", "Проверь: He go to school every day", "Check: He go to school every day"], topics: ["Grammatika mavzulari", "Темы грамматики", "Grammar topics"], forms: ["go fe'lining uch shakli", "Три формы глагола go", "Three forms of go"], against: ["big so'zining antonimi", "Антоним к слову big", "Opposite of big"], word: ["improve nima degani?", "Что значит improve?", "What does improve mean?"] } satisfies Record<string, T3>;
export const starters = (l: Locale) => [ask.animals, ask.perfect, ask.pair, ask.check, ask.quiz, ask.word].map((x) => say(x, l));
/** What to try next after any answer. */
const QUESTION = /\?\s*$|(?:^|\s)(?:kim|nima|nega|qachon|qayer\S*|qanday|qanaqa|qaysi|necha|nechta|qancha|кто|что|где|когда|почему|зачем|как|какой|какая|какое|какие|сколько|who|what|when|where|why|how|which)(?=\s|$)/i;
/** What to say when neither the site nor Wikipedia (`away`: it did not respond) has the answer. A question must not get a word-for-word translation instead. */
export function unanswered(message: string, l: Locale, mine: Reply, away: boolean): Reply {
  if (!QUESTION.test(message)) return mine;
  return away ? { blocks: [text(say(S.away, l))], next: [message.trim(), ...onwards(l)].slice(0, 4), lost: true } : { ...mine, blocks: [text(say(S.unknown, l)), ...mine.blocks.filter((b) => !(b.kind === "text" && b.text === say(S.lost, l)))] };
}
export const onwards = (l: Locale) => [ask.quiz, ask.food, ask.topics].map((x) => say(x, l));

type Theme = { title: { uz: string; ru: string; en: string }; words: { en: string; uz: string; ru: string }[]; find: RegExp };
const THEME: Record<string, RegExp> = {
  wild: /yovvoyi|дик\S* живот|wild/, animals: /hayvon|живот|animal|pets?(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))/u, fruit: /meva|фрукт|fruit/, vegetables: /sabzavot|овощ|vegetable/, food: /taom|ovqat|ichimlik|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))ед[аыеу](?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))едой(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|напит|food|drink|meal/u, small: /(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))qush|hasharot|птиц|насеком|birds?(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|insect/u, clothes: /kiyim|одежд|cloth/, house: /uy jihoz|mebel|вещ\S* в доме|мебел|furniture|things at home/, kitchen: /oshxona|кухн|kitchen/, transport: /transport|транспорт|машин|vehicle/, city: /shahar|город|city|town/, body: /(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))tana(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|a'zo|тел[ао](?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|части тела|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))body/u, sport: /sport|спорт/,
  market: /bozor|рынок|рынк|market|shopping/, journeys: /sayohat|путешеств|travel|journey/, home: /(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))oila|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))uy(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|семь|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))дом(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|дома(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|family|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))home(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))/u, health: /salomat|sog'liq|kasal|здоров|болезн|health|illness/, learning: /maktab|o'qish|школ|учёб|учеб|school|study/, work: /(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))ish(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|kasb|работ|професс|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))jobs?(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))work(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|profession/u, nature: /tabiat|ob-havo|природ|погод|nature|weather/, technology: /texnolog|kompyuter|технолог|компьютер|technolog|computer/,
};
const themes: Theme[] = Object.entries(THEME).flatMap(([id, find]) => { const g = pictures.find((x) => x.id === id) ?? topics.find((x) => x.id === id); return g ? [{ title: g.title, words: g.words, find }] : []; });

const cards = (title: string, words: Saved[]): Block => ({ kind: "cards", title, words });
export function wordsAbout(asked: string, count: number, l: Locale, random = Math.random): { title: string; words: Saved[] } | null {
  const m = norm(asked), level = /\b([abc][12])\b/.exec(m)?.[1].toUpperCase();
  const theme = themes.find((x) => x.find.test(m)), n = Math.max(3, Math.min(20, count));
  if (theme) return { title: theme.title[l], words: shuffle(theme.words, random).slice(0, n).map(({ en, uz, ru }) => ({ word: en, uz, ru })) };
  return level ? { title: say(S.level, l).replace("{x}", level), words: shuffle(levelWords(level), random).slice(0, n).map((w) => ({ word: w.word, uz: w.uz[0] ?? "", ru: w.ru[0] ?? "" })) } : null;
}
export function quiz(words: Saved[], l: Locale, count = 4, random = Math.random): Block | null {
  const extra = themes[0].words.map((w) => own(w, l)), made = makeQuiz(words.filter((w) => own(w, l)).map((w) => ({ prompt: w.word, answer: own(w, l) })), count, random, extra);
  return made.length ? { kind: "quiz", items: made.map((q) => ({ ask: q.prompt, options: q.options, right: q.correct })) } : null;
}
const ruleQuiz = (some: Rule[], l: Locale, random: () => number): Block => ({ kind: "quiz", items: some.map((r) => { const options = shuffle([r.right, r.wrong], random); return { ask: `${say(r.title, l)}. ${say(S.quizRule, l)}`, options, right: options.indexOf(r.right) }; }) });

/** Words used in the formulas, longest first, so that "fe'l-ing" is not cut by "fe'l". */
const TERMS: T3[] = [["qisqa so'roq", "вопрос-хвостик", "tag"], [": ichida", ": внутри", ": inside"], [": ustida", ": на поверхности", ": on a surface"], [": aniq joyda", ": в определённой точке", ": at a point"], ["enough + ot", "enough + существительное", "enough + noun"], ["(egasiz)", "(без подлежащего)", "(no subject)"], ["gap ", "предложение ", "sentence "], ["artiklsiz: umumiy ko'plik, sanalmaydigan ot", "без артикля: общее множественное, неисчисляемое", "no article: things in general, uncountable nouns"], ["birlikdagi sanaladigan ot", "исчисляемое в ед. числе", "one countable thing"], ["zamon bir qadam orqaga", "время сдвигается назад", "the tense moves back"], ["So'roq so'z + yordamchi fe'l", "Вопросительное слово + вспомогательный глагол", "Question word + helping verb"], ["fe'l (to siz)", "глагол без to", "verb without to"], ["fe'l-ing", "глагол-ing", "verb-ing"], ["fe'l", "глагол", "verb"], ["2-shakl", "2-я форма", "past form"], ["3-shakl", "3-я форма", "past participle"], ["aniq narsa", "известный предмет", "a known thing"], ["bajaruvchi", "исполнитель", "the doer"], ["sanalmaydigan", "неисчисляемое", "uncountable"], ["sanaladigan", "исчисляемое", "countable"], ["ikkalasi", "оба", "both"], ["predlog", "предлог", "preposition"], ["ko'plik", "мн. число", "several things"], ["birlik", "ед. число", "one thing"], ["kimga", "кому", "person"], ["odam:", "человек:", "person:"], ["narsa:", "предмет:", "thing:"], ["joy:", "место:", "place:"], ["qisqa:", "короткие:", "short:"], ["uzun:", "длинные:", "long:"], ["sifat", "прилагательное", "adjective"], [" ega ", " подлежащее ", " subject "]];
export const formula = (f: string, l: Locale) => (l === "uz" ? f : TERMS.reduce((x, t) => x.replaceAll(t[0], say(t, l)), f));
const explain = (r: Rule, l: Locale): Block[] => [text(`**${say(r.title, l)}**\n${say(r.rule, l)}\n${r.form.map((f) => `• ${formula(f, l)}`).join("\n")}`),
  { kind: "examples", items: r.examples.map(([en, uz, ru]) => [en, l === "ru" ? ru : l === "uz" ? uz : ""]) }, text(say(S.mistake, l)), { kind: "fix", wrong: r.wrong, right: r.right }, { kind: "link", href: `/grammar/${r.id}`, label: say(S.fullRule, l) }];

/** A word with its meanings, an example and near words. */
export function about(query: string, l: Locale): Block[] | null {
  const hits = exact(query, 12).filter((h) => h.uz.length + h.ru.length > 0), first = hits[0];
  if (!first) return null;
  if (first.lang !== "en") { const several = [...new Map(hits.filter((h) => h.lang === first.lang).map((h) => [h.word, h])).values()].slice(0, 5); return [text(`**${query}** → ${several.map((h) => h.word).join(", ")}`), cards(query, several.map((h) => ({ word: h.word, uz: h.uz[0] ?? "", ru: h.ru[0] ?? "" }))), { kind: "link", href: `/word/${encodeURIComponent(first.word)}`, label: `${say(S.open, l)}: ${first.word}` }]; }
  const same = entries(first.word).filter((e) => e.uz.length + e.ru.length > 0), main = same.find((e) => e.id === first.id) ?? same[0], mine = l === "ru" ? "ru" : "uz", kin = same.filter((e) => e.pos !== "name" || main.pos === "name"), all = [...new Set(kin.some((e) => e[mine].length) ? [main, ...kin].flatMap((e) => e[mine]) : [main, ...kin].flatMap((e) => (e.uz.length ? e.uz : e.ru)))].filter((x, i, a) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i), ipa = main.ipa.uk ?? main.ipa.any ?? main.ipa.us;
  const examples = same.flatMap((e) => e.senses).filter((s) => s.example && s.example.length < 110).sort((a, b) => Number(!!(l === "ru" ? b.ru : b.uz)) - Number(!!(l === "ru" ? a.ru : a.uz))).slice(0, 2);
  return [text([`**${main.word}**${ipa ? ` /${ipa.replace(/^\/|\/$/g, "")}/` : ""} · ${all[0]}`, main.level && `${say(S.level2, l)}: ${main.level}`, all.length > 1 && `${say(S.also, l)}: ${all.slice(1, 6).join(", ")}`, main.synonyms.length > 0 && `${say(S.syn, l)}: ${main.synonyms.slice(0, 5).join(", ")}`].filter(Boolean).join("\n")),
    ...(examples.length ? [{ kind: "examples", items: examples.map((s) => [s.example!, (l === "ru" ? s.ru : l === "uz" ? s.uz : "") ?? ""]) } as Block] : []), cards(main.word, [{ word: main.word, uz: main.uz[0] ?? "", ru: main.ru[0] ?? "" }]), { kind: "link", href: `/word/${encodeURIComponent(main.word)}`, label: say(S.open, l) }];
}

/** "olma ruscha nima?" is answered in Russian first, whatever language the learner reads. */
function inLanguage(query: string, asked: string, l: Locale): Block[] {
  const to = /ruscha|rus tili|по-русски|in russian/.test(asked) ? "ru" : /o'zbekcha|o'zbek tili|по-узбекски|in uzbek/.test(asked) ? "uz" : null, hits = exact(query, 12), from = hits[0]?.lang; if (!to || !from || from === to || (from === "en" && l === to)) return [];
  const words = [...new Set(hits.filter((h) => h.lang === from).flatMap((h) => h[to].slice(0, from === "en" ? 4 : 1)))].slice(0, 4); return words.length ? [text(`**${query}** → ${words.join(", ")}`)] : [];
}

const PAST: Record<string, string> = { went: "go", saw: "see", came: "come", did: "do", had: "have", ate: "eat", took: "take", made: "make", bought: "buy", knew: "know", got: "get", gave: "give", said: "say", found: "find", left: "leave", wrote: "write", told: "tell" };
const PART: Record<string, string> = { seen: "saw", gone: "went", been: "was", done: "did", eaten: "ate", taken: "took", written: "wrote", come: "came", given: "gave", known: "knew" };
const third = (v: string) => ({ have: "has", do: "does", go: "goes" })[v] ?? `${v}s`;
/** Looks for mistakes that can be seen from the shape of the sentence. */
export function correct(sentence: string): { right: string; notes: T3[] } {
  const notes: T3[] = []; let right = sentence.trim();
  for (const { find, fix, note } of slips) {
    const hit = find.exec(right); if (!hit) continue;
    if (fix.includes("{s}") && /\b(do|does|did|can|could|will|would|should|must|may|might|let|make|made|help|see|saw|hear|heard)\s*$/i.test(right.slice(0, hit.index))) continue; // "Does he go", "let it go"
    right = right.replace(find, fix.replace("{s}", third((hit[2] ?? "").toLowerCase())).replace("{base}", PAST[(hit[1] ?? "").toLowerCase()] ?? "").replace("{single}", (hit[1] ?? "").replace(/s$/, "")).replace("{past}", PART[(hit[2] ?? "").toLowerCase()] ?? hit[2] ?? "")); notes.push(note);
  }
  const more = repair(right); right = more.right; for (const n of more.notes) if (!notes.some((x) => x[2] === n[2])) notes.push(n);
  return { right: right.replace(/^[a-z]/, (c) => c.toUpperCase()), notes };
}

const HELLO = /^(assalomu? ?alaykum|salom|hello|hi|hey|привет|здравствуй\S*|добрый (день|вечер|утро))(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))/u, THANKS = /^(rahmat|raxmat|tashakkur|спасибо|thanks?|thank you)/;
const DIFF = /farq|разниц|отлича|difference|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))vs(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|qaysi biri/u, QUIZ = /(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))test(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|quiz|sina(b|sh|ng)?(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|mashq|imtihon|проверь меня|тест|викторин|потрениру|exercise|practi[cs]e with/u;
const COUNT = /so'z|слов|words?(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))/u, CHECK = /^(tekshir(ing|ib ber)?|to'g'ri(mi|la)?|check|correct|fix|проверь|исправь)(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))[:\s,-]*/ui;
const NOISE = /(nima degani|nimani anglatadi|ma'nosi(ni)?( nima)?|tarjimasi(ni)?( nima| ayt)?|qanday (bo'ladi|tarjima qilinadi|deyiladi|aytiladi)|(inglizcha|ruscha|o'zbekcha|(ingliz|rus|o'zbek) tili)(da|ga|si|siga|sini)?( (nima|qanday|qanaqa))?( (deyiladi|bo'ladi|aytiladi|aytamiz|deymiz|deydi))?|so'zi(ni|ning)?|degan(i)?|tarjima qil(ing)?|tushuntir(ing)?|menga|iltimos|что (значит|означает)( слово)?|как (будет|переводится|перевести|сказать)|(как )?(по-английски|по-русски|по-узбекски)( как)?( будет)?|переведи(те)?|перевод|на английск\S*|слово|what does|what is|what's|mean(ing)?( of)?|translat(e|ion)( of)?|how (?:do|would|can) (?:you|i) say|in (?:english|uzbek|russian)|the word|please)/gi;
/** "I goed home, to'g'rimi?" asks for a check at the end. */
const TAIL = /[\s,.:;"»”']*(?:shu |bu |bu gap |gap |это |is (?:this|it|that) )?(?:to'g'ri\s?mi|to'g'ri yozil\S*|xatomi|xato bormi|правильно(?: ли)?|верно(?: ли)?|есть ли ошибк\S*|correct|right)\s*\?*\s*$/i;
const TRANSLATE = /tarjima qil|tarjimasi|(inglizcha|ruscha|o'zbekcha)(ga|siga)?\s*(ayt|yoz|o'gir)|переве(ди|сти)|перевод|\btranslat/i, SHEET = /(?:^|\s)(?:shu |bu |quyidagi )?(?:gap(?:ini|ni)|matn(?:ini|ni)|jumla(?:sini|ni)|предложени[ея]|фраз[ау]|текст)(?=\s|$)/gi;
const ASKING = /\?\s*$|^(who|what|when|where|why|how|which|is|are|do|does|did|can|tell me|explain)\b/;
const HOWMANY: Record<string, number> = { besh: 5, "o'n": 10, yigirma: 20, пять: 5, десять: 10, двадцать: 20, five: 5, ten: 10, twenty: 20 };

export function reply(message: string, l: Locale, random: () => number = Math.random, recent: Saved[] = []): Reply {
  const raw = message.trim().slice(0, MAX_MESSAGE), m = norm(raw).replace(/[«»"“”]/g, " ").replace(/\s+/g, " ").trim(), next = (...x: T3[]) => x.map((y) => say(y, l));
  if (!m || (HELLO.test(m) && m.split(" ").length < 5)) return { blocks: [text(say(S.hello, l))], next: starters(l), sure: true };
  if (THANKS.test(m)) return { blocks: [text(say(S.thanks, l))], next: next(ask.quiz, ask.food, ask.topics), sure: true };

  const plainly = raw.replace(/[\u2019\u2018\u02bb\u02bc`]/g, "'"), tail = TAIL.test(plainly) && /^[\s"'«“A-Za-z]/.test(plainly), body = (tail ? plainly.replace(TAIL, "").replace(/^["'«“]/, "") : raw.replace(CHECK, "")).trim(), checking = (tail || CHECK.test(raw)) && /[a-z]+[^a-z]+[a-z]+/i.test(body) && queryLangs(body)[0] === "en", english = queryLangs(body)[0] === "en" && body.split(/\s+/).length > 2 && body.split(/[^A-Za-z']+/).filter((w) => LITTLE[w.toLowerCase()] || (w && exact(w, 1)[0]?.lang === "en")).length > body.split(/\s+/).length * 0.7;
  const left = raw.replace(NOISE, " ").replace(SHEET, " ").replace(/[?!.,:;«»"“”]/g, " ").replace(/\s+/g, " ").trim();
  const after = (r: Rule) => [...next(ask.quiz), ...shuffle(rules.filter((x) => x !== r), random).slice(0, 2).map((x) => say(x.title, l))];
  if (!checking) {
    // The buttons send whole titles, so those are matched first and always open the right thing.
    const topic = norm(left).replace(/^(the|a|an) /, ""), named = rules.find((r) => r.title.some((x) => norm(x) === norm(raw) || norm(x) === topic)); // "What is Present Perfect?", too
    if (named) return { blocks: explain(named, l), next: after(named), sure: true };
    const how = help.find((h) => h.ask.some((x) => norm(x) === norm(raw))) ?? help.find((h) => h.find.test(m));
    if (how) return { blocks: [text(`**${say(how.ask, l)}**\n${say(how.answer, l)}`), ...(how.href && how.go ? [{ kind: "link", href: how.href, label: say(how.go, l) } as Block] : [])], next: next(ask.animals, ask.quiz), sure: true };

    const taught = teach(raw, l, random);
    if (taught) { const q = taught.test ? quiz(recent.length >= 4 ? recent : wordsAbout("a1", 12, l, random)!.words, l, 4, random) : null; return { blocks: [...taught.blocks, ...(q ? [q] : [])], next: next(ask.quiz, ask.forms, ask.against, ask.word).filter((x) => norm(x) !== norm(raw)).slice(0, 3), sure: true }; }

    const spoken = new Set(m.split(/[^\p{L}']+/u)), pair = pairs.map((p) => ({ p, n: p.words.filter((w) => spoken.has(w)).length })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n)[0]?.p;
    if (pair && (DIFF.test(m) || spoken.size <= 4)) return { blocks: [text(`**${say(S.diff, l).replace("{x}", pair.words.join(" / "))}**\n${say(pair.note, l)}`), { kind: "examples", items: pair.examples.map(([en, uz, ru]) => [en, l === "ru" ? ru : l === "uz" ? uz : ""]) }, cards(pair.words.join(", "), pair.words.map(brief))], next: next(ask.quiz, ask.topics, ask.perfect) };
    if (DIFF.test(m)) { const two = [...spoken].filter((w) => /^[a-z]{2,}$/.test(w) && !/^(difference|between|what|the|is|and|va|vs)$/.test(w) && exact(w, 1)[0]?.lang === "en").slice(0, 2); if (two.length === 2) return { blocks: two.flatMap((w) => (about(w, l) ?? []).filter((b) => b.kind !== "link")), next: next(ask.pair, ask.quiz) }; }

    const rule = rules.find((r) => r.keys.test(m)), test = QUIZ.test(m);
    if (test) {
      if (rule) return { blocks: [text(say(S.quiz, l)), ruleQuiz([rule], l, random)], next: next(ask.quiz, ask.topics), sure: true };
      const list = wordsAbout(m, 12, l, random)?.words ?? (recent.length >= 4 ? recent : wordsAbout("a1", 12, l, random)!.words), q = /grammat|граммат|grammar/.test(m) ? null : quiz(list, l, 4, random);
      return { blocks: [text(say(S.quiz, l)), q ?? ruleQuiz(shuffle(rules, random).slice(0, 4), l, random)], next: next(ask.quiz, ask.animals, ask.topics), sure: true };
    }
    if (/^(grammat|граммат|grammar)|grammat\S* (mavzu|qoida)|темы грамматики|grammar (topics|rules)/.test(m) && !rule) return { blocks: [text(say(S.gram, l))], next: rules.map((r) => say(r.title, l)), sure: true };
    // A question about English in English is not a sentence to be corrected.
    if (rule && (!english || /^(when|how|why|what|which|explain)\b.*\b(use|used|rule|difference|between|form)\b|^(the )?difference between/.test(m))) return { blocks: explain(rule, l), next: after(rule) };
    if (left && left !== raw && left.split(" ").length <= 3) { const found = about(left, l); if (found) return { blocks: [...inLanguage(left, m, l), ...found], next: next(ask.quiz, ask.animals, ask.perfect) }; } // "what does improve mean" is a question, not a sentence to correct

    if (COUNT.test(m) || /haqida|про |about/.test(m)) {
      const n = Number(/\d+/.exec(m.replace(/\b[abc][12]\b/, ""))?.[0]) || HOWMANY[Object.keys(HOWMANY).find((k) => m.includes(k)) ?? ""] || 10, list = wordsAbout(m, n, l, random) ?? (/\d|yangi|нов|new/.test(m) ? wordsAbout("a2", n, l, random) : null);
      if (list) return { blocks: [text(say(S.words, l).replace("{n}", String(list.words.length)).replace("{x}", list.title)), cards(list.title, list.words)], next: next(ask.quiz, ask.food, ask.animals), sure: true };
    }
  }
  if (checking || english) {
    const { right, notes } = correct(body), pieces = gloss(body), done = new Set<string>(), hard = pieces.filter((p) => p.word && !LITTLE[norm(p.text)] && (p.uz || p.ru) && !done.has(p.word) && done.add(p.word)).slice(0, 8);
    const literal = pieces.filter((p) => p.word && (l === "ru" ? p.ru : p.uz)).map((p) => `${p.text}: ${l === "ru" ? p.ru : p.uz}`).join(" · ");
    return { blocks: [...(notes.length ? [text(say(S.better, l)), { kind: "fix", wrong: body, right } as Block, text(notes.map((n) => `• ${say(n, l)}`).join("\n"))] : checking ? [text(say(S.fine, l))] : []), ...(literal && l !== "en" ? [text(`${say(S.sentence, l)}\n${literal}`)] : []), ...(hard.length ? [cards(say(S.hard, l), hard.map((p) => ({ word: p.word!, uz: p.uz ?? "", ru: p.ru ?? "" })))] : [])], next: next(ask.quiz, ask.topics, ask.pair), lost: !checking && ASKING.test(m) };
  }

  const wanted = left || m, translating = TRANSLATE.test(m);
  if (wanted.split(" ").length <= 4) {
    const found = about(wanted, l) ?? (wanted.includes(" ") ? null : bases(wanted).map((b) => about(b, l)).find(Boolean));
    if (found) return { blocks: found, next: next(ask.quiz, ask.animals, ask.perfect) };
    if (!wanted.includes(" ")) { const near = suggest(wanted, 4); return { blocks: [text(say(near.length ? S.near : S.none, l))], next: near.length ? near : starters(l), lost: true }; }
  }
  const pieces = gloss(wanted).filter((p) => p.word && !LITTLE[norm(p.word)]);
  if (pieces.length > 1) return { blocks: [text(`${say(S.sentence, l)}\n${pieces.map((p) => `${p.text}: ${queryLangs(p.text)[0] === "en" && exact(p.text, 1)[0]?.lang === "en" ? own({ uz: p.uz ?? "", ru: p.ru ?? "" }, l) : p.word}`).join(" · ")}`), cards(say(S.hard, l), [...new Map(pieces.map((p) => [p.word!, { word: p.word!, uz: p.uz ?? "", ru: p.ru ?? "" }])).values()].slice(0, 8)), { kind: "link", href: "/translate", label: say(S.translator, l) }], next: next(ask.quiz, ask.word), lost: !translating };
  return { blocks: [text(say(S.lost, l))], next: starters(l), lost: true };
}
