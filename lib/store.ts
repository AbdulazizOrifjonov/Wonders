import { getCache } from "@vercel/functions";

/** What the players share: usernames, calls and battles. Three places, the best one that is there:
    1. a Redis database, if the owner has connected one in Vercel (Storage): everything stays;
    2. Vercel's Runtime Cache, which every site there has: enough for playing, but it may forget a name that nobody has used for long. The phone of its owner then takes it again by itself (lib/useMe.ts);
    3. the memory of this computer, when the site runs at home. */
export type Store = {
  get<T>(key: string): Promise<T | null>; set(key: string, value: unknown, seconds: number): Promise<void>; drop(key: string): Promise<void>;
  /** A list with names: one line of it is written without reading the others. `all` gives it whole. */
  put(list: string, name: string, value: unknown): Promise<void>; all<T>(list: string): Promise<Record<string, T>>;
  /** Counts in one step, so that nobody slips through while two ask at once. */
  bump(key: string, by: number, seconds: number): Promise<number>;
  /** When each of many was here last, and how many since a moment. */
  stamp(list: string, who: string, at: number): Promise<void>; since(list: string, at: number): Promise<number>;
  /** False where things may be forgotten. */
  lasting: boolean;
};
type Plain = Pick<Store, "get" | "set" | "drop">;
const LONG = 400 * 86_400, MANY = 5_000;
/** The lists for the places that only know single things: read whole and written whole, so lines are gathered and written at most twice a minute (Vercel counts every 8 KB). A line that gets lost comes back with the next sign of life. */
const lists = (box: Plain): Omit<Store, keyof Plain | "lasting"> => {
  const stored = async <T>(list: string) => (await box.get<Record<string, T>>(list)) ?? {}, all = async <T>(list: string) => ({ ...(await stored<T>(list)), ...(held.get(list)?.rows as Record<string, T>) }); let line: Promise<unknown> = Promise.resolve(); // one after another within this program
  const one = <T>(job: () => Promise<T>): Promise<T> => { const next = line.then(job, job); line = next.catch(() => {}); return next; };
  const held = new Map<string, { rows: Record<string, unknown>; wrote: number }>(), GATHER = 30_000;
  const add = (list: string, name: string, value: unknown) => one(async () => {
    const h = held.get(list) ?? held.set(list, { rows: {}, wrote: -Infinity }).get(list)!; h.rows[name] = value; if (Date.now() - h.wrote < GATHER) return;
    const x = await stored<unknown>(list), rows = h.rows; for (const k in rows) delete x[k]; await box.set(list, Object.fromEntries(Object.entries({ ...x, ...rows }).slice(-MANY)), LONG); h.rows = {}; h.wrote = Date.now();
  });
  return {
    all, put: add, stamp: add,
    bump: (key, by, seconds) => one(async () => { const n = ((await box.get<number>(key)) ?? 0) + by; await box.set(key, n, seconds); return n; }),
    since: async (list, at) => Object.values(await all<number>(list)).filter((x) => x >= at).length,
  };
};

export function redis(url: string, token: string): Store {
  const ask = async (...command: (string | number)[]) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(command), cache: "no-store" });
    if (!r.ok) throw new Error(`redis ${r.status}`);
    return (await r.json()).result;
  };
  return {
    lasting: true, put: async (list, name, value) => void (await ask("HSET", list, name, JSON.stringify(value))), stamp: async (list, who, at) => void (await ask("ZADD", list, at, who)), since: async (list, at) => Number(await ask("ZCOUNT", list, at, "+inf")),
    bump: async (key, by, seconds) => { const n = Number(await ask("INCRBY", key, by)); if (n === by) await ask("EXPIRE", key, seconds); return n; },
    all: async <T>(list: string) => { const out: Record<string, T> = {}; let at = "0"; do { const [next, rows] = (await ask("HSCAN", list, at, "COUNT", 1_000)) as [string, string[]]; at = String(next); for (let i = 0; i < rows.length; i += 2) out[rows[i]] = JSON.parse(rows[i + 1]); } while (at !== "0"); return out; },
    get: async (key) => { const v = await ask("GET", key); return v === null ? null : JSON.parse(v); }, set: async (key, value, seconds) => void (await ask("SET", key, JSON.stringify(value), "EX", seconds)), drop: async (key) => void (await ask("DEL", key)),
  };
}
/** On the day a database is connected it is empty, while the names, the pictures and the progress of everybody still lie in the cache. What the database does not know is taken over from there when it is
    asked for, so nobody loses a name, and the owner of the site stays its owner. Only what has to last; the rest begins anew. */
const LASTS = /^(person|copy|photo|board|users|news)/;
export const moved = (to: Store, from: Store): Store => ({
  ...to,
  get: async <T>(key: string) => { const v = await to.get<T>(key); if (v !== null || !LASTS.test(key)) return v; const old = await from.get<T>(key).catch(() => null); if (old !== null) await to.set(key, old, LONG); return old; },
  drop: async (key) => { await to.drop(key); if (LASTS.test(key)) await from.drop(key).catch(() => {}); },
  all: async <T>(list: string) => ({ ...(LASTS.test(list) ? await from.all<T>(list).catch(() => ({})) : {}), ...(await to.all<T>(list)) }), // a name that was given up stands in the new list as null, and covers the old line
});
function vercel(): Store {
  const box = () => getCache({ namespace: "wonders" });
  const plain: Plain = { get: async <T>(key: string) => ((await box().get(key)) as T | undefined) ?? null, set: async (key, value, seconds) => box().set(key, value, { ttl: Math.min(seconds, LONG) }), drop: async (key) => box().delete(key) };
  return { ...plain, ...lists(plain), lasting: false };
}
export function memory(now: () => number = Date.now): Store {
  const all = new Map<string, { text: string; until: number }>();
  const plain: Plain = {
    get: async (key) => { const v = all.get(key); if (!v) return null; if (v.until < now()) { all.delete(key); return null; } return JSON.parse(v.text); },
    set: async (key, value, seconds) => { if (all.size > 20_000) for (const [k, v] of all) if (v.until < now()) all.delete(k); all.set(key, { text: JSON.stringify(value), until: now() + seconds * 1000 }); },
    drop: async (key) => void all.delete(key),
  };
  return { ...plain, ...lists(plain), lasting: false };
}

/** Every route is a program of its own, so at home they meet in the one place that they share. */
const shared = globalThis as { wondersStore?: Store; wondersBrief?: Store };
export function store(): Store {
  const e = process.env, url = e.KV_REST_API_URL || e.UPSTASH_REDIS_REST_URL, token = e.KV_REST_API_TOKEN || e.UPSTASH_REDIS_REST_TOKEN;
  return (shared.wondersStore ??= url && token ? (e.VERCEL ? moved(redis(url, token), vercel()) : redis(url, token)) : e.VERCEL ? vercel() : memory());
}
/** For what lives a few minutes and is asked about every second, calls and battles: Vercel's cache even when there is a database, whose free share would be gone after two thousand battles. */
export const brief = (): Store => (process.env.VERCEL ? (shared.wondersBrief ??= vercel()) : store());
