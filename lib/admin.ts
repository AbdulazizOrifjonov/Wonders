"use client";
import type { Numbers } from "./live";
import type { News } from "./news";
import { BOSS } from "./owner";
import type { Row } from "./players";
import { parse } from "./progress";
import { getMe } from "./useMe";

/** The answers of app/api/admin. */
export type Answers = { in: { pass: string }; now: Pick<Numbers, "now" | "online" | "today">; look: Numbers; users: { now: number; all: number; users: (Row & { user: string })[] }; news: { news: News[] }; drop: { news: News[] }; list: { news: News[] } };
const KEY = "wonders.admin"; let pass = "";
const ask = async <K extends keyof Answers>(what: K, more: object): Promise<Answers[K] | string> => { try { const r = await fetch("/api/admin", { method: "POST", body: JSON.stringify({ do: what, ...more }), cache: "no-store", signal: AbortSignal.timeout(25_000) }), x = await r.json().catch(() => null); return r.ok && x ? x : String(x?.error ?? "net"); } catch { return "net"; } };
/** Asks with the pass of this device; without one, or when it has ended, the username, the password and the name give a new one. */
export async function admin<K extends keyof Answers>(what: K, more: object = {}): Promise<Answers[K] | string> {
  if (getMe().user !== BOSS) return "who"; try { pass ||= localStorage.getItem(KEY) ?? ""; } catch { /* private mode: only until the page closes */ }
  if (pass) { const got = await ask(what, { ...more, pass }); if (got !== "pass") return got; }
  const { user, key } = getMe(); let name = ""; try { name = parse(localStorage.getItem("wonders.progress")).name; } catch { /* none */ }
  const got = await ask("in", { user, key, name }); if (typeof got === "string") return got; pass = got.pass; try { localStorage.setItem(KEY, pass); } catch { /* private mode */ }
  return ask(what, { ...more, pass });
}
