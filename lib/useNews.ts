"use client";
// News for all visitors and the messages of the owner to this learner, in one list. What was seen last time is there at once, without the internet too; the newest comes after it.
import { useEffect, useSyncExternalStore } from "react";
import type { Letter } from "./letters";
import type { News } from "./news";
import { getMe, useMe } from "./useMe";

export type Post = News | Letter;
/** `all` is null while nobody has been asked yet, and "net" when there is nothing here and no connection. `unread`: the newest one that was neither opened nor put away; after two weeks it is no news any more. */
export type Posts = { all: Post[] | null | "net"; unread?: Post };
const KEY = "wonders.news", SHUT = "wonders.news.shut", MINE = "wonders.letters", OFTEN = 5 * 60_000, YOUNG = 14 * 86_400_000, NONE: Posts = { all: null }, tells = new Set<() => void>();
type Mine = { user: string; letters: Letter[]; /** up to where the server knows that they were read */ told: number };
let now = NONE, begun = false, asked = 0, asking = "", news: News[] | null | "net" = null, mine: Mine = { user: "", letters: [], told: 0 }, shut = 0, tried = 0;
const kept = <T>(key: string, good: (x: any) => boolean): T | null => { try { const x = JSON.parse(localStorage.getItem(key) ?? "null"); return good(x) ? x : null; } catch { return null; } };
const keep = (key: string, x: unknown) => { try { localStorage.setItem(key, JSON.stringify(x)); } catch { /* private mode: it comes again */ } };
function show() {
  const letters = mine.user && mine.user === getMe().user ? mine.letters : [], all = Array.isArray(news) ? [...letters, ...news].sort((a, b) => b.at - a.at) : letters.length ? letters : news;
  now = { all, unread: Array.isArray(all) ? all.find((n) => n.at > shut && Date.now() - n.at < YOUNG) : undefined }; for (const tell of tells) tell();
}
/** Asks for both. `rest`: not again so soon after the last time. */
async function look(rest = 20_000) {
  if (document.hidden || Date.now() - asked < rest) return; asked = Date.now(); const { user, key } = getMe(); asking = user ?? "";
  const newest = Math.max(0, ...(mine.user === user ? mine.letters : []).map((l) => l.at).filter((at) => at <= shut)), read = newest > mine.told ? newest : undefined;
  const [open, own] = await Promise.all([
    fetch("/api/news", { signal: AbortSignal.timeout(12_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as Promise<{ news: News[] } | null>,
    user ? (fetch("/api/letters", { method: "POST", body: JSON.stringify({ user, key, read }), cache: "no-store", signal: AbortSignal.timeout(12_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as Promise<{ letters: Letter[] } | null>) : null]);
  if (open) { news = open.news; keep(KEY, news); } else news ??= "net";
  if (own && user === getMe().user) { mine = { user: user!, letters: own.letters, told: Math.max(read ?? 0, mine.user === user ? mine.told : 0) }; keep(MINE, mine); } show();
}
function begin() {
  if (begun) return; begun = true; news = kept(KEY, Array.isArray); mine = kept<Mine>(MINE, (x) => typeof x?.user === "string" && Array.isArray(x.letters)) ?? mine; shut = Number(kept(SHUT, Number.isFinite)) || 0; asking = getMe().user ?? "";
  show(); setTimeout(look, 1_200); setInterval(look, OFTEN); document.addEventListener("visibilitychange", () => void look()); addEventListener("online", () => void look());
}
export function usePosts(): Posts {
  const { user } = useMe(); useEffect(() => { if (begun && asking !== (user ?? "")) { show(); void look(0); } }, [user]); // signed in or out: other messages
  return useSyncExternalStore((tell) => { tells.add(tell); begin(); return () => { tells.delete(tell); }; }, () => now, () => NONE);
}
const upTo = (at: number) => { if (at <= shut) return; shut = at; keep(SHUT, at); show(); };
/** Put away on the front page. */
export const close = (n: Post) => upTo(n.at);
/** The page with all of them is open: everything is read, and the owner sees that a message has arrived. */
export function opened() { if (!Array.isArray(now.all) || !now.all.length) return; upTo(now.all[0].at); const last = mine.user === getMe().user ? Math.max(0, ...mine.letters.map((l) => l.at)) : 0; if (last > mine.told && last !== tried) { tried = last; void look(0); } }
export const isMine = (n: Post): n is Letter => "mine" in n;
export const newsPhoto = (n: News) => (n.photo ? `/api/news/photo?id=${n.id}` : null);
