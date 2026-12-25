import { createCipheriv, createDecipheriv, randomBytes, randomInt } from "node:crypto";
import { both, cleanCount, cleanLevel, LEVELS, press, SAYS, state, WAIT, type Ask, type Side, type State, type Who } from "./arena.ts";
import { players, type Person } from "./players.ts";
import { shuffle } from "./practice.ts";
import { store, type Store } from "./store.ts";
import { norm } from "./text.ts";

type Word = { word: string; uz: string[]; ru: string[] };
/** What never changes once a battle is made. */
type Match = { /** the two do not know each other: they were brought together */ random?: true; id: string; host: Person; /** nobody yet: whoever opens the link */ guest: Person | null; count: number; level: string; asks: Ask[]; right: number[]; made: number; /** locks the notes that the phones carry */ lock: string };
type Seat = Side & { person?: Person };
export type View = { id: string; now: number; me: Who | null; count: number; level: string; people: [Person, Person | null]; sides: [Side, Side | null]; /** the right answer of every word that is over, -1 for the others */ right: number[]; asks?: Ask[]; /** a locked note about the last moments: the phone sends it back with its next question */ memo: string; /** while a friend is waited for: when they were last in the app, and whether the call shows on their screen */ friend?: { seen: number; rang: boolean }; random?: true; /** the last picture that the other one has sent, and when */ said?: Said };
/** Which of the little pictures (lib/arena.ts, SAYS), and when. */
export type Said = [n: number, at: number];
/** Somebody who waits for anybody. */
type Ticket = { id: string; user: string; /** since when, and the last sign */ at: number; last: number };

const HOUR = 3600, KEEP = 2 * HOUR, AGAIN = 60_000, QUEUE = "queue";
/** Whoever waits for anybody asks every second and a half; without a sign for so long the place is given up. FOUND: how long the two look at each other before 3, 2, 1. */
export const WAITS = 7_000, FOUND = 2_500;
const kind = (w: Word) => (/moq$/.test(w.uz[0]) ? "verb" : /(ый|ий|ой)$/.test(w.ru[0]) ? "adjective" : "noun");
/** A fair word: its answer does not give itself away, and fits on a button. */
const fair = (w: Word) => w.uz[0] && w.ru[0] && [w.uz[0], w.ru[0]].every((x) => x.length <= 28 && !/^[-.]|[()]/.test(x) && norm(x) !== norm(w.word)) && !/[A-Z]{2}/.test(w.word);

/** Words of a level (or of all of them) with three wrong answers each: of the same kind, and never another translation of the word. */
export function draw(of: (level: string) => Word[], level: string, count: number, random: () => number = () => randomInt(2 ** 32) / 2 ** 32): { asks: Ask[]; right: number[] } {
  const once = new Set<string>(), pool = (level === "mix" ? LEVELS.slice(0, 4) : [level]).flatMap(of).filter((w) => fair(w) && !once.has(w.word) && !!once.add(w.word)), kinds = Map.groupBy(pool, kind), asks: Ask[] = [], right: number[] = [];
  for (const w of shuffle(pool, random)) {
    if (asks.length === count) break;
    const others: Word[] = [], clash = (a: Word, b: Word) => a.word === b.word || (["uz", "ru"] as const).some((l) => a[l].some((x) => b[l].some((y) => norm(x) === norm(y))));
    for (const o of shuffle(kinds.get(kind(w))!, random)) { if (others.length === 3) break; if (![w, ...others].some((x) => clash(x, o))) others.push(o); }
    if (others.length < 3) continue;
    const options = shuffle([w, ...others], random); asks.push({ word: w.word, options: options.map((o) => ({ uz: o.uz[0], ru: o.ru[0] })) }); right.push(options.indexOf(w));
  }
  return { asks, right };
}

/** Vercel's cache may show a reader the former value for a second or two after something was written. A server that believed it would throw away
    an answer, and the phone would step back. So every reply carries a locked note with the newest that this server knows, the phone brings it
    along, and what the store says is completed from it. Nobody can read or change the note: the right answers stay a secret. */
const LATELY = 6;
const seal = (m: Match, seats: (Seat | null)[]) => {
  const iv = randomBytes(12), box = createCipheriv("aes-256-gcm", Buffer.from(m.lock, "base64"), iv), text = JSON.stringify(seats.map((s) => s && { ...s, picks: s.picks.slice(-LATELY) }));
  return Buffer.concat([iv, box.update(text), box.final(), box.getAuthTag()]).toString("base64url");
};
const unseal = (m: Match, memo: unknown): (Seat | null)[] => {
  if (typeof memo !== "string" || memo.length > 6_000) return [];
  try { const x = Buffer.from(memo, "base64url"), box = createDecipheriv("aes-256-gcm", Buffer.from(m.lock, "base64"), x.subarray(0, 12)); box.setAuthTag(x.subarray(-16)); return JSON.parse(Buffer.concat([box.update(x.subarray(12, -16)), box.final()]).toString()); } catch { return []; }
};

