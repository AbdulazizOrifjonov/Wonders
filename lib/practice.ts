export type Card = { id: string; box: number; due: number };
export type Question = { prompt: string; options: string[]; correct: number };
const DAY = 86_400_000;
export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const STEP = 20; // words in one step of the roadmap
const WAIT = [0, 1, 3, 7, 16, 35]; // days until a word in each box comes back

/** A right answer moves a word one box up; a wrong one sends it back to today's words. */
export function review(card: Card, right: boolean, now: number): Card {
  const box = right ? Math.min(card.box + 1, WAIT.length - 1) : 0;
  return { ...card, box, due: now + WAIT[box] * DAY };
}

export const dueCards = (cards: Card[], now: number) => cards.filter((c) => c.due <= now).sort((a, b) => a.due - b.due);

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Up to four different answers per question; pairs that share an answer never compete with each other. `extra` fills up short lists with wrong answers. */
export function makeQuiz(pairs: { prompt: string; answer: string }[], count: number, random: () => number = Math.random, extra: string[] = []): Question[] {
  const answers = [...new Set([...pairs.map((p) => p.answer), ...extra])];
  if (answers.length < 2) return [];
  return shuffle(pairs, random).slice(0, count).map(({ prompt, answer }) => {
    const wrong = shuffle(answers.filter((a) => a !== answer && !pairs.some((p) => p.prompt === prompt && p.answer === a)), random).slice(0, 3);
    const options = shuffle([answer, ...wrong], random);
    return { prompt, options, correct: options.indexOf(answer) };
  });
}

export const sameAnswer = (given: string, answer: string) => given.trim().toLowerCase().replace(/[.,!?]+$/, "") === answer.toLowerCase();
