// What a question about grammar is about. Learners dictate, misspell and mix alphabets: "prezent simpl", "паст перфект",
// "presnt continous", "hozirgi zamon". Every one of them must reach the same lesson.
import { lessons, versus, whys, type Versus, type Why } from "../content/lessons.ts";
import { rules, type Rule } from "../content/grammar.ts";

const PLACE: [RegExp, string][] = [
  [/(?<![\p{L}])(?:pr[eia]*[zs][eiau]?nt|презент|прэзент|призент|пресент)(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "present"],
  [/(?<![\p{L}])(?:pas+t?|pest|pa?est|паст|пэст|пест|пас)(?=\s+(?:s|p|k|c|с|п|к))/gu, "past"],
  [/(?<![\p{L}])(?:f(?:yu|u|iu|ew|eu)[tcs]*h?[eiu]*r|fyuche|фь?ю[тч]*[еёи]р|фьюче)(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "future"],
  [/(?<![\p{L}])(?:s[aei]*mp[aeo]*l[ei]?|симпл[ае]?|симпель|симпол)(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "simple"],
  [/(?<![\p{L}])(?:[kc]ont[aei]*n\p{L}{0,7}s|контин\p{L}{0,5}с|континью|контини)(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "continuous"],
  [/(?<![\p{L}])(?:progres+iv\p{L}?|прогрес+ив\p{L}{0,2})(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "continuous"], [/\bprogressive\b/g, "continuous"],
  [/(?<![\p{L}])(?:p[ei]?rf[ei][kc]*t?|перфект\p{L}?|пёрфект)(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "perfect"],
  [/(?<![\p{L}])(?:indefinite?|индефинит\p{L}?)(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "simple"],
  [/(?<![\p{L}])(?:kondi[ts]*h?i?[oy]*n+al\p{L}*|кондишн\p{L}*|кондиционал\p{L}*)(?:['-]?(?:n(?:i|ing)|d(?:a|an)|ga|lar(?:ni|da)?|ning))?(?![\p{L}])/gu, "conditional"],
];
const NAMES = ["present", "simple", "continuous", "perfect", "future"], FULL = /\b(present|past|future)\s+(perfect continuous|perfect|continuous|simple)\b/;
const apart = (a: string, b: string) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
const WORDS: [RegExp, string][] = [ // the names in Uzbek and Russian, the longest first
  [/hozirgi tugallangan davom\S*( zamon)?|настоящ\S* соверш\S* (длит|продолж)\S*/g, "present perfect continuous"], [/o'tgan tugallangan davom\S*( zamon)?|прошедш\S* соверш\S* (длит|продолж)\S*/g, "past perfect continuous"], [/kelasi tugallangan davom\S*( zamon)?|будущ\S* соверш\S* (длит|продолж)\S*/g, "future perfect continuous"],
  [/(hozirgi (davom\S*|aniq)|davom\S* hozirgi)( zamon)?|настоящ\S* (длит|продолж)\S*/g, "present continuous"], [/(o'tgan davom\S*|davom\S* o'tgan)( zamon)?|прошедш\S* (длит|продолж)\S*/g, "past continuous"], [/kelasi davom\S*( zamon)?|будущ\S* (длит|продолж)\S*/g, "future continuous"],
  [/(hozirgi tugallangan|tugallangan hozirgi)( zamon)?|настоящ\S* соверш\S*/g, "present perfect"], [/(o'tgan tugallangan|avval o'tgan)( zamon)?|прошедш\S* соверш\S*|предпрошедш\S*/g, "past perfect"], [/kelasi tugallangan( zamon)?|будущ\S* соверш\S*/g, "future perfect"],
  [/(hozirgi (oddiy|kelasi|-?kelasi)|oddiy hozirgi)( zamon)?|(настоящ\S* прост|прост\S* настоящ)\S*/g, "present simple"], [/(o'tgan oddiy|oddiy o'tgan)( zamon)?|(прошедш\S* прост|прост\S* прошедш)\S*/g, "past simple"], [/(kelasi oddiy|oddiy kelasi)( zamon)?|(будущ\S* прост|прост\S* будущ)\S*/g, "future simple"],
  [/hozirgi zamon|настоящ\S* врем\S*/g, "present simple"], [/o'tgan zamon|прошедш\S* врем\S*/g, "past simple"],
];
/** The message with every name of a tense written the English way. Nothing changes when no tense is named. */
export function named(m: string): string {
  const english = PLACE.reduce((x, [from, to]) => x.replace(from, to), m).replace(/\b(present|past|future) and (?=(present|past|future)\b)/g, "$1 and ");
  const typed = FULL.test(english) ? english : english.replace(/[a-z]{5,12}/g, (w) => NAMES.find((n) => w !== n && Math.abs(w.length - n.length) < 3 && apart(w, n) <= (n.length > 6 ? 2 : 1)) ?? w), said = FULL.test(typed) ? typed : english;
  return WORDS.reduce((x, [from, to]) => x.replace(from, to), said);
}
const WHOLE = /\b(?:(present|past|future)\s+)?(perfect continuous|perfect|continuous|simple)\b/g;
/** The tenses named in a message, in order: "present simple va continuous" are two present ones. */
export function tensesIn(m: string): Rule[] {
  const text = named(m), out: Rule[] = []; let time = ""; if (!FULL.test(text)) return out;
  for (const [, t, kind] of text.matchAll(WHOLE)) { time = t ?? time; const rule = time && rules.find((r) => r.id === `${time}-${kind.replace(" ", "-")}`); if (rule && !out.includes(rule)) out.push(rule); }
  return out;
}

/** "simple", "too", "enough" stand in ordinary questions too, so a rule is taken from everyday words only when grammar is meant. */
export const ruleIn = (m: string): Rule | undefined => tensesIn(m)[0] ?? rules.find((r) => r.keys.test(named(m))) ?? (ARTICLE.test(m) ? rules.find((r) => r.id === "articles") : undefined);
/** "когда ставить the", "a va an qachon ishlatiladi" */
const ARTICLE = /(?:когда|qachon|nega|nimaga|почему|зачем|qanday|нуж\S*|став\S*|ishlat\S*|qo'y\S*|kerak).*(?:^|\s)(?:a|an|the)(?=\s|$|[?,.])|(?:^|\s)(?:a|an|the)\s.*(?:ishlat|qo'y|став|нуж|kerak)/;
/** Two rules named together. */
export function twoIn(m: string): [Rule, Rule] | null {
  const tenses = tensesIn(m); if (tenses.length > 1) return [tenses[0], tenses[1]];
  if (/\bhave (been|done)\b/.test(m) && /\bhad (been|done)\b/.test(m)) return [rules.find((r) => r.id === "present-perfect")!, rules.find((r) => r.id === "past-perfect")!];
  const types = [...m.matchAll(/(birinchi|1|ikkinchi|2|uchinchi|3|first|second|third|перв\S*|втор\S*|трет\S*)(?:-?(?:tur|chi|й|го))?(?=[^.?!]*(shart|conditional|услов))/g)].map((x) => (/^(b|1|f|п)/.test(x[1]) ? "first-conditional" : /^(i|2|s|в)/.test(x[1]) ? "second-conditional" : "third-conditional")), two = [...new Set(types)];
  if (two.length > 1) return [rules.find((r) => r.id === two[0])!, rules.find((r) => r.id === two[1])!];
  const others = [...tenses, ...rules.filter((r) => ["going-to", "used-to", "first-conditional", "second-conditional", "third-conditional", "passive", "gerund", "modals", "wish"].includes(r.id) && r.keys.test(m))], all = /\bwill\b/.test(m) && others.some((r) => r.id === "going-to") ? [rules.find((r) => r.id === "future-simple")!, ...others] : others, set = [...new Set(all)];
  return set.length > 1 ? [set[0], set[1]] : null;
}
export const between = ([a, b]: [Rule, Rule]): Versus | undefined => versus.find((v) => v.ids.includes(a.id) && v.ids.includes(b.id));
export const lessonOf = (r: Rule) => lessons[r.id];

export const WHY = /(^|\s)(nega|nimaga|nima uchun|nima sababdan|sababi|почему|зачем|отчего|why|what for)(?=\s|[?,.!]|$)/, TELL = /tushuntir|gapirib ber|qoida|haqida|объясн|расскаж|правил|explain|tell me about|rule|describe/;
export const whyOf = (m: string): Why | undefined => (WHY.test(m) ? whys.find((w) => w.find.test(m)) : undefined);

/** Short words that only make sense after an earlier question. */
export const MORE = {
  why: /^(a |va |xo'sh |а |и |but |and )?(nega|nimaga|nima uchun|sababi( nima)?|sababini (ayt|tushuntir)\S*|почему|зачем|why)( (shunday|unaqa|bunaqa|bunday|unday|ekan|это|так|именно так|is that|is it so|so))?[?!. ]*$/,
  examples: /^((yana|ko'proq|boshqa|bir nechta|menga|\d) )*(misol|gap)(lar)?(ni)?( (ber|ayt|keltir|kerak|yoz|bormi)\S*)*( menga)?[?!. ]*$|^(ещ[её] |больше |другие |дай |приведи |давай )*(пример\S*|предложени\S*)[?!. ]*$|^((give me|some|more|another|other|one more|an|show me) )*examples?( please)?[?!. ]*$/,
  simpler: /tushunmadim|tushunarsiz|tushunmayapman|(oddiyroq|soddaroq|osonroq|qisqaroq|sodda qilib)|не понял|не понимаю|непонятно|(проще|попроще|короче|простыми словами)|(don't|didn't|do not) (understand|get it)|(simpler|easier|in simple words|shorter)/,
  whole: /^(batafsil\S*( (ayt|tushuntir|gapir)\S*)?|to'liq\S*|kengroq|yana (ayt|tushuntir|gapir)\S*|davomini ayt|qoidasi(ni)?( ayt| tushuntir| qanday)?\S*|(shuni|uni|buni) tushuntir\S*|подробн\S*|объясни( это| подробнее)?|расскажи (подробнее|ещ[её])|ещ[её]( раз)?|(tell me )?more( about it)?|in detail|explain (it|this|that|more)|again)( (ber|bering|iltimos|please|пожалуйста))*[?!. ]*$/,
  test: /^(ha|xo'p|mayli|albatta|bo'ladi|bo'pti|qani|kel(ing)?|tayyorman|boshla\S*|давай\S*|да|хорошо|ок(ей)?|готов\S*|начн\S*|yes|yeah|ok(ay)?|sure|ready|let's go|go)[, ]*((mashq|test|tekshir|sina|boshla|проверь|потрен|тест|test|practi)\S*)?[?!. ]*$|^(mashq|test|sinab ko'r|tekshir\S*|тест|упражнени\S*|потренируемся|exercise|practice|quiz)\S*( (qilamiz|qilaylik|ber|kerak|please|me))*[?!. ]*$/,
  minus: /^(a |а |and )?(inkor|yo'q shakli|отрица|negative)\S*( (shakl|gap|form|sentence)\S*)?( (qanday|nima|bo'ladi|yasaladi|aytiladi|как\S*|how))*[?!. ]*$/,
  ask: /^(a |а |and )?(so'roq|savol|вопросительн|вопрос|question)\S*( (shakl|gap|form|sentence|форма)\S*)?( (qanday|nima|bo'ladi|yasaladi|tuziladi|beriladi|как\S*|how))*[?!. ]*$/,
};