/** Matches never change, so one that was read is kept: every phone asks for its battle once a second. */
const seen = new Map<string, Match>(), called = new Map<string, number>();
export function duels(words: (level: string) => Word[], box: Store = store(), clock: () => number = Date.now) {
  const people = players(box, clock), seat = (id: string, who: Who) => `seat:${id}:${who}`;
  const match = async (id: unknown): Promise<Match | null> => { if (typeof id !== "string" || !/^[a-z0-9]{8}$/.test(id)) return null; const m = seen.get(id) ?? (await box.get<Match>(`match:${id}`)); if (m) { if (seen.size > 60) seen.clear(); seen.set(id, m); } return m; };
  const save = (id: string, who: Who, s: Seat) => box.set(seat(id, who), s, KEEP);
  const whole = async (id: unknown, memo: unknown) => { const m = await match(id); if (!m) return null; const [a, b] = await Promise.all([box.get<Seat>(seat(m.id, 0)), box.get<Seat>(seat(m.id, 1))]), late = unseal(m, memo), host = both(a, late[0]) ?? { joined: m.made, picks: [] }, guest = both(b, late[1]); return { m, host, guest }; };
  const role = (m: Match, guest: Seat | null, user?: string): Who | null => (!user ? null : m.host.user === user ? 0 : (m.guest ?? guest?.person)?.user === user ? 1 : null);
  const view = (m: Match, host: Seat, guest: Seat | null, me: Who | null, full: boolean): View => {
    const now = clock(), s: State = state(m.count, host, guest, now), over = s.phase === "over", mine = me === null ? undefined : [host, guest][me]?.picks;
    const known = (i: number) => over || i < s.i || (i === s.i && (s.phase === "shown" || !!mine?.some((p) => p[0] === i)));
    const side = (x: Seat | null, who: Who): Side | null => x && { joined: x.joined, start: x.start, left: x.left, no: x.no, picks: x.picks.map((p) => (who === me || known(p[0]) ? p : [p[0], -1, p[2], p[3], p[4]])) };
    return { id: m.id, now, me, ...(m.random && { random: true }), count: m.count, level: m.level, people: [m.host, guest?.person ?? m.guest], sides: [side(host, 0)!, side(guest, 1)], right: m.right.map((r, i) => (known(i) ? r : -1)), ...(full && { asks: m.asks }), memo: seal(m, [host, guest]) };
  };
  return {
    /** Calls somebody by username, or makes a battle for whoever opens its link. */
    async make(me: Person, to: unknown, count: unknown, level: unknown, random = false): Promise<View | "nobody" | "self" | "words"> {
      const guest = to ? await people.find(to) : null; if (to && !guest) return "nobody"; if (guest?.user === me.user) return "self";
      const n = cleanCount(count), l = cleanLevel(level), { asks, right } = draw(words, l, n), now = clock(); if (asks.length < n) return "words";
      const id = Array.from({ length: 8 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[randomInt(31)]).join(""), m: Match = { ...(random && { random: true }), id, host: me, guest, count: n, level: l, asks, right, made: now, lock: randomBytes(32).toString("base64") }, host: Seat = { joined: now, picks: [] };
      await Promise.all([box.set(`match:${id}`, m, KEEP), save(id, 0, host)]); seen.set(id, m);
      if (guest) await people.call(guest.user, { id, from: me, count: n, level: l, at: now });
      return view(m, host, null, 0, true);
    },
    async look(id: unknown, user: string | undefined, full: boolean, memo?: unknown): Promise<View | null> {
      const w = await whole(id, memo); if (!w) return null; const me = role(w.m, w.guest, user), v = view(w.m, w.host, w.guest, me, full), to = w.m.guest?.user;
      if (me !== null && w.guest) { const said = await box.get<Said>(`said:${w.m.id}:${1 - me}`); return said ? { ...v, said } : v; }
      if (me !== 0 || w.guest || w.host.left || !to) return v;
      const now = clock(), [friend, rang] = await Promise.all([people.find(to), people.rang(w.m.id)]);
      if (now - (called.get(w.m.id) ?? w.m.made) > AGAIN) { if (called.size > 500) called.clear(); called.set(w.m.id, now); await people.call(to, { id: w.m.id, from: w.m.host, count: w.m.count, level: w.m.level, at: now }); } // it rings as long as somebody waits, so a friend who opens the app later hears it too
      return { ...v, friend: { seen: friend?.seen ?? 0, rang } };
    },
    /** The friend says yes or no. An open battle takes the first who comes. */
    async reply(id: unknown, me: Person, yes: boolean, memo?: unknown): Promise<View | null | "full"> {
      const w = await whole(id, memo); if (!w) return null;
      if (w.m.host.user === me.user) return view(w.m, w.host, w.guest, 0, true);
      if (w.m.guest ? w.m.guest.user !== me.user : w.guest && w.guest.person?.user !== me.user) return "full";
      if (w.m.guest) await people.quiet(me.user, w.m.id);
      if (w.guest) return view(w.m, w.host, w.guest, 1, true);
      const now = clock(), guest: Seat = { joined: now, picks: [], person: me, ...(!yes && { no: now }) }; if (yes || w.m.guest) await save(w.m.id, 1, guest);
      return view(w.m, w.host, guest, 1, true);
    },
    /** Finds anybody who wants to play now. The first question makes a battle that waits, the next ones carry its number in `mine`. All who wait stand in one row by age:
        the second goes to the first, the fourth to the third, so two never wait for each other. A row that was overwritten by somebody else heals with the next question. */
    async seek(me: Person, mine: unknown, count: unknown, level: unknown, memo?: unknown): Promise<View | "words" | "nobody" | "self"> {
      const now = clock(), w = mine ? await whole(mine, memo) : null, own = w?.m.random && w.m.host.user === me.user && !w.host.left ? w : null, read = async () => ((await box.get<Ticket[]>(QUEUE)) ?? []).filter((x) => now - x.last < WAITS && x.user !== me.user);
      if (own?.guest) return view(own.m, own.host, own.guest, 0, true);
      let row = await read(), ticket: Ticket = { id: own?.m.id ?? "", user: me.user, at: own?.m.made ?? now, last: now };
      for (;;) {
        const all = [...row, ticket].sort((a, b) => a.at - b.at || (a.user < b.user ? -1 : 1)), i = all.indexOf(ticket); if (i % 2 === 0) break;
        const other = await whole(all[i - 1].id, null);
        if (other && !other.guest && !other.host.left) {
          const guest: Seat = { joined: now - WAIT + FOUND, picks: [], person: me }; await Promise.all([save(other.m.id, 1, guest), box.set(QUEUE, row.filter((x) => x.id !== other.m.id), 60), ...(own ? [save(own.m.id, 0, { ...own.host, left: now })] : [])]);
          return view(other.m, other.host, guest, 1, true);
        }
        row = row.filter((x) => x !== all[i - 1]);
      }
      const made = own ? view(own.m, own.host, null, 0, false) : await this.make(me, null, count, level, true); if (typeof made === "string") return made;
      ticket = { ...ticket, id: made.id }; await box.set(QUEUE, [...row, ticket], 60); return made;
    },
    /** One of the little pictures for the other one. */
    async say(id: unknown, user: string, n: unknown): Promise<true | null> { const w = await whole(id, null), me = w && role(w.m, w.guest, user); if (!w || me === null || !Number.isInteger(n) || !SAYS[n as number]) return null; await box.set(`said:${w.m.id}:${me}`, [n as number, clock()] satisfies Said, 600); return true; },
    async start(id: unknown, user: string, memo?: unknown): Promise<View | null> { const w = await whole(id, memo); if (!w || w.m.host.user !== user) return null; if (w.guest && !w.host.start) await save(w.m.id, 0, (w.host = { ...w.host, start: clock() })); return view(w.m, w.host, w.guest, 0, false); },
    async pick(id: unknown, user: string, word: unknown, option: unknown, took: unknown, memo?: unknown): Promise<View | null> {
      const w = await whole(id, memo), me = w && role(w.m, w.guest, user); if (!w || !w.guest || me === null) return null;
      const sides: [Seat, Seat] = [w.host, w.guest], p = press(w.m.count, sides, me, Number(word), Number(option), w.m.right[Number(word)] === Number(option), Number(took), clock());
      if (p) { sides[me] = { ...sides[me], picks: [...sides[me].picks, p] }; await save(w.m.id, me, sides[me]); }
      return view(w.m, sides[0], sides[1], me, false);
    },
    async leave(id: unknown, user: string, memo?: unknown): Promise<View | null> {
      const w = await whole(id, memo), me = w && role(w.m, w.guest, user); if (!w || me === null) return null;
      const sides: [Seat, Seat | null] = [w.host, w.guest], mine = sides[me]; if (mine && !mine.left && state(w.m.count, w.host, w.guest, clock()).phase !== "over") { sides[me] = { ...mine, left: clock() }; await save(w.m.id, me, sides[me]!); }
      if (me === 0 && !w.guest && w.m.guest) await people.quiet(w.m.guest.user, w.m.id);
      if (me === 0 && w.m.random) { const row = await box.get<Ticket[]>(QUEUE); if (row?.some((x) => x.id === w.m.id)) await box.set(QUEUE, row.filter((x) => x.id !== w.m.id), 60); }
      return view(w.m, sides[0], sides[1], me, false);
    },
  };
}
