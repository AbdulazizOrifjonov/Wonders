"use client";
import { useState } from "react";
import { MAX_USER, plain, username } from "@/lib/arena";
import type { Ui } from "@/lib/ui";
import { claim, useMe } from "@/lib/useMe";
import { Icon } from "./Icon";

/** What went wrong, in words. */
export const why = (error: string, t: Ui) => ({ taken: t.userTaken, name: t.userRule, nobody: t.friendNone, self: t.friendSelf, gone: t.battleGone, full: t.battleFull, many: t.tooMany, net: t.noNet })[error] ?? t.notNow;

/** The field in which a learner chooses a username, once or anew. */
export function UserName({ t, onDone }: { t: Ui; onDone?: () => void }) {
  const me = useMe(), [text, setText] = useState<string | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false), [good, setGood] = useState(false);
  const now = text ?? me.user ?? "", name = username(now), same = name === me.user;
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (busy || (same && me.user)) return; if (!name) return setError("name"); setBusy(true); const bad = await claim(name); setBusy(false); setError(bad); setGood(!bad); if (!bad) { setText(null); onDone?.(); } };
  return (
    <form onSubmit={save}>
      <div className="flex gap-2">
        <label className="flex min-h-13 min-w-0 flex-1 items-center rounded-2xl border-[1.5px] border-line bg-paper pr-3 pl-4 text-lg focus-within:border-sky"><span aria-hidden className="text-soft">@</span><input value={now} maxLength={MAX_USER + 1} aria-label={t.userPick} aria-invalid={!!error} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="username" onChange={(e) => { setText(plain(e.target.value)); setError(null); setGood(false); }} className="min-w-0 flex-1 bg-transparent py-2 pl-0.5 placeholder:text-soft/60" />{good && <Icon name="check" className="pop size-5 text-good" />}</label>
        <button className="btn px-5" disabled={busy || !now || (same && !!me.user)}>{t.save2}</button>
      </div>
      <p role={error ? "alert" : undefined} className={`mt-2 text-sm ${error ? "text-bad" : "text-soft"}`}>{error ? why(error, t) : good ? t.userGood : t.userRule}</p>
      <p className="mt-1 text-sm text-soft">{t.userSeen}</p>
    </form>
  );
}
