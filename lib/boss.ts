// Who may open the admin panel (/admin). The code of this site is open to everybody, so the password is not in it: the owner writes it in Vercel as ADMIN_PASSWORD.
import { createHash, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import { BOSS } from "./owner.ts";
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

/** A pass for one device: a long random number, so guessing it is hopeless. A new password ends all of them. */
export async function givePass(box: Store): Promise<string> { const pass = randomBytes(32).toString("hex"); await box.set(`pass:${hash(pass)}`, hash(keys()![0]), PASS); return pass; }
export async function goodPass(box: Store, pass: unknown): Promise<boolean> { const all = keys(); return !!all && typeof pass === "string" && /^[0-9a-f]{64}$/.test(pass) && (await box.get<string>(`pass:${hash(pass)}`)) === hash(all[0]); }
export const ready = () => !!keys();
