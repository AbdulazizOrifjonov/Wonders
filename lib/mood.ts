// What the robot teacher feels, as numbers: the face, the arms and the light of every mood. lib/robot.ts moves the
// model between them on springs, so one feeling flows into the next. Nothing here knows about 3D, so tests can read it.
import type { Block } from "./tutor.ts";

export const MOODS = ["calm", "hello", "happy", "proud", "listen", "think", "wow", "sorry", "explain", "wink", "love"] as const;
export type Mood = (typeof MOODS)[number];

/** The calm robot. Sizes are in the units of the model, angles in radians; `out` lifts an arm sideways, `fore` forward, `bend` and `turn` move the elbow.
    `twist` turns the forearm: 0 shows the back of the hand with the thumb by the body, 1.57 points the thumb forward, 3.14 shows the palm. `curl` closes the fingers,
    `point` leaves the first finger straight, `thumb` stretches (1) or folds (-1) the thumb of the right hand. */
export const REST = {
  eyeW: 0.088, eyeH: 0.128, eyeBend: 0, eyeTilt: 0, lookX: 0, lookY: 0, wink: 0,
  browY: 0, browTilt: 0, browBend: 0.022, browOdd: 0, mouthW: 0.13, smile: 0.62, open: 0, mouthX: 0, cheeks: 0.35,
  headX: 0, headY: 0, headZ: 0, lean: 0, hop: 0, dots: 0, sparks: 0, hearts: 0, drop: 0, waves: 0, wave: 0,
  leftOut: 0.3, leftFore: 0.12, leftBend: 0.5, leftTurn: 0.12, leftTwist: 1.25, leftCurl: 0.28, rightOut: 0.3, rightFore: 0.12, rightBend: 0.5, rightTurn: 0.12, rightTwist: 1.25, rightCurl: 0.28, point: 0, thumb: 0,
  red: 0.36, green: 0.74, blue: 1,
};
export type Pose = typeof REST;

