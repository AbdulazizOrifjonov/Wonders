"use client";
import { useEffect, useRef, useState } from "react";
import type { AdminText } from "@/content/admin";
import { admin, type Answers, type Written } from "@/lib/admin";
import { openable } from "@/lib/heic";
import { PICTURE, TEXT, TITLE } from "@/lib/owner";
import { money } from "@/lib/plans";
import type { Ui } from "@/lib/ui";
import { photoOf } from "@/lib/useMe";
import { Avatar } from "./Avatar";
import { Bone } from "./Bones";
import { Icon } from "./Icon";
import { NewsItem } from "./News";

type Row = Answers["users"]["users"][number];
const FIELD = "min-h-13 w-full rounded-2xl border-[1.5px] border-line bg-paper px-4 py-3 text-lg focus:border-sky", MOST = 1_000 /* PICKED in lib/letters.ts */, SHOWN = 60, NAMED = 3;

/** At most 1280 points wide, and as good as fits into one piece of news. */
async function shrunk(file: Blob): Promise<string | null> {
  const good = await openable(file); if (!good) return null; const url = URL.createObjectURL(good), img = new Image(); img.src = url;
  try { await img.decode(); let wide = Math.min(1280, img.naturalWidth); const c = document.createElement("canvas"), g = c.getContext("2d")!;
    for (const q of [0.84, 0.74, 0.64, 0.6, 0.55, 0.5]) { c.width = wide; c.height = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * wide)); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height); const data = c.toDataURL("image/jpeg", q); if (data.length <= PICTURE) return data; if (q < 0.7) wide = Math.round(wide * 0.75); }
    return null; } catch { return null; } finally { URL.revokeObjectURL(url); }
}
/** News for all visitors, or a message to those who are picked; under it (beside it on a computer) everything that was written. `first`: somebody whose card was open when the owner wanted to write. */
export function Write({ a, t, locale, round, first, onTaken }: { a: AdminText; t: Ui; locale: "uz" | "ru" | "en"; round: number; first: string; onTaken: () => void }) {
  const [all, setAll] = useState<Written | null>(null), [some, setSome] = useState(!!first), [to, setTo] = useState<ReadonlySet<string>>(() => new Set(first ? [first] : [])), [people, setPeople] = useState<Row[] | string | null>(null);
  const [title, setTitle] = useState(""), [text, setText] = useState(""), [link, setLink] = useState(""), [photo, setPhoto] = useState<string | null>(null), [note, setNote] = useState<{ bad: boolean; text: string } | null>(null), [busy, setBusy] = useState(false), [sure, setSure] = useState(""), file = useRef<HTMLInputElement>(null);
  useEffect(() => onTaken(), []);
  useEffect(() => { void admin("list").then((x) => { if (typeof x !== "string") setAll(x); }); void admin("users", { most: MOST }).then((x) => setPeople((was) => (typeof x !== "string" ? x.users : Array.isArray(was) ? was : x))); }, [round]);
  const why = (e: string) => ({ title: a.badTitle, link: a.badLink, photo: a.photoBad, to: a.badTo })[e] ?? a.net, bad = (e: string) => setNote({ bad: true, text: why(e) });
  const publish = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return; if (some && !to.size) return bad("to"); if (!title.trim()) return bad("title"); setBusy(true); setNote(null); const what = { title, text, link: link.trim(), photo };
    const got = some ? await admin("send", { ...what, to: Array.isArray(people) && to.size === people.length ? "all" : [...to] }) : await admin("news", what); setBusy(false); if (typeof got === "string") return bad(got);
    setAll(got); setTitle(""); setText(""); setLink(""); setPhoto(null); setNote({ bad: false, text: some ? a.sentOut.replace("{n}", money(to.size)) : a.out }); setTo(new Set());
  };
  const take = async (f?: File) => { if (!f) return; setBusy(true); const data = await shrunk(f); setBusy(false); if (data) { setPhoto(data); setNote(null); } else bad("photo"); };
  const drop = async (id: string) => { setSure(""); const got = await admin("drop", { id }); if (typeof got === "string") bad(got); else setAll(got); };
  const both = all && [...all.news.map((n) => ({ n, sent: null })), ...all.letters.map((n) => ({ n: { ...n, mine: true as const }, sent: n }))].sort((x, y) => y.n.at - x.n.at);
  const whom = (names: string[] | null) => (!names ? a.toNamed : names.slice(0, NAMED).map((u) => `@${u}`).join(", ") + (names.length > NAMED ? ` ${a.andMore.replace("{n}", String(names.length - NAMED))}` : ""));
  return (
    <div className="grid grid-cols-1 items-start gap-x-6 gap-y-8 lg:grid-cols-2">
      <section className="tile p-4 sm:p-6">
        <h2 className="text-lg font-semibold">{a.add}</h2>
        <form onSubmit={publish} noValidate className="mt-4 space-y-4">
          <fieldset className="min-w-0"><legend className="mb-2 font-medium">{a.whom}</legend>
            <div className="grid grid-cols-2 rounded-2xl border-[1.5px] border-line bg-card p-1">{([[false, a.toAll], [true, a.toSome]] as const).map(([v, name]) => <button key={name} type="button" aria-pressed={some === v} onClick={() => { setSome(v); setNote(null); }} className={`min-h-11 rounded-xl px-2 font-medium transition-colors ${some === v ? "bg-fill text-white" : "text-soft hover:text-ink"}`}>{name}</button>)}</div>
            <p className="mt-2 text-sm text-soft text-pretty">{some ? a.toSomeNote : a.toAllNote}</p></fieldset>
          {some && <Pick a={a} people={people} to={to} onPick={(next) => { setTo(next); setNote(null); }} />}
          <label className="block"><span className="mb-2 block font-medium">{a.title}</span><input value={title} maxLength={TITLE} onChange={(e) => setTitle(e.target.value)} className={FIELD} /></label>
          <label className="block"><span className="mb-2 block font-medium">{a.text}</span><textarea value={text} maxLength={TEXT} rows={5} onChange={(e) => setText(e.target.value)} className={`${FIELD} resize-y`} /></label>
          <label className="block"><span className="mb-2 block font-medium">{a.link}</span><input value={link} maxLength={400} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setLink(e.target.value)} className={FIELD} /><span className="mt-2 block text-sm text-soft">{a.linkNote}</span></label>
          {photo && <img src={photo} alt="" className="max-h-72 w-full rounded-2xl object-cover" />}
          <div className="flex flex-wrap gap-3"><button type="button" onClick={() => file.current?.click()} className="chip"><Icon name="image-square" className="size-5" />{a.photo}</button>{photo && <button type="button" onClick={() => setPhoto(null)} className="chip text-bad"><Icon name="trash" className="size-5" />{a.photoDrop}</button>}<input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} /></div>
          <button disabled={busy} className="btn w-full"><Icon name={some ? "paper-plane-tilt" : "megaphone"} className="size-5" />{some ? (to.size ? a.sendTo.replace("{n}", money(to.size)) : a.send) : a.publish}</button>
          {note && <p role={note.bad ? "alert" : "status"} className={note.bad ? "text-bad" : "text-good"}>{note.text}</p>}
        </form>
      </section>
      <section><h2 className="mb-4 text-lg font-semibold">{a.news}</h2>
        {!both ? <p role="status" className="text-soft">{a.load}</p> : !both.length ? <p className="text-soft">{a.none}</p> : <ul className="space-y-4">{both.map(({ n, sent }) => <li key={n.id}><NewsItem n={n} t={{ ...t, letter: a.letter }} locale={locale}>
          <p className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line pt-4 text-sm"><span className="flex min-w-0 items-center gap-2 text-soft"><Icon name={sent ? "users" : "megaphone"} className="size-5 shrink-0" /><span className="min-w-0 break-words">{sent ? whom(sent.to) : a.toAll}</span></span>{sent && <span className="font-medium tabular-nums">{a.readBy.replace("{n}", money(sent.read)).replace("{m}", money(sent.of))}</span>}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">{sure === n.id ? <><span className="font-medium">{a.sure}</span><button type="button" onClick={() => void drop(n.id)} className="chip text-bad"><Icon name="trash" className="size-5" />{a.drop}</button><button type="button" onClick={() => setSure("")} className="chip">{a.keep}</button></> : <button type="button" onClick={() => setSure(n.id)} className="chip text-bad"><Icon name="trash" className="size-5" />{a.drop}</button>}</div></NewsItem></li>)}</ul>}
      </section>
    </div>
  );
}

