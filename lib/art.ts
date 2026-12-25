import { isCast } from "./cast.ts";

/** File name of a word picture: the character code of its icon, without the "show as a picture" mark. */
export const picFile = (icon: string) => `${[...icon].map((c) => c.codePointAt(0)!.toString(16)).filter((c) => c !== "fe0f").join("-")}.webp`;

/** The widths scripts/pictures.py makes. The 320 px picture lies in the folder itself, the others in a folder named after the width. */
export const WIDTHS = { "3d": [160, 320, 640, 960], emoji: [160, 320, 640] };
export const MAIN = 320;
/** The people lie under a name of their own: they replaced older figures, which a phone may still keep under the plain names. */
export const fileOf = (name: string) => `${name.startsWith("person") || isCast(name) ? "who-" : ""}${name}.webp`;
/** Every size of a picture: the browser takes the one that fits the place and the screen, so nothing is stretched and the edges stay sharp. */
/** A device keeps the pictures for a week; when the 3D ones are photographed anew, a new number here brings them to everybody at once. */
export const SHOT = { "3d": "?v=5", emoji: "" };
export const sharp = (kind: keyof typeof WIDTHS, file: string, sizes: string) => ({
  src: `/${kind}/${file}${SHOT[kind]}`, srcSet: WIDTHS[kind].map((w) => `/${kind}/${w === MAIN ? "" : `${w}/`}${file}${SHOT[kind]} ${w}w`).join(", "), sizes, alt: "", draggable: false,
});
/** How large a picture is shown, read from its Tailwind classes: "size-14 sm:size-24" is 56 px, and 96 px on a wide screen. */
export function shownAt(classes: string) {
  const px = (at: string) => { const m = classes.match(new RegExp(`(?:^|\\s)${at}size-(\\d+)(?![\\d/])`)); return m ? Number(m[1]) * 4 : 0; }, small = px("") || 120, wide = px("sm:");
  return wide ? `(min-width: 40rem) ${wide}px, ${small}px` : `${small}px`;
}
