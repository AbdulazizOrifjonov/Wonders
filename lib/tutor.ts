// The AI teacher that works without the internet: it understands the request by rules and answers from the site's own
// dictionary, grammar and topics, so it cannot invent a translation. lib/agent.ts takes over when Claude is connected.
import { follows, pairs, rules, slips, type Rule, type T3 } from "../content/grammar.ts";
import { pictures } from "../content/pictures.ts";
import { help } from "../content/support.ts";
import { basics, chats, lists } from "../content/talk.ts";
import { school } from "../content/school.ts";
import { advice, myself } from "../content/advice.ts";
import { kinds } from "../content/lessons.ts";
import { topics } from "../content/topics.ts";
import { bases, brief, entries, exact, isSentence, levelWords, suggest } from "./dictionary.ts";
import { gloss, LITTLE } from "./gloss.ts";
import { answerWhy, compare, drill, explain, formOf, further, more, nameOf, reason, simpler, titled } from "./lesson.ts";
import type { Mood } from "./mood.ts";
import { makeQuiz, shuffle } from "./practice.ts";
import type { Saved } from "./progress.ts";
import { begin, seen, state } from "./sentence.ts";
import { rough } from "./rough.ts";
import { repair, teach } from "./teach.ts";
import { norm, queryLangs, type Lang } from "./text.ts";
import type { Heard } from "./tongue.ts";
import { lessonOf, MORE, named, ruleIn, TELL, tensesIn, twoIn, WHY, whyOf } from "./understand.ts";

export type Locale = "uz" | "ru" | "en";
export type Block =
  | { kind: "text"; text: string; /** what a voice reads instead of the text; empty: nothing */ say?: string; /** how the teacher feels about it */ feel?: Mood; /** which of its words are English, for a text the site did not write itself */ heard?: Heard }
  | { kind: "examples"; items: [en: string, own: string][]; /** a story: read to its end */ whole?: boolean }
  | { kind: "fix"; wrong: string; right: string }
  | { kind: "cards"; title: string; words: Saved[] }
  | { kind: "quiz"; items: { ask: string; options: string[]; right: number }[] }
  | { kind: "link"; href: string; label: string };
export type Reply = { blocks: Block[]; next: string[]; /** nothing here answers the question: another source may know more */ lost?: boolean; /** the main words of such a question in English */ keys?: string[]; /** a task the site does best itself: cards, a quiz, help */ sure?: boolean; /** small talk, or a short word about what was said before: the AI, when it is there, answers it out of the talk itself */ talk?: boolean };
export const MAX_MESSAGE = 1500;