const Tick = ({ on }: { on: boolean }) => <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-lg border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${on ? "border-fill bg-fill text-white" : "border-soft/50 bg-card"}`}>{on && <Icon name="check" className="pop size-4" />}</span>;
/** Everybody with a username, to be picked one by one or all at once. While something is searched for, "all" means those who were found. */
function Pick({ a, people, to, onPick }: { a: AdminText; people: Row[] | string | null; to: ReadonlySet<string>; onPick: (to: ReadonlySet<string>) => void }) {
  const [ask, setAsk] = useState(""), [most, setMost] = useState(SHOWN); if (!people) return <div aria-busy className="bones space-y-3">{[0, 1, 2].map((i) => <Bone key={i} className="h-13 rounded-2xl" />)}</div>; if (typeof people === "string") return <p role="alert" className="text-bad">{a.net}</p>; if (!people.length) return <p className="text-soft">{a.nobodyYet}</p>;
  const q = ask.trim().toLowerCase().replace(/^@/, ""), found = people.filter((u) => !q || u.user.includes(q) || u.name.toLowerCase().includes(q) || u.mail?.includes(q)), whole = found.length > 0 && found.every((u) => to.has(u.user));
  const turn = (users: Row[], on: boolean) => { const next = new Set(to); for (const u of users) if (on) next.add(u.user); else next.delete(u.user); onPick(next); }, line = "flex min-h-14 cursor-pointer items-center gap-3 px-3.5 py-2 transition-colors hover:bg-tint/60";
  return (
    <div role="group" aria-label={a.whom} className="overflow-hidden rounded-2xl border-[1.5px] border-line">
      <label className="flex min-h-12 items-center gap-3 border-b border-line bg-paper px-4"><Icon name="magnifying-glass" className="size-5 shrink-0 text-blue" /><input type="search" value={ask} maxLength={60} aria-label={a.find} placeholder={a.find} autoCapitalize="none" autoCorrect="off" spellCheck={false} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} onChange={(e) => { setAsk(e.target.value); setMost(SHOWN); }} className="min-w-0 flex-1 bg-transparent py-2 placeholder:text-soft/80" /></label>
      {found.length > 0 && <label className={`${line} border-b border-line bg-tint/40`}><input type="checkbox" checked={whole} onChange={() => turn(found, !whole)} className="peer sr-only" /><Tick on={whole} /><b className="flex-1 font-semibold">{a.pickAll}</b><span role="status" className="text-sm text-soft tabular-nums">{a.picked.replace("{n}", money(to.size)).replace("{m}", money(people.length))}</span></label>}
      {!found.length ? <p className="p-4 text-soft">{a.nobody}</p> : <ul className="max-h-80 divide-y divide-line overflow-y-auto overscroll-contain">{found.slice(0, most).map((u) => <li key={u.user}><label className={`relative ${line}`}><input type="checkbox" checked={to.has(u.user)} onChange={() => turn([u], !to.has(u.user))} className="peer sr-only" /><Tick on={to.has(u.user)} /><Avatar photo={photoOf(u)} look={u.look} className="size-9" /><span className="min-w-0"><b className="block truncate leading-tight font-semibold">@{u.user}</b><span className="block truncate text-sm text-soft">{u.name || a.noName}</span></span></label></li>)}
        {found.length > most && <li><button type="button" onClick={() => setMost(most + SHOWN)} className="min-h-12 w-full font-medium text-blue">{a.more}</button></li>}</ul>}
    </div>
  );
}
