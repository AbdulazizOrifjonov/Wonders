// News that the owner writes in the admin panel; everybody sees them on the front page and on /news.
import { PICTURE, TEXT, TITLE } from "./owner.ts";
import { store, type Store } from "./store.ts";

export type News = { id: string; at: number; title: string; text: string; /** where a button leads: a page of this site or another address */ link: string; /** has a picture */ photo: boolean };
export const MOST = 40; const LONG = 400 * 86_400, KEY = "news";
const clean = (x: unknown, most: number) => String(x ?? "").replace(/[^\P{C}\n]/gu, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, most);
export function cleanLink(x: unknown): string { const s = String(x ?? "").trim(); if (!s || s.length > 400) return ""; if (/^\/(?![\/\\])\S*$/.test(s)) return s; try { const u = new URL(/^https?:/i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch { return ""; } }
export const picture = (id: string) => `news-photo:${id}`;
export type Wrong = "title" | "link" | "photo";
/** What was written, made clean, or what is wrong with it. */
export function written(ask: { title?: unknown; text?: unknown; link?: unknown; photo?: unknown }): { title: string; text: string; link: string; photo?: string } | Wrong {
  const title = clean(ask.title, TITLE).replace(/\n/g, " "), text = clean(ask.text, TEXT), link = cleanLink(ask.link); if (!title) return "title"; if (ask.link && !link) return "link";
  const p = ask.photo, photo = typeof p === "string" && p.length <= PICTURE ? /^data:image\/jpeg;base64,(\/9j\/[A-Za-z0-9+/]+=*)$/.exec(p)?.[1] : undefined; return p && !photo ? "photo" : { title, text, link, photo };
}
export function news(box: Store = store(), clock: () => number = Date.now) {
  const all = async () => (await box.get<News[]>(KEY)) ?? [];
  return {
    all,
    async add(ask: { title?: unknown; text?: unknown; link?: unknown; photo?: unknown }): Promise<News | Wrong> {
      const w = written(ask); if (typeof w === "string") return w; const { title, text, link, photo: good } = w;
      const at = clock(), one: News = { id: at.toString(36), at, title, text, link, photo: !!good }, old = await all(); if (good) await box.set(picture(one.id), good, LONG);
      await box.set(KEY, [one, ...old].slice(0, MOST), LONG); for (const x of old.slice(MOST - 1)) if (x.photo) await box.drop(picture(x.id)); return one;
    },
    async drop(id: unknown) { const old = await all(), one = old.find((x) => x.id === id); if (!one) return false; await box.set(KEY, old.filter((x) => x !== one), LONG); if (one.photo) await box.drop(picture(one.id)); return true; },
    photo: async (id: unknown): Promise<Buffer | null> => { if (typeof id !== "string" || !/^[0-9a-z]{6,12}$/.test(id)) return null; const p = await box.get<string>(picture(id)); return p ? Buffer.from(p, "base64") : null; },
  };
}
