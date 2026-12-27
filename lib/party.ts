// The rooms of the group game: somebody opens one, the others come in with its six digits or its QR code. The rules are in lib/crowd.ts.
// Each thing that is kept has one writer (the room and its rounds: the host; answers: whoever gave them), so nobody's answer can be lost under another one.
// Only the list of who is there is written by all; what gets lost there comes back with the next question of a server that still knows it, or of the phone itself.
import { createHash, randomInt } from "node:crypto";
import { cleanCode, cleanRule, closer, LEAST, LIMITS, SEATS, SHOWN, sides, START, table, TEAMS, walk, type Line, type Mate, type Meaning, type Press, type Quiz, type Rule } from "./crowd.ts";
import { drawCrowd, type Word } from "./draw.ts";
import { brief, type Store } from "./store.ts";

type Room = { code: string; host: string; rule: Rule; /** the number of the round, 0 before the first one */ n: number; /** whom the host has sent away */ outs: string[]; t: number };
/** `gone`: when this one left for the first time in a round. Then nobody waits for them till its end, even when they come back: what has passed must not change. */
type Kept = Mate & { t: number; gone?: [n: number, at: number] };
type Crew = Record<string, Kept>;
type Round = { n: number; at: number; rule: Rule; quiz: Quiz[]; right: number[]; real: Meaning[]; ids: string[]; team: Record<string, number>; /** the host who only shows the questions */ shows?: string };
export type View = {
  now: number; code: string; me: string; /** in the room, and not sent away */ here: boolean; host: string; rule: Rule; n: number; /** changes with the people */ stamp: string; crew?: Mate[];
  round: null | { n: number; at: number; rule: Rule; closes: number[]; quiz?: Quiz[]; /** of the finished questions */ right: number[]; real: Meaning[]; mine: [i: number, option: number, took: number][]; /** how many have answered this question, and how many are waited for */ said: number; of: number; table?: Line[]; /** who plays in which team, those who came later too */ team?: Record<string, number>; shows?: string };
};
/** What a phone already has, so that it is not sent again. */
export type Known = { full?: unknown; /** the round whose questions it has */ round?: unknown; stamp?: unknown; seen?: unknown };

const KEEP = 3 * 3_600, YOUNG = 900, OLD = 60_000;
/** Who sits there: made of a secret number of the phone, so nobody can answer for another. */
export const seatOf = (key: unknown): string | null => (typeof key === "string" && /^[0-9a-f]{32}$/.test(key) ? createHash("sha256").update(key).digest("hex").slice(0, 10) : null);

/** Everybody in a room asks once a second or two. So each server keeps what it has read for a moment, and it never gives up what it knows for something older. */
type Slot = { value: unknown; at: number; job?: Promise<unknown>; line?: Promise<unknown> };
const held = new WeakMap<Store, Map<string, Slot>>();