const at = { uz: 0, ru: 1, en: 2 } as const;
const say = (t: T3, l: Locale) => t[at[l]], one = <T>(all: T[], random: () => number): T => all[Math.floor(random() * all.length) % all.length];
const own = (w: { uz: string; ru: string }, l: Locale) => (l === "ru" ? w.ru || w.uz : w.uz || w.ru);
const text = (value: string, aloud?: string): Block => ({ kind: "text", text: value, ...(aloud === undefined ? {} : { say: aloud }) });
/** Said in several ways, as people do. */
const HELLOS: T3[] = [
  ["Salom! Men Wonders ustoziman. Bugun nimani o'rganamiz: so'zmi, grammatikami yoki shunchaki gaplashamizmi?", "Привет! Я учитель Wonders. Чем займёмся сегодня: словами, грамматикой или просто поговорим?", "Hi! I'm the Wonders teacher. What shall we do today: words, grammar, or just a chat?"],
  ["Salom, kelganingiz yaxshi bo'ldi! Biror so'z yoki qoida qiynayaptimi? Ayting, birga ko'ramiz.", "Привет, рад вас видеть! Какое-то слово или правило не даётся? Скажите, разберёмся вместе.", "Hi, good to see you! Is there a word or a rule that bothers you? Tell me and we'll look at it together."],
  ["Salom! Qalaysiz? Xohlasangiz, bugun yangi so'zlardan boshlaymiz yoki bilganlaringizni sinab ko'ramiz.", "Привет! Как вы? Хотите, начнём с новых слов или проверим то, что вы уже знаете.", "Hello! How are you? We could start with some new words, or test what you already know."],
], THANKED: T3[] = [
  ["Arzimaydi! Yana savol bo'lsa, bemalol so'rayvering.", "Пожалуйста! Будут ещё вопросы, спрашивайте смело.", "You're welcome! Ask away if anything else comes up."],
  ["Arzimaydi, sizga ham rahmat! Davom etamizmi?", "Не за что, и вам спасибо! Продолжим?", "My pleasure, and thank you! Shall we go on?"],
  ["Arzimaydi! Yaxshi o'rganyapsiz, shu zaylda davom eting.", "Пожалуйста! У вас хорошо получается, продолжайте так же.", "You're welcome! You're doing well, keep it up."],
];
const S = {
  lost: ["Savolingizni to'liqroq yozib yuboring, shunda aniq javob beraman. Masalan, bunday so'rash mumkin:", "Напишите вопрос чуть подробнее, и я отвечу точно. Например, можно спросить так:", "Tell me a little more and I will give you an exact answer. For example, you can ask like this:"],
  away: ["Bu savolning javobini Vikipediyadan olaman, u esa hozir javob bermayapti. Birozdan keyin qayta so'rang. So'zlar, qoidalar va hisob bo'yicha savollarga hozir ham javob beraman.", "Ответ на этот вопрос я беру из Википедии, а она сейчас не отвечает. Спросите ещё раз чуть позже. На вопросы о словах, правилах и счёте я отвечаю и сейчас.", "I take the answer to this from Wikipedia, and it is not responding at the moment. Please ask again a little later. I can still answer questions about words, grammar and sums."],
  off: ["Bunga internetsiz aniq javob berolmayman. Aloqa tiklanganda yana so'rang. So'zlar, qoidalar, tarjima va hisobni esa hozir ham bemalol so'rayvering.", "Без интернета я не отвечу на это точно. Спросите ещё раз, когда связь вернётся. А о словах, правилах, переводе и счёте спрашивайте и сейчас.", "I can't answer this properly without the internet. Ask me again when you're back online. Words, grammar, translations and sums I can do right now."],
  rough: ["Internetsiz tarjima taxminiy, aniqrog'ini Tarjimonda ko'ring.", "Без интернета перевод приблизительный, точнее будет в Переводчике.", "Without the internet this is a rough translation; the Translator gives a better one."],
  unknown: ["Bu savolga tayyor javobim yo'q, taxmin qilib chalg'itmayman. Savolga bir-ikki so'z qo'shing, masalan kim, qachon yoki qaysi fan, shunda aniqroq qidiraman. Shu mavzuda hozir mana bularni ayta olaman:", "Готового ответа у меня нет, а гадать и вводить вас в заблуждение не хочу. Добавьте слово-другое, например кто, когда или какой предмет, и я поищу точнее. Вот что могу рассказать прямо сейчас:", "I have no ready answer to this, and I will not guess. Add a word or two, such as who, when or which subject, and I will look again. Here is what I can tell you now:"],
  short: ["Yaxshi savol, to'g'ri tuzilgan. Unga qisqa javob shunday beriladi, endi o'zingiz haqingizda ayting:", "Хороший вопрос, и построен верно. Коротко на него отвечают так, а теперь скажите о себе:", "A good question, and correctly made. The short answers are these; now answer for yourself:"], question: ["Savol to'g'ri tuzilgan. Endi unga inglizcha javob berib ko'ring, men tekshiraman.", "Вопрос построен верно. Попробуйте ответить на него по-английски, а я проверю.", "The question is correctly made. Now try to answer it in English, and I will check you."],
  state: ["Nega bunday? O'zbekchada his va holat fe'l bilan ham aytiladi, inglizchada esa be fe'li va sifat bilan: {be} + {x}. Shuning uchun be tushib qolmaydi: «{no}» xato bo'ladi.", "Почему так? Чувства и состояния в английском передаёт глагол be с прилагательным: {be} + {x}. Поэтому be пропускать нельзя: «{no}» это ошибка.", "Why? English says how one feels with be and an adjective: {be} + {x}. So be cannot be left out: '{no}' is wrong."],
  begin: ["Bu gap uchun **{x}** kerak. Shunday boshlang: **{y}** …", "Здесь нужно время **{x}**. Начните так: **{y}** …", "This needs the **{x}**. Begin like this: **{y}** …"],
  good: ["Yaxshi gap, men biladigan xatolar yo'q.", "Хорошее предложение, известных мне ошибок нет.", "A good sentence, and none of the mistakes I know."], tense: ["Bu yerda **{x}** ishlatilgan, belgisi: **{y}**.", "Здесь **{x}**, признак: **{y}**.", "This is the **{x}**; the sign is **{y}**."], go: ["Davom eting: shu haqda yana bitta inglizcha gap ayting, men tekshiraman.", "Продолжайте: скажите об этом ещё одно предложение по-английски, а я проверю.", "Go on: say one more sentence about it, and I will check it."],
  ready: ["Ajoyib! Nimadan boshlaymiz? Mavzu nomini ayting yoki quyidagilardan birini tanlang.", "Отлично! С чего начнём? Назовите тему или выберите из списка.", "Great! Where shall we start? Name a topic or choose one of these."],
  which: ["Qaysi mavzuni nazarda tutyapsiz? Nomini ham yozing, masalan: «Nega he goes deymiz?» yoki «Artikllarga yana misol».", "О какой теме вы спрашиваете? Напишите её название, например: «Почему he goes?» или «Ещё примеры на артикли».", "Which topic do you mean? Add its name, for example: 'Why do we say he goes?' or 'More examples of articles'."],
  words: ["Mana {n} ta so'z, mavzu: {x}. Kerakligini saqlang yoki hammasidan fleshkarta yasang.", "Вот слова ({n}), тема: {x}. Сохраните нужные или сделайте карточки из всех.", "Here are {n} words on {x}. Save the ones you need or make flashcards from all of them."],
  level: ["{x} daraja", "уровень {x}", "level {x}"], quiz: ["Keling, tekshiramiz. To'g'ri javobni bosing.", "Проверим. Нажмите верный ответ.", "Let us check. Press the right answer."], quizRule: ["Qaysi gap to'g'ri?", "Какое предложение верное?", "Which sentence is correct?"],
  gram: ["Qaysi mavzuni tushuntiray?", "Какую тему объяснить?", "Which topic shall I explain?"], diff: ["{x}: farqi shunday.", "{x}: разница такая.", "{x}: here is the difference."],
  sentence: ["So'zma-so'z tarjimasi:", "Дословно:", "Word by word:"], hard: ["Shu gapdagi muhim so'zlar", "Важные слова из предложения", "Useful words from this sentence"], fine: ["Men biladigan xatolar topilmadi. Bu gap butunlay to'g'ri degani emas, lekin asosiy qoidalar joyida.", "Известных мне ошибок нет. Это не гарантия, но основные правила соблюдены.", "I found none of the mistakes I know. That is no guarantee, but the main rules are kept."],
  better: ["Bunday yozing:", "Напишите так:", "Write it like this:"], near: ["Bu so'z lug'atda yo'q. Balki shulardan biridir:", "Такого слова в словаре нет. Может быть, одно из этих:", "This word is not in the dictionary. Maybe one of these:"], none: ["Bu so'z lug'atda topilmadi. Imlosini tekshirib ko'ring.", "Слово не найдено. Проверьте написание.", "I could not find this word. Check the spelling."],
  also: ["Boshqa ma'nolari", "Другие значения", "Other meanings"], syn: ["Yaqin so'zlar", "Близкие слова", "Similar words"], open: ["To'liq sahifasi", "Полная страница", "Full page"], translator: ["Tarjimonda ochish", "Открыть в переводчике", "Open the translator"], level2: ["Darajasi", "Уровень", "Level"],
} satisfies Record<string, T3>;
const ask = { grammar: ["Artikllarni tushuntir", "Объясни артикли", "Explain the articles"], perfect: ["Present Perfect nima?", "Что такое Present Perfect?", "What is the Present Perfect?"], animals: ["Hayvonlar haqida 8 ta so'z", "8 слов о животных", "8 words about animals"], food: ["Taomlar haqida 10 ta so'z", "10 слов о еде", "10 words about food"], pair: ["say va tell farqi", "Разница между say и tell", "Difference between say and tell"], quiz: ["Meni sinab ko'r", "Проверь меня", "Test me"], tenses: ["12 ta zamon haqida ayt", "Все 12 времён", "All 12 tenses"], story: ["Qisqa hikoya aytib ber", "Расскажи короткую историю", "Tell me a short story"], self: ["O'zimni qanday tanishtiraman?", "Как рассказать о себе?", "How do I introduce myself?"], third: ["Nega he goes deymiz?", "Почему мы говорим he goes?", "Why do we say he goes?"], simple: ["Present Simple'ni tushuntir", "Объясни Present Simple", "Explain the Present Simple"], check: ["Tekshir: He go to school every day", "Проверь: He go to school every day", "Check: He go to school every day"], topics: ["Grammatika mavzulari", "Темы грамматики", "Grammar topics"], forms: ["go fe'lining uch shakli", "Три формы глагола go", "Three forms of go"], against: ["big so'zining antonimi", "Антоним к слову big", "Opposite of big"], word: ["improve nima degani?", "Что значит improve?", "What does improve mean?"] } satisfies Record<string, T3>;
export const starters = (l: Locale) => [ask.animals, ask.simple, ask.third, ask.check, ask.story, ask.word].map((x) => say(x, l));
/** What to try next after any answer. */
const QUESTION = /\?\s*$|(?:^|\s)(?:kim|nima|nega|qachon|qayer\S*|qanday|qanaqa|qaysi|necha|nechta|qancha|кто|что|где|когда|почему|зачем|как|какой|какая|какое|какие|сколько|who|what|when|where|why|how|which)(?=\s|$)/i;
/** What to say when neither the site nor Wikipedia (`away`: it did not respond) has the answer. A question must not get a word-for-word translation instead. */
export function unanswered(message: string, l: Locale, mine: Reply, away: boolean | /** the device itself answers */ "offline"): Reply {
  if (!QUESTION.test(message)) return mine;
  return away ? { blocks: [text(say(away === "offline" ? S.off : S.away, l))], next: [message.trim(), ...onwards(l)].slice(0, 4), lost: true } : { ...mine, blocks: [text(say(S.unknown, l)), ...mine.blocks.filter((b) => b.kind === "cards")], next: [...new Set([...nearest(message, l), ...onwards(l)])].slice(0, 5) };
}
/** Topics that share a word with the question. */
function nearest(message: string, l: Locale): string[] {
  const root = (w: string) => w.slice(0, Math.max(4, Math.ceil(w.length * 0.6))), asked = norm(message).split(/[^\p{L}']+/u).filter((w) => w.length > 3 && !QUESTION.test(w)).map(root);
  const all = [...rules.map((r) => [say(r.title, l), say(r.rule, l)]), ...basics.map((b) => [say(b.title, l), ""]), ...school.map((f) => [say(f.title, l), say(f.text, l)]), ...advice.map((a) => [say(a.title, l), ""]), ...help.map((h) => [say(h.ask, l), ""])];
  return all.map(([title, more]) => ({ title, n: asked.filter((a) => norm(title).split(/[^\p{L}']+/u).some((w) => w.startsWith(a))).length * 2 + asked.filter((a) => norm(more).split(/[^\p{L}']+/u).some((w) => w.startsWith(a))).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.title);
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

export { formula } from "./lesson.ts";

/** A word with its meanings, an example and near words. */
export function about(query: string, l: Locale): Block[] | null {
  const hits = exact(query, 12).filter((h) => h.uz.length + h.ru.length > 0), first = hits[0];
  if (!first) return null;
  if (first.lang !== "en") { const several = [...new Map(hits.filter((h) => h.lang === first.lang).map((h) => [h.word, h])).values()].slice(0, 5); return [text(`**${query}** → ${several.map((h) => h.word).join(", ")}`), cards(query, several.map((h) => ({ word: h.word, uz: h.uz[0] ?? "", ru: h.ru[0] ?? "" }))), { kind: "link", href: `/word/${encodeURIComponent(first.word)}`, label: `${say(S.open, l)}: ${first.word}` }]; }
  const same = entries(first.word).filter((e) => e.uz.length + e.ru.length > 0), main = same.find((e) => e.id === first.id) ?? same[0], mine = l === "ru" ? "ru" : "uz", kin = same.filter((e) => e.pos !== "name" || main.pos === "name"), all = [...new Set(kin.some((e) => e[mine].length) ? [main, ...kin].flatMap((e) => e[mine]) : [main, ...kin].flatMap((e) => (e.uz.length ? e.uz : e.ru)))].filter((x, i, a) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i), ipa = main.ipa.uk ?? main.ipa.any ?? main.ipa.us;
  const examples = same.flatMap((e) => e.senses).filter((s) => isSentence(s.example) && s.example!.length < 110).sort((a, b) => Number(!!(l === "ru" ? b.ru : b.uz)) - Number(!!(l === "ru" ? a.ru : a.uz))).slice(0, 2);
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
const third = (v: string) => ({ have: "has", be: "is" })[v] ?? (/(s|sh|ch|x|z|o)$/.test(v) ? `${v}es` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : `${v}s`);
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
const DIFF = /farq|разниц|отлича|difference|(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))vs(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|qaysi biri/u, QUIZ = /(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))test(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|quiz|sina(b|sh|ng)?(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))|mashq|imtihon (?:qil|ol)|проверь меня|тест|викторин|потрениру|exercise|practi[cs]e with/u;
/** "I failed the test", "I have no time to practise": told, not asked for. */
const TOLD = /yiqil(?:dim|ib)|o'tolmadim|o'ta olmadim|o'tdim|topshir(?:dim|aman|ib|moqchi)|qo'rq|hayajon|tayyorlan|yoqmay|vaqtim|charcha|zerik|провалил|завалил|сдал|сдаю|сдавать|боюсь|волнуюсь|устал|некогда|failed|passed|nervous|scared|afraid|no time|tired/u, BEG = /(?:test|mashq|quiz|savol|imtihon)\p{L}* (?:ber|tuz|qil|ol|o'tkaz)(?!di|ish|ma|olma)|sinab|sina(?:ng)?(?!\p{L})|проверь|дай|давай|потрениру|give|test me|quiz me|let's/u, quizzes = (m: string) => QUIZ.test(m) && (!TOLD.test(m) || BEG.test(m));
const COUNT = /so'z|слов|words?(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))/u, CHECK = /^(tekshir(ing|ib ber)?|to'g'ri(mi|la)?|check|correct|fix|проверь|исправь)(?:(?<![\p{L}\p{N}])|(?![\p{L}\p{N}]))[:\s,-]*/ui;
const NOISE = /(nima degani|degani nima|nima deyiladi|nima deymiz|nimani anglatadi|ma'nosi(ni)?( nima)?|tarjimasi(ni)?( nima| ayt)?|qanday (bo'ladi|tarjima qilinadi|deyiladi|aytiladi)|(inglizcha|ruscha|o'zbekcha|(ingliz|rus|o'zbek) tili)(da|ga|si|siga|sini)?( (nima|qanday|qanaqa))?( (deyiladi|bo'ladi|aytiladi|aytamiz|deymiz|deydi))?|so'zi(ni|ning)?|degan(i)?|tarjima qil(ing)?|tushuntir(ing)?|menga|iltimos|что (значит|означает)( слово)?|как (будет|переводится|перевести|сказать)|(как )?(по-английски|по-русски|по-узбекски)( как)?( будет)?|переведи(те)?|перевод|на английск\S*|слово|what does|what is|what's|mean(ing)?( of)?|translat(e|ion)( of)?|how (?:do|would|can) (?:you|i) say|in (?:english|uzbek|russian)|the word|please)/gi;
/** "I goed home, to'g'rimi?" asks for a check at the end. */
const TAIL = /[\s,.:;"»”']*(?:(?:mana |men yozgan |mening )*(?:shu |bu )?(?:gap(?:im)? )?|это (?:предложение )?|is (?:this|it|that)(?: sentence)? )?(?:to'g'ri\s?mi|to'g'ri (?:yoz|ayt)\S*|xatomi|xato bormi|tekshir(?:ing|ib (?:ber|ko'r)(?:ing)?)?|провер(?:ь|ьте)|check (?:it|this|please)|правильно(?: ли)?|верно(?: ли)?|есть ли ошибк\S*|correct|right)\s*\?*\s*$/i;
const TRANSLATE = /tarjima qil|tarjimasi|(inglizcha|ruscha|o'zbekcha)(ga|siga)?\s*(ayt|yoz|o'gir)|переве(ди|сти)|перевод|\btranslat/i, SHEET = /(?:^|\s)(?:shu |bu |quyidagi )?(?:gap(?:ini|ni)|matn(?:ini|ni)|jumla(?:sini|ni)|предложени[ея]|фраз[ау]|текст)(?=\s|$)/gi;
/** Uzbek and Russian words that make a line of English words a question about them: "there is there are qoidasi". */
const ABOUT = /(^|\s)(yoki|qoida\S*|farq\S*|tushuntir\S*|nima|qachon|qanday|или|правил\S*|разниц\S*|объясни\S*|когда)(?=\s|\?|$)/;
const ASKING = /\?\s*$|^(who|what|when|where|why|how|which|is|are|do|does|did|can|tell me|explain)\b/;
/** An English sentence that says something, not a question or a request to the teacher. */
const REQUEST = /^(the )?(difference|list|days|months|seasons|colou?rs|numbers|alphabet|greetings|give me|show me|teach me|help me|describe|compare|practi[cs]e|more|another|all (the )?(12 |twelve )?tenses|(present|past|future) (simple|perfect|continuous)|english)\b/, STORY = /^(when|how|what) (i|he|she|it|we|they|the|my|a|an) /;
/** A question to the speaker, not to an encyclopedia: "Do you like music?", "Where does she live?" */
const TO_ME = /^((?:what|when|where|why|how|who|which)(?: \w+){0,2} (?:do|does|did|is|are|was|were|have|has|can|will|would)|do|does|did|are|is|have|has|can|could|will|would) (?:you|he|she|they|we|i)\b/;
const SHORT: Record<string, [string, string, string][]> = { do: [["Yes, I do.", "Ha.", "Да."], ["No, I don't.", "Yo'q.", "Нет."]], can: [["Yes, I can.", "Ha, qila olaman.", "Да, могу."], ["No, I can't.", "Yo'q, qila olmayman.", "Нет, не могу."]], are: [["Yes, I am.", "Ha, shunday.", "Да."], ["No, I'm not.", "Yo'q, unday emas.", "Нет."]], did: [["Yes, I did.", "Ha.", "Да."], ["No, I didn't.", "Yo'q.", "Нет."]], have: [["Yes, I have.", "Ha.", "Да."], ["No, I haven't.", "Yo'q.", "Нет."]], will: [["Yes, I will.", "Ha.", "Да."], ["No, I won't.", "Yo'q.", "Нет."]], would: [["Yes, I would.", "Ha.", "Да."], ["No, I wouldn't.", "Yo'q.", "Нет."]], does: [["Yes, she does.", "Ha.", "Да."], ["No, she doesn't.", "Yo'q.", "Нет."]], is: [["Yes, he is.", "Ha.", "Да."], ["No, he isn't.", "Yo'q.", "Нет."]] };
const HOWMANY: Record<string, number> = { besh: 5, "o'n": 10, yigirma: 20, пять: 5, десять: 10, двадцать: 20, five: 5, ten: 10, twenty: 20 };

/** Asks for a translation or the meaning of a word: "hikoya inglizcha nima?" wants no story. */
const WORDY = /nima degan|degani nima|inglizcha|ruscha|o'zbekcha|tarjima|ma'nosi|so'zi\b|по-английски|по-русски|по-узбекски|перев(од|ед)|значит|означает|\bmean(s|ing)?\b|translat|in (english|uzbek|russian)\b/;
/** Asks for a reason or a story behind a thing: "nega fasllar almashadi?" does not want the names of the seasons. */
const DEEP = /(^|\s)(nega|nimaga|nima uchun|qanday|qanaqa|qachon|kim\S*|qayer\S*|почему|зачем|как|когда|кто|где|откуда|why|how|when|who|where)(?=\s|\?|$)/, NAMING = /ayt|dey|yoz|назыв|пиш|\b(say|call|spell)/;
const EXAMPLES = /misol|gap(lar)? (tuz|yoz|ayt|ber|kel)|пример|examples?\b|sentences?\b/, ASKS = /\b(nima|qachon|qanday|qanaqa|ishlat|kerak|tushuntir|haqida)|что|когда|как|объясн|расскаж|зачем|\b(what|when|how|explain|use|used|tell me)\b/;
/** The note under a corrected sentence leads to the rule behind it. */
const BEHIND: [RegExp, string][] = [[/after did|did, do|base form/i, "past-simple"], [/he, she|-s\b|third/i, "present-simple"], [/have\/has|have or has|third form/i, "present-perfect"], [/vowel|\ban\b/i, "articles"], [/plural|more than one/i, "plurals"], [/there (is|are)/i, "there-is"], [/\bif\b/i, "first-conditional"], [/more .*-er|comparative/i, "comparison"]];
/** "Nega?", "yana misol", "tushunmadim", "mashq": what they mean depends on what was asked before. `before`: the learner's earlier questions, the oldest first. */
function follow(m: string, before: string[], l: Locale, random: () => number): Reply | null {
  const kind = (Object.keys(MORE) as (keyof typeof MORE)[]).find((k) => MORE[k].test(m)), light = (q: string) => Object.values(MORE).some((x) => x.test(norm(q))); if (!kind || !before.length) return null;
  const i = before.findLastIndex((q) => !light(q)); if (i < 0) return kind === "test" ? null : { blocks: [text(say(S.which, l))], next: starters(l), sure: true, talk: true };
  const q = before[i], n = norm(q).replace(/[«»"“”]/g, " "), two = twoIn(n), body = q.replace(CHECK, "").replace(TAIL, "").trim(), sentence = /^[A-Za-z]/.test(body) && body.split(/\s+/).length > 2 && !ASKS.test(n) && queryLangs(body)[0] === "en", notes = sentence ? correct(body).notes : [], why = whyOf(n) ?? null;
  const rule = notes.length ? rules.find((r) => r.id === BEHIND.find(([find]) => notes.some((x) => find.test(x[2])))?.[1]) : (two?.[0] ?? rules.find((r) => r.id === why?.rule) ?? titled(named(n)) ?? (sentence ? undefined : ruleIn(n)));
  const page = before.slice(i + 1).filter((x) => MORE.examples.test(norm(x))).length;
  if (rule) {
    const next = further(rule, l), sure = true, talk = true; // a quiz is better made here, the rest the AI says in its own way
    if (kind === "why") return { blocks: [...reason(rule, l), ...(two ? reason(two[1], l) : [])], next, sure, talk };
    if (kind === "examples") return { blocks: [...more(rule, l, page), ...(two ? more(two[1], l, page) : [])], next: [next[0], ...next.slice(2)], sure, talk };
    if (kind === "simpler") return { blocks: simpler(rule, l), next, sure, talk };
    if (kind === "test") return { blocks: drill(rule, l, random), next: next.slice(1), sure, talk: !quizzes(m) };
    return { blocks: kind === "minus" || kind === "ask" ? formOf(rule, kind, l) : explain(rule, l), next, sure, talk };
  }
  if (notes.length) return { blocks: [text(notes.map((x) => `• ${say(x, l)}`).join("\n"))], next: onwards(l), sure: true, talk: true };
  if (kind === "test") return /mashq|test|quiz|sina|тест|упражн|practi|exercise/.test(m) || /tayyormisiz|sinab|проверь|test me/.test(n) ? null : { blocks: [text(say(S.ready, l))], next: onwards(l), sure: true, talk: true };
  if (kind === "examples") { const word = teach(`${q.replace(NOISE, " ").replace(/[?!.]/g, " ").trim()} so'zi bilan gap tuz`, l, random); if (word) return { blocks: word.blocks, next: onwards(l), sure: true, talk: true }; }
  return { blocks: [text(say(S.which, l))], next: starters(l), talk: true }; // Gemini knows what was said before
}

export function reply(message: string, l: Locale, random: () => number = Math.random, recent: Saved[] = [], before: string[] = []): Reply {
  const raw = message.trim().slice(0, MAX_MESSAGE), m = norm(raw).replace(/[«»"“”]/g, " ").replace(/\s+/g, " ").trim(), next = (...x: T3[]) => x.map((y) => say(y, l));
  const how = HELLO.test(m) ? m.replace(HELLO, "").replace(/^[\s,.!]+/, "") : ""; // "salom, qalaysan": the question is answered, not only the greeting
  if (/^(qalay|qanday(san|siz)|yaxshimi|ahvol|ishlar|как|how)/.test(how) || (how && chats.some((x) => x.find.test(how)))) return reply(how, l, random, recent, before);
  if (!m || (HELLO.test(m) && m.split(" ").length < 5)) return { blocks: [text(say(one(HELLOS, random), l))], next: starters(l), sure: true, talk: true };
  if (THANKS.test(m)) return { blocks: [{ kind: "text", text: say(one(THANKED, random), l), feel: "love" }], next: next(ask.quiz, ask.food, ask.topics), sure: true, talk: true };

  const plainly = raw.replace(/[\u2019\u2018\u02bb\u02bc`]/g, "'"), tail = TAIL.test(plainly) && /^[\s"'«“A-Za-z]/.test(plainly), body = (tail ? plainly.replace(TAIL, "").replace(/^["'«“]/, "") : raw.replace(CHECK, "")).trim(), checking = (tail || CHECK.test(raw)) && /[a-z]+[^a-z]+[a-z]+/i.test(body) && queryLangs(body)[0] === "en", english = queryLangs(body)[0] === "en" && body.split(/\s+/).length > 2 && body.split(/[^A-Za-z']+/).filter((w) => LITTLE[w.toLowerCase()] || (w && exact(w, 1)[0]?.lang === "en")).length > body.split(/\s+/).length * 0.7;
  const left = raw.replace(NOISE, " ").replace(SHEET, " ").replace(/[?!.,:;«»"“”]/g, " ").replace(/\s+/g, " ").trim();
  const statement = english && !ABOUT.test(m) && !REQUEST.test(m) && (!ASKING.test(m) || (STORY.test(m) && !raw.includes("?"))), translating = TRANSLATE.test(m), wordy = WORDY.test(m.replace(/(говор|разговарив)\S* (по-английски|на английском)|inglizcha (gapir|gaplash)\S*|(gapir|gaplash)\S* inglizcha/g, " "));
  if (!checking) {
    const me = !translating && !wordy && m.split(" ").length < 13 && myself.find((x) => x.find.test(m.replace(/[?!.,;:]+/g, " ").replace(/\s+/g, " ").trim()));
    if (me) return { blocks: [text(say(me.text, l))], next: next(ask.quiz, ask.forms, ask.word), sure: true };
    // The buttons send whole titles, so those are matched first and always open the right thing.
    const topic = norm(left).replace(/^(the|a|an) /, ""), title = rules.find((r) => r.title.some((x) => norm(x) === norm(raw) || norm(x) === topic)); // "What is Present Perfect?", too
    if (title) return { blocks: explain(title, l), next: further(title, l), sure: true };
    const again = follow(m, before, l, random); if (again) return again;
    const button = help.find((h) => h.ask.some((x) => norm(x) === norm(raw))), how = button ?? help.find((h) => h.find.test(m));
    if (how) return { blocks: [text(`**${say(how.ask, l)}**\n${say(how.answer, l)}`), ...(how.href && how.go ? [{ kind: "link", href: how.href, label: say(how.go, l) } as Block] : [])], next: next(ask.animals, ask.quiz), sure: !!button };

    // Grammar that is named outright: "present simple va present continuous farqi", "prezent simpl nima", "Artikllar: yana misollar".
    const said = named(m), count = m.split(" ").length, why = statement ? undefined : whyOf(m), tense = statement ? undefined : (tensesIn(m)[0] ?? titled(said)), two = statement ? null : twoIn(m);
    const lesson = (r: Rule, blocks: Block[]): Reply => ({ blocks, next: further(r, l) });
    if (why) { const r = rules.find((x) => x.id === why.rule); return { blocks: answerWhy(why, l), next: r ? further(r, l) : next(ask.third, ask.simple, ask.quiz) }; }
    if (two && !quizzes(m) && (DIFF.test(m) || TELL.test(m) || count < 9)) return { blocks: compare(two, l), next: [...further(two[0], l).slice(0, 2), further(two[1], l)[0]] };
    if (tense && (quizzes(m) || EXAMPLES.test(m) || WHY.test(m) || ASKS.test(m) || count <= said.split(" ").length && count < 4) && !(/\S+ (fe'l|глагол|verb)/.test(m) && teach(raw, l, random))) {
      if (quizzes(m)) return { ...lesson(tense, drill(tense, l, random)), sure: true };
      if (EXAMPLES.test(m)) return lesson(tense, more(tense, l));
      if (WHY.test(m)) return lesson(tense, reason(tense, l));
      return lesson(tense, /inkor|отрица|negative/.test(m) ? formOf(tense, "minus", l) : /so'roq|savol|вопрос|question/.test(m) ? formOf(tense, "ask", l) : explain(tense, l));
    }
    // "Perfect zamonlar", "continuous nima": one kind of tenses, without its time.
    const kind = !statement && !tense && !two && !why && !quizzes(m) && count < 8 && /zamon|nima|tushuntir|haqida|qoida|qachon|врем|что|объясн|расскаж|правил|когда|tense|what|explain|about|rule|when/.test(m) && !/degan|so'z|слов|word|mean|значит|перев|tarjima|inglizcha/.test(m) ? kinds.find((k) => k.find.test(said)) : undefined;
    if (kind) return { blocks: [text(`**${say(kind.title, l)}**\n${say(kind.text, l)}`), { kind: "examples", items: kind.examples.map(([en, uz, ru]) => [en, l === "ru" ? ru : l === "uz" ? uz : ""]) }], next: kind.next.map((id) => nameOf(rules.find((x) => x.id === id)!, l)), sure: true };
    const plain = m.replace(/[?!.,;:]+/g, " ").replace(/\s+/g, " ").trim();
    const list = (!statement || count < 4) && (wordy || !DEEP.test(m) || NAMING.test(m)) ? lists.find((x) => x.find.test(m)) : undefined;
    if (list && !/farq|разниц|difference/.test(m)) return { blocks: [text(say(S.words, l).replace("{n}", String(list.words.length)).replace("{x}", list.title[l])), cards(list.title[l], list.words.map(([word, uz, ru]) => ({ word, uz, ru })))], next: next(ask.quiz, ask.food, ask.animals), sure: true };
    const talk = !wordy && count < 13 ? chats.find((x) => x.find.test(plain)) : undefined;
    if (talk) { const i = Math.floor(random() * talk.text.length) % talk.text.length, lines = talk.lines?.[i]; return { blocks: [{ kind: "text", text: say(talk.text[i], l), ...(talk.feel ? { feel: talk.feel } : {}) }, ...(lines ? [{ kind: "examples", whole: true, items: lines.map(([en, uz, ru]) => [en, l === "ru" ? ru : l === "uz" ? uz : ""]) } as Block] : [])], next: next(ask.quiz, ask.simple, ask.story).filter((x) => norm(x) !== norm(raw)), talk: true }; }
    const basic = statement ? undefined : basics.find((x) => x.find.test(plain));
    if (basic) return { blocks: [text(`**${say(basic.title, l)}**\n${say(basic.text, l)}`), ...(basic.lines ? [{ kind: "examples", items: basic.lines.map(([en, uz, ru]) => [en, l === "ru" ? ru : l === "uz" ? uz : ""]) } as Block] : []), ...(basic.href && basic.go ? [{ kind: "link", href: basic.href, label: say(basic.go, l) } as Block] : [])], next: next(ask.quiz, ask.simple, ask.tenses) };
    const fact = !wordy && !statement && count > 1 && (QUESTION.test(raw) || TELL.test(m) || ASKS.test(m) || count < 5) ? school.find((x) => x.find.test(m)) : undefined;
    if (fact) return { blocks: [text(`**${say(fact.title, l)}**\n${say(fact.text, l)}`)], next: onwards(l) };

    const taught = teach(raw, l, random);
    if (taught && !(taught.plan && statement)) { const q = taught.test ? quiz(recent.length >= 4 ? recent : wordsAbout("a1", 12, l, random)!.words, l, 4, random) : null; return { blocks: [...taught.blocks, ...(q ? [q] : [])], next: next(ask.quiz, ask.forms, ask.against, ask.word).filter((x) => norm(x) !== norm(raw)).slice(0, 3), sure: !taught.plan }; }

    const spoken = new Set(m.replace(/n't\b/g, "").split(/[^\p{L}']+/u)), pair = pairs.map((p) => ({ p, n: p.words.filter((w) => spoken.has(w)).length })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n)[0]?.p;
    const exactly = pairs.find((p) => p.find?.test(m)), chosen = statement ? undefined : exactly ?? (/there (is|are)/.test(m) ? undefined : pair);
    const goes = /\b(\w+) (at|in|on|of|to|with|for|from|about|by) or (\1 )?(at|in|on|of|to|with|for|from|about|by)\b/.test(m) || !statement && (DIFF.test(m) || /(^|\s)(or|yoki|или|predlog\S*|предлог\S*|preposition)(\s|\?|$)/.test(m)) ? follows.find(([w]) => spoken.has(w) && (/predlog|предлог|preposition/.test(m) || new RegExp(`\\b${w} (at|in|on|of|to|with|for|from|about|by|than)\\b`).test(m))) : undefined;
    if (goes && !exactly) { const [w, after, meaning, [en, uz, ru]] = goes; return { blocks: [text(`**${w} ${after}**\n${say([`${w} dan keyin ${after} keladi: ${w} ${after}, ${meaning[0]}. Bunday juftlikni bitta so'zdek yodlang: predlog tarjimaga qarab tanlanmaydi.`, `После ${w} идёт ${after}: ${w} ${after}, ${meaning[1]}. Учите такую пару как одно слово: предлог не выбирают по переводу.`, `${w} is followed by ${after}: ${w} ${after}, ${meaning[2]}. Learn the two as one word: the preposition is not chosen by its meaning.`], l)}`), { kind: "examples", items: [[en, l === "ru" ? ru : l === "uz" ? uz : ""]] }], next: next(ask.quiz, ask.pair) }; }
    if (chosen && (exactly || DIFF.test(m) || spoken.size <= 4)) { const pair = chosen, cardsOf = pair.find ? [] : [cards(pair.words.join(", "), pair.words.map(brief))]; return { blocks: [text(`**${say(S.diff, l).replace("{x}", pair.words.join(" / "))}**\n${say(pair.note, l)}`), { kind: "examples", items: pair.examples.map(([en, uz, ru]) => [en, l === "ru" ? ru : l === "uz" ? uz : ""]) }, ...cardsOf], next: next(ask.quiz, ask.topics, ask.perfect) }; }
    if (DIFF.test(m)) { const two = [...spoken].filter((w) => /^[a-z]{2,}$/.test(w) && !/^(difference|between|what|the|is|and|va|vs)$/.test(w) && exact(w, 1)[0]?.lang === "en").slice(0, 2); if (two.length === 2) return { blocks: two.flatMap((w) => (about(w, l) ?? []).filter((b) => b.kind !== "link")), next: next(ask.pair, ask.quiz) }; }

    const rule = ruleIn(m), test = quizzes(m);
    if (test) {
      if (rule) return { blocks: drill(rule, l, random), next: further(rule, l).slice(1), sure: true };
      const list = wordsAbout(m, 12, l, random)?.words ?? (recent.length >= 4 ? recent : wordsAbout("a1", 12, l, random)!.words), q = /grammat|граммат|grammar/.test(m) ? null : quiz(list, l, 4, random);
      return { blocks: [text(say(S.quiz, l)), q ?? ruleQuiz(shuffle(rules, random).slice(0, 4), l, random)], next: next(ask.quiz, ask.animals, ask.topics), sure: true };
    }
    if (/^(grammat|граммат|grammar)|grammat\S* (mavzu|qoida)|темы грамматики|grammar (topics|rules)/.test(m) && !rule) return { blocks: [text(say(S.gram, l))], next: rules.map((r) => say(r.title, l)), sure: true };
    // A question about English in English is not a sentence to be corrected.
    if (rule && !statement && (!english || ABOUT.test(m) || /^(when|how|why|what|which|explain)\b.*\b(use|used|rule|difference|between|form)\b|^(the )?difference between/.test(m))) return { blocks: explain(rule, l), next: further(rule, l) };
    const felt = /[а-яё]/i.test(left) ? null : state(left);
    if (felt) { const [who, be, ...rest] = felt.sign.split(" "), word = rest.join(" "); return { blocks: [text(`**${felt.sign}.**\n${say(S.state, l).replace("{be}", be).replace("{x}", word).replace("{no}", `${who} ${word}`)}`), cards(word, [brief(word)])], next: [nameOf(rules.find((r) => r.id === "to-be")!, l), ...next(ask.quiz)], sure: true }; }
    if (left && left !== raw && left.split(" ").length <= 3) { const found = about(left, l); if (found) return { blocks: [...inLanguage(left, m, l), ...found], next: next(ask.quiz, ask.animals, ask.perfect) }; } // "what does improve mean" is a question, not a sentence to correct

    if (COUNT.test(m) || /haqida|про |about/.test(m)) {
      const n = Number(/\d+/.exec(m.replace(/\b[abc][12]\b/, ""))?.[0]) || HOWMANY[Object.keys(HOWMANY).find((k) => m.includes(k)) ?? ""] || 10, list = wordsAbout(m, n, l, random) ?? (/ko'p ishlat|kerakli|asosiy|muhim|част\S*|популярн|нужны|common|frequent|useful|basic/.test(m) ? wordsAbout("a1", n, l, random) : /\d|yangi|нов|new/.test(m) ? wordsAbout("a2", n, l, random) : null);
      if (list) return { blocks: [text(say(S.words, l).replace("{n}", String(list.words.length)).replace("{x}", list.title)), cards(list.title, list.words)], next: next(ask.quiz, ask.food, ask.animals), sure: true };
    }
  }
  if (checking || (english && !translating)) {
    const { right, notes } = correct(body), pieces = gloss(body), done = new Set<string>(), hard = pieces.filter((p) => p.word && !LITTLE[norm(p.text)] && (p.uz || p.ru) && !done.has(p.word) && done.add(p.word)).slice(0, 8);
    const literal = pieces.filter((p) => p.word && (l === "ru" ? p.ru : p.uz)).map((p) => `${p.text}: ${l === "ru" ? p.ru : p.uz}`).join(" · ");
    const tense = l === "en" || !literal || !notes.length ? seen(right) : null, rule = tense && rules.find((r) => r.id === tense.id), asked = !checking && !statement && TO_ME.exec(m), plain = !checking && statement && !notes.length, name = rule ? nameOf(rule, l).replace(/^The /, "") : "";
    const used = rule ? [text(say(S.tense, l).replace("{x}", name).replace("{y}", tense!.sign) + (lessonOf(rule)?.idea ? `\n${say(lessonOf(rule)!.idea!, l)}` : ""), say(S.tense, l).replace("{x}", name).replace("{y}", tense!.sign)), ...(plain ? [text(say(S.go, l))] : [])] : [];
    const word = asked ? asked[1].replace(/^(what|when|where|why|how|who|which)\b.*/, "") : "", yes = word && SHORT[word];
    if (asked) return { blocks: [text(say(yes ? S.short : S.question, l)), ...(yes ? [{ kind: "examples", items: yes.map(([en, uz, ru]) => [en, l === "ru" ? ru : l === "uz" ? uz : ""]) } as Block] : []), ...used, ...(literal && l !== "en" ? [text(`${say(S.sentence, l)}\n${literal}`, "")] : [])], next: rule ? further(rule, l) : onwards(l) };
    if (used.length && (plain || checking)) return { blocks: [...(notes.length ? [text(say(S.better, l)), { kind: "fix", wrong: body, right } as Block, text(notes.map((n) => `• ${say(n, l)}`).join("\n"))] : [text(say(checking ? S.fine : S.good, l))]), ...used, ...(literal && l !== "en" ? [text(`${say(S.sentence, l)}\n${literal}`, "")] : []), ...(hard.length ? [cards(say(S.hard, l), hard.map((p) => ({ word: p.word!, uz: p.uz ?? "", ru: p.ru ?? "" })))] : [])], next: further(rule!, l) };
    return { blocks: [...(notes.length ? [text(say(S.better, l)), { kind: "fix", wrong: body, right } as Block, text(notes.map((n) => `• ${say(n, l)}`).join("\n"))] : checking ? [text(say(S.fine, l))] : []), ...(literal && l !== "en" ? [text(`${say(S.sentence, l)}\n${literal}`)] : []), ...(hard.length ? [cards(say(S.hard, l), hard.map((p) => ({ word: p.word!, uz: p.uz ?? "", ru: p.ru ?? "" })))] : [])], next: next(ask.quiz, ask.topics, ask.pair), lost: !checking && !statement && ASKING.test(m) };
  }

  const wanted = left || m;
  if (wanted.split(" ").length <= 4) {
    const found = about(wanted, l) ?? (wanted.includes(" ") ? null : bases(wanted).map((b) => about(b, l)).find(Boolean));
    if (found) return { blocks: found, next: next(ask.quiz, ask.animals, ask.perfect) };
    if (!wanted.includes(" ")) { const near = suggest(wanted, 4); return { blocks: [text(say(near.length ? S.near : S.none, l))], next: near.length ? near : starters(l), lost: true }; }
  }
  const into: Lang | null = !wordy && !translating ? null : /inglizcha|ingliz tili|по-английски|на английск|in english/.test(m) ? "en" : /ruscha|rus tili|по-русски|in russian/.test(m) ? "ru" : /o'zbekcha|o'zbek tili|по-узбекски|in uzbek/.test(m) ? "uz" : queryLangs(wanted)[0] === "en" && l !== "en" ? l : "en";
  const whole = into && wanted.split(" ").length > 2 ? rough(raw.replace(NOISE, " ").replace(SHEET, " ").replace(/[:;«»"“”]/g, " ").replace(/\s+/g, " ").trim(), into) : null; // a whole sentence; the AI does it better, so this is not "sure"
  if (whole) return { blocks: [text(`**${wanted}** → ${whole}\n${say(S.rough, l)}`), { kind: "link", href: "/translate", label: say(S.translator, l) }], next: next(ask.quiz, ask.word), talk: true };
  const pieces = gloss(wanted).filter((p) => p.word && !LITTLE[norm(p.word)]);
  const start = translating || !QUESTION.test(raw) ? begin(wanted) : null, startRule = start && rules.find((r) => r.id === start.id), doing = start?.verb;
  if (doing && !pieces.some((p) => norm(p.text).endsWith(doing.own) && p.word)) { const own = doing.own.split(" "); while (pieces.length && own.includes(norm(pieces.at(-1)!.text))) pieces.pop(); const hit = exact(doing.word, 1)[0]; pieces.push({ text: doing.own, word: doing.word, uz: hit?.uz[0], ru: hit?.ru[0] }); }
  if (doing) for (let i = pieces.length - 1; i >= 0; i--) if (/^буд(у|ем|ет|ут|ешь|ете)$/i.test(pieces[i].text)) pieces.splice(i, 1);
  if (doing) pieces.forEach((p) => { if (norm(p.text) === doing.own) p.word = doing.word; });
  if (pieces.length > 1 || (pieces.length && wordy) || startRule) return { blocks: [...(startRule ? [text(say(S.begin, l).replace("{x}", nameOf(startRule, l)).replace("{y}", start!.sign))] : []), text(`${say(S.sentence, l)}\n${pieces.map((p) => `${p.text}: ${queryLangs(p.text)[0] === "en" && exact(p.text, 1)[0]?.lang === "en" ? own({ uz: p.uz ?? "", ru: p.ru ?? "" }, l) : p.word}`).join(" · ")}`), cards(say(S.hard, l), [...new Map(pieces.map((p) => [p.word!, { word: p.word!, uz: p.uz ?? "", ru: p.ru ?? "" }])).values()].slice(0, 8)), { kind: "link", href: "/translate", label: say(S.translator, l) }], next: startRule ? further(startRule, l) : next(ask.quiz, ask.word), lost: !translating && !startRule, keys: [...new Set(pieces.map((p) => p.word!))].slice(0, 6) };
  return { blocks: [text(say(S.lost, l))], next: starters(l), lost: true };
}
