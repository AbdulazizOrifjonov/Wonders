/** The username of the owner of the site. Once ADMIN_PASSWORD is there (lib/boss.ts), nobody else can have it. */
export const BOSS = "abdulaziz";
/** The third thing that is asked, besides the username and the password: the name in the profile. A surname may follow it. */
export const ownersName = (name: unknown) => String(name ?? "").trim().toLowerCase().split(/\s+/)[0] === BOSS;
/** How much fits into one piece of news: letters of the title, of the text, and of the picture as text. */
export const TITLE = 90, TEXT = 2_000, PICTURE = 260_000;
