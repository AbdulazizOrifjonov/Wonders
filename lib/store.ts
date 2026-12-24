import { getCache } from "@vercel/functions";

/** What the players share: usernames, calls and battles. Three places, the best one that is there:
    1. a Redis database, if the owner has connected one in Vercel (Storage): everything stays;
    2. Vercel's Runtime Cache, which every site there has: enough for playing, but it may forget a name that nobody has used for long. The phone of its owner then takes it again by itself (lib/useMe.ts);
    3. the memory of this computer, when the site runs at home. */
export type Store = { get<T>(key: string): Promise<T | null>; set(key: string, value: unknown, seconds: number): Promise<void>; drop(key: string): Promise<void> };

export function redis(url: string, token: string): Store {
  const ask = async (...command: (string | number)[]) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(command), cache: "no-store" });
    if (!r.ok) throw new Error(`redis ${r.status}`);
    return (await r.json()).result as string | null;
  };
  return { get: async (key) => { const v = await ask("GET", key); return v === null ? null : JSON.parse(v); }, set: async (key, value, seconds) => void (await ask("SET", key, JSON.stringify(value), "EX", seconds)), drop: async (key) => void (await ask("DEL", key)) };
}
function vercel(): Store {
  const box = () => getCache({ namespace: "wonders" });
  return { get: async <T>(key: string) => ((await box().get(key)) as T | undefined) ?? null, set: async (key, value, seconds) => box().set(key, value, { ttl: seconds }), drop: async (key) => box().delete(key) };
}
export function memory(now: () => number = Date.now): Store {
  const all = new Map<string, { text: string; until: number }>();
  return {
    get: async (key) => { const v = all.get(key); if (!v) return null; if (v.until < now()) { all.delete(key); return null; } return JSON.parse(v.text); },
    set: async (key, value, seconds) => { if (all.size > 20_000) for (const [k, v] of all) if (v.until < now()) all.delete(k); all.set(key, { text: JSON.stringify(value), until: now() + seconds * 1000 }); },
    drop: async (key) => void all.delete(key),
  };
}

/** Every route is a program of its own, so at home they meet in the one place that they share. */
const shared = globalThis as { wondersStore?: Store };
export function store(): Store {
  const e = process.env, url = e.KV_REST_API_URL || e.UPSTASH_REDIS_REST_URL, token = e.KV_REST_API_TOKEN || e.UPSTASH_REDIS_REST_TOKEN;
  return (shared.wondersStore ??= url && token ? redis(url, token) : e.VERCEL ? vercel() : memory());
}
