/** The eighteen people of Wonders. A learner chooses one as the own figure, and one to be the teacher: every one of them has a face that speaks (lib/face.ts). Girls speak
    with the voices of women, boys with those of men. The first two are who stands there before anybody has chosen. Ten are also the AI players of lib/cast.ts. */
export const SEX = {
  personDoppi: "m", personScarf: "f", person: "m", personGirl: "f", personGlasses: "m", malika: "f", temur: "m", nilufar: "f", jasur: "m",
  personBun: "f", bekzod: "m", zilola: "f", sardor: "m", shahnoza: "f", islom: "m", kamola: "f", personCap: "m", personCurly: "f",
} as const satisfies Record<string, "f" | "m">;
export type Look = keyof typeof SEX;
export const LOOKS = Object.keys(SEX) as Look[];
export const isLook = (x: unknown): x is Look => typeof x === "string" && Object.hasOwn(SEX, x);
/** Of a learner who has chosen neither a figure nor a photo. */
export const LEARNER: Look = "personDoppi";
