import { getCache } from "@vercel/functions";

/** What the players share: usernames, calls and battles. Three places, the best one that is there:
    1. a Redis database, if the owner has connected one in Vercel (Storage): everything stays;
    2. Vercel's Runtime Cache, which every site there has: enough for playing, but it may forget a name that nobody has used for long. The phone of its owner then takes it again by itself (lib/useMe.ts);
    3. the memory of this computer, when the site runs at home. */
export type Store = {
  get<T>(key: string): Promise<T | null>; set(key: string, value: unknown, seconds: number): Promise<void>; drop(key: string): Promise<void>;
  /** A list with names: one line of it is written without reading the others. `all` gives it whole. A line may wait a little for others, unless it is to be written `soon`. */
  put(list: string, name: string, value: unknown, soon?: boolean): Promise<void>; all<T>(list: string): Promise<Record<string, T>>;
  /** Several at once: one command for a database, whose free share is counted in commands. */
  many<T>(keys: string[]): Promise<(T | null)[]>;
  /** Counts in one step, so that nobody slips through while two ask at once. */
  bump(key: string, by: number, seconds: number): Promise<number>;
  /** When each of many was here last, and how many since a moment. A stamp may wait a little for others, unless it is to be written `soon`. */
  stamp(list: string, who: string, at: number, soon?: boolean): Promise<void>; since(list: string, at: number): Promise<number>;
  /** Those who were here last, the newest first: so many of them, after the first `from`. */
  last(list: string, from: number, most: number): Promise<[string, number][]>;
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
  const add = (list: string, name: string, value: unknown, soon = false) => one(async () => {
    const h = held.get(list) ?? held.set(list, { rows: {}, wrote: -Infinity }).get(list)!; h.rows[name] = value; if (!soon && Date.now() - h.wrote < GATHER) return;
    const x = await stored<unknown>(list), rows = h.rows; for (const k in rows) delete x[k]; await box.set(list, Object.fromEntries(Object.entries({ ...x, ...rows }).slice(-MANY)), LONG); h.rows = {}; h.wrote = Date.now();
  });
  return {
    all, put: add, stamp: add, many: <T>(keys: string[]) => Promise.all(keys.map((k) => box.get<T>(k))),
    bump: (key, by, seconds) => one(async () => { const n = ((await box.get<number>(key)) ?? 0) + by; await box.set(key, n, seconds); return n; }),
    since: async (list, at) => Object.values(await all<number>(list)).filter((x) => x >= at).length, last: async (list, from, most) => Object.entries(await all<number>(list)).sort((x, y) => y[1] - x[1]).slice(from, from + most),
  };
};

const TOGETHER = 20_000;
export function redis(url: string, token: string): Store {
  const ask = async (...command: (string | number)[]) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(command), cache: "no-store" });
    if (!r.ok) throw new Error(`redis ${r.status}`);
    return (await r.json()).result;
  };
  const held = new Map<string, { rows: Map<string, number>; wrote: number }>(); // every open page gives a sign once a minute; those that come close together go out in one command
  const out = async (list: string) => { const h = held.get(list); if (!h?.rows.size) return; const rows = [...h.rows]; h.rows.clear(); h.wrote = Date.now(); await ask("ZADD", list, "GT", ...rows.flatMap(([who, at]) => [at, who])); };
  return {
    lasting: true, put: async (list, name, value) => void (await ask("HSET", list, name, JSON.stringify(value))), since: async (list, at) => { await out(list); return Number(await ask("ZCOUNT", list, at, "+inf")); },
    last: async (list, from, most) => { await out(list); const r = ((await ask("ZRANGE", list, from, from + most - 1, "REV", "WITHSCORES")) ?? []) as (string | number)[]; return Array.from({ length: r.length / 2 }, (_, i): [string, number] => [String(r[2 * i]), Number(r[2 * i + 1])]); },
    stamp: async (list, who, at, soon) => { const h = held.get(list) ?? held.set(list, { rows: new Map(), wrote: 0 }).get(list)!; h.rows.set(who, Math.max(at, h.rows.get(who) ?? 0)); if (soon || Date.now() - h.wrote > TOGETHER) await out(list); },
    many: async <T>(keys: string[]) => (keys.length ? ((await ask("MGET", ...keys)) as (string | null)[]).map((v) => (v === null ? null : (JSON.parse(v) as T))) : []),
    bump: async (key, by, seconds) => { const n = Number(await ask("INCRBY", key, by)); if (n === by) await ask("EXPIRE", key, seconds); return n; },
    all: async <T>(list: string) => { const out: Record<string, T> = {}; let at = "0"; do { const [next, rows] = (await ask("HSCAN", list, at, "COUNT", 1_000)) as [string, string[]]; at = String(next); for (let i = 0; i < rows.length; i += 2) out[rows[i]] = JSON.parse(rows[i + 1]); } while (at !== "0"); return out; },
    get: async (key) => { const v = await ask("GET", key); return v === null ? null : JSON.parse(v); }, set: async (key, value, seconds) => void (await ask("SET", key, JSON.stringify(value), "EX", seconds)), drop: async (key) => void (await ask("DEL", key)),
  };
}
/** On the day a database is connected it is empty, while the names, the pictures and the progress of everybody, and all that was counted, still lie in the cache. What the database does not know is taken over from there when it is
    asked for, so nobody loses a name, and the owner of the site stays its owner. Only what has to last; the rest begins anew. */
const LASTS = /^(person|copy|photo|board|users|gone|news|letters|days|fresh|games|how)/;
export const moved = (to: Store, from: Store): Store => { const before = async <T>(key: string): Promise<T | null> => { const old = LASTS.test(key) ? await from.get<T>(key).catch(() => null) : null; if (old === null) return null; await to.set(key, old, LONG); if (key.startsWith("person")) for (const part of ["copy", "photo"]) { const k = key.replace("person", part); if ((await to.get(k)) === null) await before(k); } return old; } /* an account brings its words and its picture along: whoever does not come for weeks loses nothing either */, taken = new Map<string, Promise<void>>(), here = (list: string): Promise<void> => { const take = async () => { if ((await to.bump(`moved:${list}`, 1, LONG)) === 1) for (const [who, last] of Object.entries(await from.all<number>(list).catch(() => ({})))) await to.stamp(list, who, last); }; return taken.get(list) ?? taken.set(list, take().catch((e) => { taken.delete(list); throw e; })).get(list)!; }; /* several counts are asked for at once, and all wait until the old stamps are here */ return ({
  ...to,
  get: async <T>(key: string) => (await to.get<T>(key)) ?? before<T>(key), many: async <T>(keys: string[]) => Promise.all((await to.many<T>(keys)).map((v, i) => v ?? before<T>(keys[i]))),
  bump: async (key, by, seconds) => { const n = await to.bump(key, by, seconds), old = n === by && LASTS.test(key) ? await from.get<number>(key).catch(() => null) : null; return old ? to.bump(key, old, seconds) : n; }, // the first one here goes on from the number there
  since: async (list, at) => { await here(list); return to.since(list, at); }, last: async (list, first, most) => { await here(list); return to.last(list, first, most); },
  drop: async (key) => { await to.drop(key); if (LASTS.test(key)) await from.drop(key).catch(() => {}); },
  all: async <T>(list: string) => { const old: Record<string, T> = LASTS.test(list) ? await from.all<T>(list).catch(() => ({})) : {}, now = await to.all<T>(list); for (const name in old) if (!(name in now) && old[name] !== null) await to.put(list, name, old[name]); return { ...old, ...now }; }, // a name that was given up stands in the new list as null, and covers the old line
}); };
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