export function party(words: (level: string) => Word[], own?: Store, clock: () => number = Date.now, /** a round begins: the owner sees how many games there are */ begun: () => Promise<void> = async () => {}) {
  const box = own ?? brief(), all = held.get(box) ?? held.set(box, new Map()).get(box)!;
  const slot = (key: string) => { if (all.size > 4_000) for (const [k, s] of all) if (clock() - s.at > 600_000) all.delete(k); return all.get(key) ?? all.set(key, { value: null, at: -Infinity }).get(key)!; };
  async function load<T>(key: string, blend: (stored: T | null, mine: T | null) => T | null, age = YOUNG): Promise<T | null> {
    const s = slot(key); if (clock() - s.at < age) return s.value as T | null;
    s.job ??= box.get<T>(key).then((x) => { s.value = blend(x, s.value as T | null); s.at = clock(); }).finally(() => { s.job = undefined; }); await s.job; return s.value as T | null;
  }
  const save = async (key: string, value: unknown) => { const s = slot(key); s.value = value; s.at = clock(); await box.set(key, value, KEEP); };
  /** One after another within this server. */
  const alone = <T>(key: string, job: () => Promise<T>): Promise<T> => { const s = slot(key), next = (s.line ?? Promise.resolve()).then(job, job); s.line = next.catch(() => {}); return next; };

  const newest = <T extends { t: number }>(a: T | null, b: T | null) => (!a || !b ? a ?? b : a.t >= b.t ? a : b);
  const people = (a: Crew | null, b: Crew | null): Crew | null => { if (!a || !b) return a ?? b; const out = { ...a }; for (const id in b) out[id] = newest(a[id] ?? null, b[id])!; return out; };
  const answers = (a: Press[] | null, b: Press[] | null): Press[] | null => (!a || !b ? a ?? b : [...new Map([...b, ...a].map((p) => [p[0], p])).values()].sort((x, y) => x[0] - y[0]));
  const room = (code: string, age?: number) => load<Room>(`room:${code}`, newest, age), crewAt = (code: string) => `crew:${code}`;
  /** Everybody who has come in, also those who left. When this server knows more than what is kept, it is written down again. */
  const crew = async (code: string, age?: number): Promise<Crew> => {
    let behind = false; const c = await load<Crew>(crewAt(code), (a, b) => { behind = !!b && Object.keys(b).some((id) => (a?.[id]?.t ?? 0) < b[id].t && clock() - b[id].t > 2_500); return people(a, b); }, age) ?? {};
    if (behind) await alone(crewAt(code), () => save(crewAt(code), slot(crewAt(code)).value)); return c;
  };
  const change = (code: string, id: string, how: (was: Kept | undefined, all: Crew) => Kept | null) => alone(crewAt(code), async () => { const c = await load<Crew>(crewAt(code), people, 0) ?? {}, next = how(c[id], c); if (next) await save(crewAt(code), { ...c, [id]: next }); return !!next; });
  const roundOf = async (r: Room) => (r.n ? load<Round>(`round:${r.code}:${r.n}`, (a, b) => a ?? b, slot(`round:${r.code}:${r.n}`).value ? OLD * 60 : 250) : null);
  const seat = (code: string, n: number, id: string) => `seat:${code}:${n}:${id}`;

  const present = (r: Room, c: Crew) => Object.values(c).filter((m) => !m.left && !r.outs.includes(m.id)).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1));
  /** Whoever opened the room; while they are away, the one who has been there longest. */
  const hostOf = (r: Room, c: Crew) => { const p = present(r, c); return p.some((m) => m.id === r.host) ? r.host : p[0]?.id ?? r.host; };
  /** A round as it stands now. */
  async function stand(r: Room, d: Round, c: Crew) {
    const now = clock(), end = d.at + d.quiz.reduce((n, q) => n + LIMITS[q.sort] + 1_000 + SHOWN, 0), sorts = d.quiz.map((q) => q.sort), came = Object.values(c).filter((m) => m.id !== d.shows && !d.ids.includes(m.id)).map((m) => m.id), ids = [...d.ids, ...came].filter((id) => !r.outs.includes(id));
    const picks = new Map(await Promise.all(ids.map(async (id) => [id, (await load<Press[]>(seat(r.code, d.n, id), answers, now > end + OLD ? OLD : YOUNG)) ?? []] as const)));
    const gone = new Map(d.ids.flatMap((id) => (c[id]?.gone?.[0] === d.n ? [[id, c[id].gone![1]] as const] : []))), by = closer(d.ids.filter((id) => !r.outs.includes(id)), picks, gone);
    return { ids, picks, sorts, w: walk(d.at, sorts, by.closeOf, now), by };
  }
  /** Is a round going on? One that was begun a moment ago may not be seen here yet. */
  const running = async (r: Room, c: Crew) => { const d = await roundOf(r); return d ? (await stand(r, d, c)).w.phase !== "over" : r.n > 0 && clock() - r.t < 10_000; };

  async function view(code: string, id: string, k: Known = {}): Promise<View | null> {
    const r = await room(code); if (!r) return null; const c = await crew(code), d = await roundOf(r), now = clock(), inside = present(r, c), host = hostOf(r, c);
    const stamp = `${r.n}.${r.rule.teams}.${Number(r.rule.plays)}.${r.outs.length}.${Object.keys(c).length}.${Math.max(0, ...Object.values(c).map((m) => m.t))}`, team = sides(inside.filter((m) => r.rule.plays || m.id !== host), r.rule.teams);
    const v: View = { now, code, me: id, here: inside.some((m) => m.id === id), host, rule: r.rule, n: r.n, stamp, ...((k.full || k.stamp !== stamp) && { crew: Object.values(c).filter((m) => !r.outs.includes(m.id)).map(({ t: _, gone: __, ...m }) => ({ ...m, team: team[m.id] })) }), round: null };
    if (!d) return v; const { ids, picks, sorts, w, by } = await stand(r, d, c), done = w.closes.length, waited = w.phase === "ask" ? by.waited(w.i, w.opens) : [];
    const lines = table(sorts, ids, picks, done).filter((l) => d.ids.includes(l.id) || picks.get(l.id)!.length || !c[l.id]?.left);
    v.round = { n: d.n, at: d.at, rule: d.rule, closes: w.closes, ...((k.full || k.round !== d.n) && { quiz: d.quiz }), right: d.right.slice(0, done), real: d.real.slice(0, done), mine: (picks.get(id) ?? []).map((p) => [p[0], p[1], p[3]]), said: w.phase === "ask" ? waited.filter((x) => x.at.has(w.i)).length : 0, of: waited.length, ...((k.full || done !== k.seen || w.phase === "over" || w.phase === "shown") && { table: lines, team: sides(lines.map((l) => ({ id: l.id, joined: c[l.id]?.joined ?? 0, team: d.team[l.id] ?? c[l.id]?.team })), d.rule.teams) }), ...(d.shows && { shows: d.shows }) };
    return v;
  }
  const code = (x: unknown) => cleanCode(x) ?? "";

  return {
    /** Opens a room and sits down in it. */
    async open(me: Omit<Mate, "joined">, rule: unknown): Promise<View | null> {
      let c = ""; for (let i = 0; i < 8; i++) { c = String(randomInt(100_000, 1_000_000)); if (!(await box.get(`room:${c}`))) break; }
      const t = clock(); await Promise.all([save(`room:${c}`, { code: c, host: me.id, rule: cleanRule(rule), n: 0, outs: [], t } satisfies Room), save(crewAt(c), { [me.id]: { ...me, joined: t, t } } satisfies Crew)]); return view(c, me.id, { full: true });
    },
    async join(x: unknown, me: Omit<Mate, "joined">): Promise<View | null | "full" | "out"> {
      const r = await room(code(x)); if (!r) return null; if (r.outs.includes(me.id)) return "out"; const t = clock();
      const ok = await change(r.code, me.id, (was, c) => (present(r, c).filter((m) => m.id !== me.id).length >= SEATS ? null : { ...was, ...me, left: undefined, joined: was?.joined ?? t, t })); return ok ? view(r.code, me.id, { full: true }) : "full";
    },
    look: (x: unknown, id: string, k?: Known) => view(code(x), id, k),
    /** Out of the room; whoever answers no more is not waited for. */
    async leave(x: unknown, id: string): Promise<boolean> {
      const r = await room(code(x)); if (!r) return false; const t = clock();
      return change(r.code, id, (was) => (!was || was.left ? null : { ...was, left: t, t, gone: r.n && was.gone?.[0] !== r.n ? [r.n, t] : was.gone }));
    },
    /** Goes over to another team, before a round. */
    async side(x: unknown, id: string, team: unknown): Promise<View | null> { const r = await room(code(x)), k = Math.floor(Number(team)); if (!r || !(k >= 0 && k < Math.max(...TEAMS))) return null; await change(r.code, id, (was) => (was ? { ...was, team: k, t: clock() } : null)); return view(r.code, id); },
    /** The host changes what will be played, or sends somebody away. */
    async rule(x: unknown, id: string, rule: unknown, out?: unknown): Promise<View | null | "host"> {
      const c0 = code(x), ok = await alone(`room:${c0}`, async () => { const r = await room(c0, 0); if (!r) return null; if (hostOf(r, await crew(c0)) !== id) return "host" as const; await save(`room:${c0}`, { ...r, rule: cleanRule(rule, r.rule), outs: typeof out === "string" && /^[0-9a-f]{10}$/.test(out) && out !== id ? [...new Set([...r.outs, out])].slice(-200) : r.outs, t: clock() }); return true; });
      return ok === true ? view(c0, id) : ok;
    },
    /** The host begins a round. Two presses are one. */
    async begin(x: unknown, id: string, rule?: unknown): Promise<View | null | "host" | "few" | "words"> {
      const c0 = code(x), ok = await alone(`room:${c0}`, async () => {
        const r = await room(c0, 0); if (!r) return null; const c = await crew(c0, 0); if (hostOf(r, c) !== id) return "host" as const; if (await running(r, c)) return true;
        const next = cleanRule(rule, r.rule), in0 = present(r, c), play = in0.filter((m) => next.plays || m.id !== id); if (in0.length < LEAST || !play.length) return "few" as const;
        const last = new Set((await roundOf(r))?.quiz.map((q) => q.word)), d = drawCrowd((l) => words(l).filter((w) => !last.has(w.word)), next.kind, next.level, next.count); if (!d.quiz.length) return "words" as const;
        const n = r.n + 1, t = clock(); await save(`round:${c0}:${n}`, { n, at: t + START, rule: next, ...d, ids: play.map((m) => m.id), team: sides(play, next.teams), ...(!next.plays && { shows: id }) } satisfies Round); await save(`room:${c0}`, { ...r, rule: next, n, t } satisfies Room); await begun(); return true;
      });
      return ok === true ? view(c0, id, { full: true }) : ok;
    },
    /** An answer. Which one was right is told when the question is over. The phone says how long it took since the word stood on its own screen; that is believed only as far as the way there and back can explain. */
    async pick(x: unknown, id: string, n: unknown, i: unknown, option: unknown, took: unknown): Promise<View | null> {
      const r = await room(code(x)); if (!r) return null; const d = await roundOf(r), c = await crew(r.code); if (!d || d.n !== n || !c[id] || r.outs.includes(id) || d.shows === id) return view(r.code, id);
      const { w } = await stand(r, d, c), q = d.quiz[w.i], key = seat(r.code, d.n, id);
      if (w.phase === "ask" && w.i === i && Number.isInteger(option) && Number(option) >= 0 && Number(option) < (q.sort === "truth" ? 2 : 4)) await alone(key, async () => {
        const mine = (await load<Press[]>(key, answers)) ?? []; if (mine.some((p) => p[0] === i)) return; const now = clock(), since = now - w.opens;
        await save(key, [...mine, [w.i, Number(option), Number(d.right[w.i] === option) as 0 | 1, Math.round(Math.min(since, LIMITS[q.sort], Math.max(since - 1_500, 150, Number(took) || since))), now] satisfies Press]);
      });
      return view(r.code, id);
    },
  };
}
