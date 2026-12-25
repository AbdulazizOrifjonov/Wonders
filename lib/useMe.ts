"use client";
import { api } from "./net";
import { useSyncExternalStore } from "react";
import { cardOf, parse } from "./progress";
import type { Person, Ranking } from "./players";

/** Who the learner is for others: the username, the key that proves it (made here, sent only to this site) and the picture, 320 points wide.
    Everything stays on this phone until a username is chosen; from then on the card and the picture are seen by whoever knows the name. */
export type Me = { user: string | null; key: string; /** a JPEG as text */ photo: string | null; /** its number on the server */ v: number; /** a battle that is still going on */ duel: string | null };
const KEY = "wonders.me", nobody: Me = { user: null, key: "", photo: null, v: 0, duel: null }, all = new Set<() => void>();
let me: Me | undefined, sent = "", sentAt = 0;

function read(): Me {
  if (!me) { try { const x = JSON.parse(localStorage.getItem(KEY) ?? "{}"); me = { user: typeof x.user === "string" ? x.user : null, key: typeof x.key === "string" ? x.key : "", photo: typeof x.photo === "string" ? x.photo : null, v: Number(x.v) || 0, duel: typeof x.duel === "string" ? x.duel : null }; } catch { me = nobody; } }
  return me;
}
function put(more: Partial<Me>) { me = { ...read(), ...more }; try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* private mode: kept until the page closes */ } all.forEach((tell) => tell()); }
export const useMe = () => useSyncExternalStore((tell) => { const other = (e: StorageEvent) => { if (e.key === KEY) { me = undefined; tell(); } }; all.add(tell); addEventListener("storage", other); return () => { all.delete(tell); removeEventListener("storage", other); }; }, read, () => nobody);
export const setDuel = (duel: string | null) => { if (read().duel !== duel) put({ duel }); };

const card = () => { let kept: string | null = null; try { kept = localStorage.getItem("wonders.progress"); } catch {} return cardOf(parse(kept), Date.now()); };
const fresh = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
/** An answer of the server, or the short name of what went wrong. */
async function post<T>(path: string, body: object, most: number): Promise<T | string> { // after `most` milliseconds the connection counts as dead
  try { const r = await api(path, { method: "POST", body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(most) }), x = await r.json().catch(() => null); return r.ok && x ? (x as T) : String(x?.error ?? "net"); } catch { return "net"; }
}

/** Takes a username, or sends the card again under the one that is there. Null when it went well. */
export async function claim(user = read().user, picture = false): Promise<string | null> {
  const m = read(), key = m.key || fresh(), c = card(); if (!user) return "name"; if (!m.key) put({ key });
  const got = await post<Person>("/api/people", { user, key, card: c, ...((picture || user !== m.user) && { photo: m.photo }), ...(m.user && m.user !== user && { before: m.user }) }, 25_000);
  if (typeof got === "string") return got;
  sent = JSON.stringify(c); sentAt = Date.now(); put({ user: got.user, v: got.photo }); return null;
}
/** The card that others see follows what the learner does, but not with every single answer. */
export function follow(soon = false) { if (read().user && Date.now() - sentAt > (soon ? 2_000 : 300_000) && JSON.stringify(card()) !== sent) { sentAt = Date.now(); void claim(); } }
export function setPhoto(photo: string | null) { put({ photo }); if (read().user) void claim(undefined, true); }

/** Asks about battles. If the server has forgotten this learner (it keeps names for a long time, but promises nothing), the phone says once more who it is. */
export async function battle<T>(what: string, more: object = {}): Promise<T | string> {
  const go = () => { const { user, key } = read(); return post<T>(what === "bot" ? "/api/battle?bot" : "/api/battle", { do: what, user, key, ...more }, what === "pick" ? 4_000 : what === "here" ? 6_000 : 12_000); }, got = await go();
  if (got !== "who" || !read().user) return got;
  const lost = await claim(undefined, true); if (lost === "taken") { put({ user: null }); return "taken"; }
  return lost ?? go();
}
export const find = async (user: string): Promise<(Person & { now: number }) | string> => { try { const r = await fetch(`/api/people?u=${encodeURIComponent(user)}`, { cache: "no-store", signal: AbortSignal.timeout(12_000) }), x = await r.json(); return r.ok ? x : String(x?.error ?? "net"); } catch { return "net"; } };
/** The best players and the learner's own place among them. */
export const ranking = async (): Promise<Ranking | string> => { try { const r = await fetch(`/api/people?top=${encodeURIComponent(read().user ?? "")}`, { cache: "no-store", signal: AbortSignal.timeout(12_000) }), x = await r.json(); return r.ok ? x : String(x?.error ?? "net"); } catch { return "net"; } };
/** The address of somebody's picture. */
export const photoOf = (p: { user: string; photo: number }) => (p.photo ? `/api/people/photo?u=${encodeURIComponent(p.user)}&v=${p.photo}` : null);
