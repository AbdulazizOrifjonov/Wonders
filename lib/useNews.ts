"use client";
import { useEffect, useState } from "react";
import type { News } from "./news";

/** What was seen last time is there at once, without the internet too; the newest comes after it. Null: not asked yet; "net": nothing here and no connection. */
const KEY = "wonders.news", SHUT = "wonders.news.shut";
export function useNews(): News[] | null | "net" {
  const [all, setAll] = useState<News[] | null | "net">(null);
  useEffect(() => {
    let gone = false; try { const old = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (Array.isArray(old)) setAll(old); } catch { /* none yet */ }
    fetch("/api/news", { signal: AbortSignal.timeout(12_000) }).then((r) => (r.ok ? r.json() : Promise.reject())).then(({ news }: { news: News[] }) => { if (gone) return; setAll(news); try { localStorage.setItem(KEY, JSON.stringify(news)); } catch { /* private mode */ } }).catch(() => { if (!gone) setAll((was) => was ?? "net"); });
    return () => { gone = true; };
  }, []);
  return all;
}
/** The newest one that the visitor has not put away; after two weeks it is no news any more. */
export const fresh = (all: News[]): News | undefined => { let shut = 0; try { shut = Number(localStorage.getItem(SHUT)); } catch { /* none */ } return all.find((n) => n.at > shut && Date.now() - n.at < 14 * 86_400_000); };
export const shut = (n: News) => { try { localStorage.setItem(SHUT, String(n.at)); } catch { /* private mode: it comes again */ } };
export const newsPhoto = (n: News) => (n.photo ? `/api/news/photo?id=${n.id}` : null);
