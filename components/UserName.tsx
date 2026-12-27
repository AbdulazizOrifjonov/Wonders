"use client";
import { useState } from "react";
import { MAX_USER, plain, username } from "@/lib/arena";
import type { Ui } from "@/lib/ui";
import { enter, useMe } from "@/lib/useMe";
import { Icon } from "./Icon";

/** What went wrong, in words. */
export const why = (error: string, t: Ui) => ({ taken: t.userTaken, pass: t.passShort, name: t.userRule, nobody: t.friendNone, self: t.friendSelf, gone: t.battleGone, full: t.battleFull, many: t.tooMany, net: t.noNet, old: t.oldApp })[error] ?? t.notNow;

const LEAST = 6, FIELD = "flex min-h-13 items-center rounded-2xl border-[1.5px] border-line bg-paper pr-3 pl-4 text-lg focus-within:border-sky", INPUT = "min-w-0 flex-1 bg-transparent py-2 pl-0.5 placeholder:text-soft/60";
/** The name and the password: a new name is taken with them, and the owner of a name comes in with them, in an app installed anew or on another device. */
export function UserName({ t, first, own, onDone }: { t: Ui; /** a proposal */ first?: string; /** somebody who already has a name: nothing is said about new ones */ own?: boolean; onDone?: () => void }) {
  const me = useMe(), [text, setText] = useState<string | null>(first || null), [pass, setPass] = useState(""), [seen, setSeen] = useState(false), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false), [good, setGood] = useState(false);
  const now = text ?? me.user ?? "", typed = () => { setError(null); setGood(false); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return; const name = username(now); if (!name) return setError("name"); if (pass.length < LEAST) return setError("pass");
    setBusy(true); const bad = await enter(name, pass); setBusy(false); setError(bad); setGood(!bad); if (!bad) { setText(null); setPass(""); onDone?.(); }
  };
  return (
    <form onSubmit={save}>
      <label className={FIELD}><span aria-hidden className="text-soft">@</span><input name="username" value={now} maxLength={MAX_USER + 1} aria-label={t.userPick} aria-invalid={error === "name" || error === "taken"} autoCapitalize="none" autoCorrect="off" autoComplete="username" spellCheck={false} placeholder="username" onChange={(e) => { setText(plain(e.target.value)); typed(); }} className={INPUT} />{good && <Icon name="check" className="pop size-5 text-good" />}</label>
      <label className={`${FIELD} mt-2`}><input type={seen ? "text" : "password"} name="password" value={pass} maxLength={100} aria-label={t.pass} aria-invalid={error === "pass" || error === "taken"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t.pass} onChange={(e) => { setPass(e.target.value); typed(); }} className={INPUT} /><button type="button" aria-label={seen ? t.passHide : t.passShow} aria-pressed={seen} onClick={() => setSeen(!seen)} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-blue"><Icon name={seen ? "eye-slash" : "eye"} className="size-6" /></button></label>
      <button className="btn mt-3 w-full" disabled={busy || !now || !pass}>{t.passGo}</button>
      <p role={error ? "alert" : undefined} className={`mt-3 text-sm text-pretty ${error ? "text-bad" : "text-soft"}`}>{error ? why(error, t) : good ? t.userGood : own ? "" : t.passNote}</p>
      {!own && <p className="mt-1 text-sm text-soft text-pretty">{t.passKeep} {t.userSeen}</p>}
    </form>
  );
}
