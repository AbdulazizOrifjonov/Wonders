"use client";
import { useSyncExternalStore } from "react";
import type { Guest, Numbers } from "./live";
import type { Sent } from "./letters";
import type { News } from "./news";
import { BOSS } from "./owner";
import type { Row } from "./players";
import { parse } from "./progress";
import { getMe, useMe } from "./useMe";

/** The answers of app/api/admin. */
export type Answers = { door: { pass: string }; in: { pass: string }; now: Pick<Numbers, "now" | "online" | "today" | "fresh" | "games">; look: Numbers; guests: { now: number; all: number; guests: Guest[] }; users: { now: number; all: number; users: (Row & { user: string })[] }; remove: { user: string }; rename: { user: string }; news: Written; send: Written; drop: Written; list: Written };
/** Everything the owner has written: to all visitors, and to those who were picked. */
export type Written = { news: News[]; letters: Sent[] };
const KEY = "wonders.admin", YOUNG = 20_000; let pass = "", given = 0;
const ask = async <K extends keyof Answers>(what: K, more: object): Promise<Answers[K] | string> => { try { const r = await fetch("/api/admin", { method: "POST", body: JSON.stringify({ do: what, ...more }), cache: "no-store", signal: AbortSignal.timeout(25_000) }), x = await r.json().catch(() => null); return r.ok && x ? x : String(x?.error ?? "net"); } catch { return "net"; } };
const have = () => { try { pass ||= localStorage.getItem(KEY) ?? ""; } catch { /* private mode: only until the page closes */ } return pass; };
const keep = (x: string) => { pass = x; given = x ? Date.now() : 0; try { if (x) localStorage.setItem(KEY, x); else localStorage.removeItem(KEY); } catch { /* private mode */ } };
/** Asks with the pass of this device. One that was given a moment ago may not have reached every server of the site yet, so it is tried again. */
async function withPass<K extends keyof Answers>(what: K, more: object): Promise<Answers[K] | string> { for (;;) { const got = await ask(what, { ...more, pass }); if (got !== "pass" || Date.now() - given > YOUNG) return got; await new Promise((r) => setTimeout(r, 700)); } }

/** A ticket from the owner's computer gives this device a pass; the answer is what went wrong, or null. */
export async function enter(ticket: string): Promise<string | null> { const got = await ask("door", { ticket }); if (typeof got === "string") return got; keep(got.pass); return null; }
/** Asks the server. Without a pass, or when it has ended: "door" for a stranger, while a device on which the owner is signed in gets a new one without a question. */
export async function admin<K extends keyof Answers>(what: K, more: object = {}): Promise<Answers[K] | string> {
  if (have()) { const got = await withPass(what, more); if (got !== "pass") return got; keep(""); }
  const { user, key } = getMe(); if (user !== BOSS) return "door"; let name = ""; try { name = parse(localStorage.getItem("wonders.progress")).name; } catch { /* none */ }
  const got = await ask("in", { user, key, name }); if (typeof got === "string") return got; keep(got.pass); return withPass(what, more);
}
const never = () => () => {};
/** Does this device show the way to the panel? */
export const useBoss = () => { const mine = useSyncExternalStore(never, () => !!have(), () => false); return useMe().user === BOSS || mine; };
