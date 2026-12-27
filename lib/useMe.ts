"use client";
import { RULES } from "./arena";
import { api } from "./net";
import { useSyncExternalStore } from "react";
import { cardOf, join, parse } from "./progress";
import type { Person, Ranking } from "./players";
import { update } from "./useProgress";

/** Who the learner is for others: the username, the key that proves it (made here out of the password, sent only to this site) and the picture, 320 points wide.
    Everything stays on this phone until a username is chosen; from then on the card and the picture are seen by whoever knows the name, and a copy of the
    progress is kept for the owner: with the same name and password it all comes back in an app that was installed anew, or on another device. */
export type Me = { user: string | null; key: string; /** a JPEG as text */ photo: string | null; /** its number on the server */ v: number; /** only the owner of the site sees it */ mail: string; /** a battle that is still going on */ duel: string | null };
const KEY = "wonders.me", nobody: Me = { user: null, key: "", photo: null, v: 0, mail: "", duel: null }, all = new Set<() => void>();
/** The same number as in lib/players.ts: names of a former era are gone, the picture stays. */
const ERA = 2;
let me: Me | undefined, sent: string | null = "", sentAt = 0, refused = 0;

function read(): Me {
  if (!me) { try { const x = JSON.parse(localStorage.getItem(KEY) ?? "{}"); if (x.era !== ERA) x.user = x.key = x.duel = null; me = { user: typeof x.user === "string" ? x.user : null, key: typeof x.key === "string" ? x.key : "", photo: typeof x.photo === "string" ? x.photo : null, v: Number(x.v) || 0, mail: typeof x.mail === "string" ? x.mail : "", duel: typeof x.duel === "string" ? x.duel : null }; } catch { me = nobody; } }
  return me;
}
function put(more: Partial<Me>) { me = { ...read(), ...more }; try { localStorage.setItem(KEY, JSON.stringify({ ...me, era: ERA })); } catch { /* private mode: kept until the page closes */ } all.forEach((tell) => tell()); }
export const useMe = () => useSyncExternalStore((tell) => { const other = (e: StorageEvent) => { if (e.key === KEY) { me = undefined; tell(); } }; all.add(tell); addEventListener("storage", other); return () => { all.delete(tell); removeEventListener("storage", other); }; }, read, () => nobody);
/** The same outside of a component. */
export const getMe = read;
export const setDuel = (duel: string | null) => { if (read().duel !== duel) put({ duel }); };

const progress = () => { try { return localStorage.getItem("wonders.progress"); } catch { return null; } }, card = () => cardOf(parse(progress()), Date.now());
/** The same name and password make the same key on every device; the password itself never leaves this one. */
async function keyOf(user: string, password: string): Promise<string> {
  const text = new TextEncoder(), raw = await crypto.subtle.importKey("raw", text.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  return [...new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: text.encode(`wonders:${user}`), iterations: 250_000 }, raw, 128))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** An answer of the server, or the short name of what went wrong. */
async function post<T>(path: string, body: object, most: number): Promise<T | string> { // after `most` milliseconds the connection counts as dead
  try { const r = await api(path, { method: "POST", body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(most) }), x = await r.json().catch(() => null); return r.ok && x ? (x as T) : x?.gone === true ? "gone" : typeof x?.born === "string" ? `born:${x.born}` : String(x?.error ?? "net"); } catch { return "net"; }
}