export const POSES: Record<Mood, Partial<Pose>> = {
  calm: {},
  hello: { browY: 0.03, smile: 0.95, open: 0.12, mouthW: 0.145, cheeks: 0.85, headZ: 0.09, headX: -0.04, wave: 1, rightOut: 2.1, rightFore: 0.2, rightBend: 0.3, rightTurn: -0.55, rightTwist: 3.14, rightCurl: 0.02, thumb: 0.35 },
  happy: { eyeW: 0.115, eyeH: 0.036, eyeBend: 0.085, browY: 0.045, smile: 1, open: 0.42, mouthW: 0.155, cheeks: 1, headX: -0.08, hop: 1, sparks: 1, leftOut: 2.15, leftFore: 0.25, leftBend: 0.25, leftTurn: -0.2, rightOut: 2.15, rightFore: 0.25, rightBend: 0.25, rightTurn: -0.2, leftTwist: 3.0, rightTwist: 3.0, leftCurl: 0.03, rightCurl: 0.03, thumb: 0.3, red: 0.42, green: 0.86, blue: 1 },
  proud: { eyeW: 0.112, eyeH: 0.036, eyeBend: 0.07, browY: 0.03, smile: 1, open: 0.1, mouthW: 0.15, cheeks: 0.9, headX: -0.13, headZ: 0.07, sparks: 0.7, leftOut: 0.95, leftFore: -0.1, leftBend: 0.25, leftTurn: 1.9, rightOut: 0.95, rightFore: -0.1, rightBend: 0.25, rightTurn: 1.9, leftTwist: 0.35, rightTwist: 0.35, leftCurl: 0.55, rightCurl: 0.55, red: 0.4, green: 0.82, blue: 1 },
  listen: { eyeW: 0.094, eyeH: 0.142, browY: 0.035, browBend: 0.03, smile: 0.45, mouthW: 0.085, headZ: -0.17, headX: 0.05, headY: -0.12, lean: 0.05, waves: 1, rightOut: 1.45, rightFore: 0.35, rightBend: 0.15, rightTurn: -1.85, rightTwist: 2.9, rightCurl: 0.2, red: 0.3, green: 0.95, blue: 0.86 },
  think: { eyeH: 0.112, lookX: 0.05, lookY: 0.05, browY: 0.02, browOdd: 0.055, browTilt: -0.012, smile: 0.12, mouthW: 0.07, mouthX: 0.05, cheeks: 0.15, headZ: 0.11, headY: 0.2, headX: -0.07, dots: 1, rightOut: 0.12, rightFore: 1.05, rightBend: 1.78, rightTurn: 0.5, leftOut: 0.1, leftFore: 0.3, leftBend: 1.45, leftTurn: 0.85, rightTwist: 2.5, rightCurl: 0.95, point: 0.85, leftTwist: 2.2, leftCurl: 0.35, red: 0.62, green: 0.66, blue: 1, thumb: 0.2 },
  wow: { eyeW: 0.108, eyeH: 0.158, browY: 0.075, browBend: 0.045, smile: 0.1, mouthW: 0.098, open: 0.78, cheeks: 0.55, headX: -0.1, hop: 0.45, sparks: 0.5, leftOut: 0.95, leftFore: 0.45, leftBend: 1.3, leftTurn: -0.75, rightOut: 0.95, rightFore: 0.45, rightBend: 1.3, rightTurn: -0.75, leftTwist: 2.8, rightTwist: 2.8, leftCurl: 0.02, rightCurl: 0.02, thumb: 0.3, red: 0.55, green: 0.88, blue: 1 },
  sorry: { eyeH: 0.1, eyeTilt: -0.02, lookY: -0.035, browY: 0.01, browTilt: -0.05, browBend: 0, smile: -0.72, mouthW: 0.085, cheeks: 0.1, headX: 0.17, headZ: 0.08, lean: 0.04, drop: 1, leftOut: 0.08, leftFore: 0.42, leftBend: 0.75, leftTurn: 0.62, rightOut: 0.08, rightFore: 0.42, rightBend: 0.75, rightTurn: 0.62, leftTwist: 1.4, rightTwist: 1.4, leftCurl: 0.45, rightCurl: 0.45, red: 0.38, green: 0.5, blue: 1 },
  explain: { browY: 0.022, browOdd: 0.02, smile: 0.7, mouthW: 0.14, cheeks: 0.45, headZ: -0.05, headY: -0.08, rightOut: 0.5, rightFore: 0.62, rightBend: 2.0, rightTurn: -0.3, leftOut: 0.42, leftFore: 0.3, leftBend: 1.25, leftTurn: -0.35, rightTwist: 0.35, rightCurl: 1, point: 1, thumb: -1, leftTwist: 0.9, leftCurl: 0.1 },
  wink: { wink: 1, browY: 0.03, browOdd: 0.045, smile: 0.95, open: 0.1, mouthW: 0.14, mouthX: 0.02, cheeks: 0.9, headZ: 0.16, headY: 0.06, sparks: 0.35, rightOut: 0.66, rightFore: 0.75, rightBend: 1.2, rightTurn: 0.42, rightTwist: 1.75, rightCurl: 1, thumb: 1 },
  /* thanked or praised: both hands on the heart */
  love: { eyeW: 0.112, eyeH: 0.036, eyeBend: 0.08, browY: 0.035, smile: 1, open: 0.1, mouthW: 0.145, cheeks: 1.25, headX: -0.02, headZ: 0.13, hearts: 1, leftOut: 0.16, leftFore: 0.5, leftBend: 1.75, leftTurn: 0.95, leftTwist: 2.9, leftCurl: 0.2, rightOut: 0.16, rightFore: 0.62, rightBend: 1.6, rightTurn: 0.95, rightTwist: 2.9, rightCurl: 0.2, red: 0.6, green: 0.8, blue: 1 },
};
export const pose = (mood: Mood): Pose => ({ ...REST, ...POSES[mood] });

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
