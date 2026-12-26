// What the teacher feels: read from an answer, heard in the voice. How it looks on a face stands in lib/face-mood.ts.
import type { Block } from "./tutor.ts";

export const MOODS = ["calm", "hello", "happy", "proud", "listen", "think", "wow", "sorry", "explain", "wink", "love"] as const;
export type Mood = (typeof MOODS)[number];

/** How a feeling changes the voice: pitch and speed are multiplied by these. */
export const COLOUR: Record<Mood, [pitch: number, speed: number]> = { calm: [1, 1], hello: [1.08, 1.02], happy: [1.12, 1.05], proud: [1.08, 1.02], listen: [1, 1], think: [0.97, 0.92], wow: [1.16, 1.04], sorry: [0.9, 0.92], explain: [1.02, 0.98], wink: [1.07, 1.02], love: [1.1, 0.98] };

const LOST = /tushunmadim|topilmadi|lug'atda yo'q|afsus|kechirasiz|javob kelmadi|не понял|не найден|в словаре нет|к сожалению|извини|did not understand|could not find|not in the dictionary|sorry|unfortunately/i;
const MEET = /^(assalom|salom|привет|здравствуй|hello|hi\b)/i, KIND = /arzimaydi|пожалуйста|you are welcome|barakalla|ofarin|отлично|молодец|well done|great job/i, FINE = /xatolar topilmadi|известных мне ошибок нет|none of the mistakes/i;
/** The feeling of an answer: by what it holds first, by its words after that. */
export function moodOf(turn: { parts: Block[]; bad?: string }): Mood {
  if (turn.bad || !turn.parts.length) return "sorry";
  const felt = turn.parts.find((p) => p.kind === "text" && p.feel); if (felt?.kind === "text" && felt.feel) return felt.feel;
  const words = turn.parts.flatMap((p) => (p.kind === "text" ? [p.text] : [])).join(" ").trim();
  if (FINE.test(words)) return "proud";
  if (turn.parts.some((p) => p.kind === "quiz")) return "wink";
  if (LOST.test(words) && !turn.parts.some((p) => p.kind === "cards")) return "sorry";
  if (MEET.test(words)) return "happy";
  if (KIND.test(words)) return "love";
  return turn.parts.some((p) => p.kind === "cards" && p.words.length > 2) ? "happy" : "explain";
}