/** The owner of the site has taken the username away. What was learned and the picture stay on this phone, and another name may be chosen. */
const leave = () => { refused = 0; put({ user: null, key: "", v: 0, duel: null }); };
/** Takes a username, or lets its owner in: the password decides. Null when it went well. */
export async function enter(user: string, password: string): Promise<string | null> {
  const m = read(), copy = progress(); let key = ""; try { key = await keyOf(user, password); } catch { return "cannot"; }
  const go = (last: string) => post<Person & { copy?: string; mail?: string }>("/api/people", { v: ERA, login: m.user !== user, user, key, card: card(), copy, ...(m.mail && { mail: m.mail }), ...(last && { last }), ...(m.photo && { photo: m.photo }), ...(m.user && m.user !== user && { before: m.user }) }, 25_000);
  let got = await go(m.key); if (typeof got === "string" && got.startsWith("born:")) got = await go(await keyOf(got.slice(5), password)); // the owner of the site has given this name in place of another: the password was chosen with that one
  if (got === "gone") { leave(); return enter(user, password); } if (typeof got === "string") return got.startsWith("born:") ? "taken" : got;
  let photo = m.photo; if (got.photo && (got.copy || !photo)) photo = await picture(got) ?? photo; else if (got.copy) photo = null;
  if (got.copy) update((p) => (m.user ? parse(got.copy!) : join(p, parse(got.copy!)))); sent = got.copy ?? copy; sentAt = got.copy ? 0 : Date.now(); refused = 0; put({ user: got.user, key, photo, v: got.photo, mail: m.mail || got.mail || "", duel: null }); void navigator.storage?.persist?.().catch(() => {}); return null;
}
const picture = async (p: Person): Promise<string | null> => { try { const r = await fetch(photoOf(p)!, { signal: AbortSignal.timeout(10_000) }); if (!r.ok) return null; const b = await r.blob(); return await new Promise((done) => { const f = new FileReader(); f.onload = () => done(String(f.result)); f.onerror = () => done(null); f.readAsDataURL(b); }); } catch { return null; } };
/** Sends the card and the copy again under the name that is there, with `photo` the picture too. */
async function claim(photo = false, copy: string | null = progress()): Promise<string | null> {
  const { user, key, photo: mine, mail } = read(); if (!user) return "name";
  const got = await post<Person>("/api/people", { v: ERA, user, key, card: card(), copy, mail, ...(photo && { photo: mine }) }, 25_000);
  if (got === "gone") leave(); if (typeof got === "string") return got;
  sent = copy; sentAt = Date.now(); refused = 0; put({ user: got.user, v: got.photo }); return null;
}
/** The learner has deleted everything: the copy goes too. */
export const forgetCopy = () => { if (read().user) void claim(false, null); };
/** The card that others see follows what the learner does, but not with every single answer. */
export function follow(soon = false) { if (read().user && Date.now() - sentAt > (soon ? 2_000 : 180_000) && progress() !== sent) { sentAt = Date.now(); void claim(); } }
export function setPhoto(photo: string | null) { put({ photo }); if (read().user) void claim(true); }

export function setMail(mail: string) { if (mail === read().mail) return; put({ mail }); if (read().user) void claim(); }

/** Asks about battles. If the server has forgotten this learner (it keeps names for a long time, but promises nothing), the phone says once more who it is.
    Whatever the server answers, the name stays on the phone: nobody is ever signed out by an answer, except when the owner of the site has deleted the account. */
export async function battle<T>(what: string, more: object = {}): Promise<T | string> {
  const go = () => { const { user, key } = read(); return post<T>(what === "bot" ? "/api/battle?bot" : "/api/battle", { v: RULES, do: what, user, key, ...more }, what === "pick" ? 4_000 : what === "here" ? 6_000 : 12_000); }, got = await go();
  if (got !== "who" || !read().user) return got;
  if (Date.now() - refused < 600_000) return "taken"; const lost = await claim(true); if (lost === "taken") refused = Date.now();
  return lost ?? go();
}
export const find = async (user: string): Promise<(Person & { now: number }) | string> => { try { const r = await fetch(`/api/people?u=${encodeURIComponent(user)}`, { cache: "no-store", signal: AbortSignal.timeout(12_000) }), x = await r.json(); return r.ok ? x : String(x?.error ?? "net"); } catch { return "net"; } };
/** The best players and the learner's own place among them. */
export const ranking = async (): Promise<Ranking | string> => { try { const r = await fetch(`/api/people?top=${encodeURIComponent(read().user ?? "")}`, { cache: "no-store", signal: AbortSignal.timeout(12_000) }), x = await r.json(); return r.ok ? x : String(x?.error ?? "net"); } catch { return "net"; } };
/** The address of somebody's picture. */
export const photoOf = (p: { user: string; photo: number }) => (p.photo ? `/api/people/photo?u=${encodeURIComponent(p.user)}&v=${p.photo}` : null);
