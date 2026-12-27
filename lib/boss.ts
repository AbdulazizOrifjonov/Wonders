// Who may open the admin panel (/admin). The code of this site is open to everybody, so no secret is in it. The ways in: the owner's own account on this site, by username
// and password like everybody's (OWNED in lib/owner.ts); a ticket that only the owner's computer can sign (Admin.cmd, scripts/admin.ts); and, once the owner writes it in Vercel as ADMIN_PASSWORD, that password instead of the account's.
import { createHash, createPublicKey, pbkdf2Sync, randomBytes, timingSafeEqual, verify } from "node:crypto";
import { DOOR } from "./door.ts";
import { BOSS, signedPart, TICKET } from "./owner.ts";
import type { Store } from "./store.ts";

let made: { from: string; keys: string[] } | undefined;
/** The same keys that lib/useMe.ts makes out of the password: with a small and with a capital first letter. The first one stands for both. */
function keys(): string[] | null {
  const word = process.env.ADMIN_PASSWORD?.trim().normalize("NFKC"); if (!word) return null;
  if (made?.from !== word) made = { from: word, keys: [...new Set([word[0].toLowerCase() + word.slice(1), word[0].toUpperCase() + word.slice(1)])].map((x) => pbkdf2Sync(x, `wonders:${BOSS}`, 250_000, 16, "sha256").toString("hex")) };
  return made.keys;
}
const equal = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const hash = (x: string) => createHash("sha256").update(x).digest("hex");

/** So many wrong passwords in six hours, from all visitors together: then nobody comes in by password, not even with the right one. The owner's own devices have their pass. */
export const TRIES = 15; const SPAN = 6 * 3_600_000, PASS = 60 * 86_400, REST = 60_000;
type Seen = { span: number; wrong: number; good: number };
const lately = new WeakMap<Store, Seen>();
/** The key as it is kept, when it is the owner's; "none": no password is set, so the name is like any other. */
export async function boss(box: Store, key: unknown, clock: () => number = Date.now): Promise<{ key: string } | "none" | "no" | "many"> {
  const all = keys(); if (!all) return "none"; if (typeof key !== "string") return "no";
  const now = clock(), span = Math.floor(now / SPAN); let me = lately.get(box); if (!me || me.span !== span) lately.set(box, (me = { span, wrong: 0, good: 0 })); if (me.wrong >= TRIES) return "many";
  const right = all.map((k) => equal(key, k)).some(Boolean); if (right && now - me.good < REST) return { key: all[0] }; // every ten seconds while the app is open
  const at = `wrong:${span}`; me.wrong++; const n = await box.bump(at, 1, SPAN / 1000); // counted before it is answered: a thousand guesses at once are a thousand
  if (n > TRIES) { me.wrong = TRIES; return "many"; } if (!right) return "no";
  me.wrong--; me.good = now; await box.bump(at, -1, SPAN / 1000); return { key: all[0] };
}

/** Without ADMIN_PASSWORD the password of the owner's account guards the panel, so guessing at it comes to an end too: after so many different keys in six hours no key is taken any more. Only different
    ones count: an old phone that goes on with a former password has guessed once, not a thousand times. The devices that are in already have their pass. */
export const GUESSES = 30; const tried = new WeakMap<Store, { span: number; seen: Set<string>; n: number; read: number }>();
export async function fair(box: Store, key: string, right: boolean, clock: () => number = Date.now): Promise<boolean> {
  const now = clock(), span = Math.floor(now / SPAN), at = `guess:${span}`; let me = tried.get(box); if (!me || me.span !== span) tried.set(box, (me = { span, seen: new Set(), n: 0, read: -Infinity }));
  if (right) { if (me.n < GUESSES && now - me.read > 10_000) { me.n = Math.max(me.n, (await box.get<number>(at)) ?? 0); me.read = now; } return me.n < GUESSES; }
  const mark = hash(key); if (me.n >= GUESSES || me.seen.has(mark)) return false; me.seen.add(mark);
  if ((await box.bump(`${at}:${mark}`, 1, SPAN / 1000)) === 1) me.n = Math.max(me.n, await box.bump(at, 1, SPAN / 1000)); return false;
}

/** A ticket from the owner's computer: signed there, good for a few minutes and for one device. */
export async function goodTicket(box: Store, ticket: unknown, clock: () => number = Date.now, door = DOOR): Promise<boolean> {
  const m = typeof ticket === "string" && door ? TICKET.exec(ticket) : null; if (!m) return false; const [, until, once, sign] = m, left = parseInt(until, 36) - clock();
  if (left <= 0 || left > LONGEST) return false;
  try { if (!verify(null, Buffer.from(signedPart(until, once)), createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: door }, format: "jwk" }), Buffer.from(sign, "base64url"))) return false; } catch { return false; }
  return (await box.bump(`ticket:${once}`, 1, LONGEST / 1000)) === 1;
}
const LONGEST = 20 * 60_000;

/** A pass for one device: a long random number, so guessing it is hopeless. It ends with what it was given for: a new password, or a new key of the owner's computer.
    `own` is the trace of the key of the owner's account, as it is kept with the account: null while ADMIN_PASSWORD stands in its place. */
export async function givePass(box: Store, by: "word" | "door" | { own: string } = "word"): Promise<string> { const pass = randomBytes(32).toString("hex"); await box.set(`pass:${hash(pass)}`, hash(by === "door" ? DOOR : by === "word" ? keys()![0] : `own:${by.own}`), PASS); return pass; }
export async function goodPass(box: Store, pass: unknown, own: string | null = null): Promise<boolean> { if (typeof pass !== "string" || !/^[0-9a-f]{64}$/.test(pass)) return false; const by = await box.get<string>(`pass:${hash(pass)}`), all = keys(); return !!by && ((!!DOOR && by === hash(DOOR)) || (all ? by === hash(all[0]) : !!own && by === hash(`own:${own}`))); }
export const ready = () => !!keys();
