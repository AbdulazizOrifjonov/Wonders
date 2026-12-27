/** The username of the owner of the site. Once ADMIN_PASSWORD is there (lib/boss.ts), nobody else can have it. */
export const BOSS = "abdulaziz";
/** The moment in which the owner's account was made, as the server wrote it down. Whoever is signed in to that very account comes into the panel. The name alone would not do:
    if the store ever forgot it, a stranger could take it, but the server would give them another moment. Not a secret; to be written anew when usernames begin again (ERA in lib/players.ts). */
export const OWNED = 1_798_211_709_515;
/** The third thing that is asked, besides the username and the password: the name in the profile. A surname may follow it. */
export const ownersName = (name: unknown) => String(name ?? "").trim().toLowerCase().split(/\s+/)[0] === BOSS;
/** A ticket to the admin panel: until when, a number that is used once, and the signature of both (scripts/admin.ts writes it, lib/boss.ts reads it). */
export const TICKET = /^([0-9a-z]{6,10})\.([\w-]{16,32})\.([\w-]{86})$/;
export const signedPart = (until: string, once: string) => `wonders-admin:${until}.${once}`;
/** The ticket in what a camera has read, or in the address of the page. */
export const ticketIn = (text: string) => { const x = /(?:^|#k=)([\w-]+\.[\w-]+\.[\w-]+)$/.exec(text.trim())?.[1] ?? ""; return TICKET.test(x) ? x : null; };
/** How much fits into one piece of news: letters of the title, of the text, and of the picture as text. */
export const TITLE = 90, TEXT = 2_000, PICTURE = 260_000;
