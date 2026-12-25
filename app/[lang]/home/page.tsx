// The home page once more, at an address of its own. The app opens at "/", but every link inside it leads here: asked for a part of "/",
// Vercel sends the whole page instead (the rewrite of the root loses ".rsc"), and Next.js then loads the entire app anew.
export { default } from "../page";
export const revalidate = 86_400;
