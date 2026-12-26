"use client";
import { useState } from "react";
import { newApp } from "@/lib/phone";
import { canRenew, renew, useRenewing } from "@/lib/renew";
import type { Ui } from "@/lib/ui";
import { fill } from "./Arena";
import { Icon } from "./Icon";

/** An installed app that has a newer version: one press, and the app renews itself. An older one gets the file through the browser, for the last time. */
export function Renew({ t }: { t: Ui }) {
  const { state, share } = useRenewing(), [own] = useState(canRenew), file = newApp(/Windows/.test(navigator.userAgent) ? "/app/Wonders-Setup.exe" : "/app/Wonders.apk");
  if (!own) return <><p className="text-sm text-soft text-pretty">{t.appNewFile}</p><a href={file} className="btn mt-3 w-full text-lg"><Icon name="download-simple" className="size-5" />{t.appNewGo}</a></>;
  return (
    <>
      <p role={state === "fail" ? "alert" : "status"} className={`text-sm text-pretty ${state === "fail" ? "text-bad" : "text-soft"}`}>{state === "load" ? fill(t.renewLoad, share) : state === "ask" ? t.renewAsk : state === "fail" ? t.renewFail : t.appNewText}</p>
      {state === "load" ? <span className="mt-3 block h-3 overflow-hidden rounded-full bg-tint"><span className="block h-full origin-left rounded-full bg-fill transition-transform duration-300 ease-out" style={{ transform: `scaleX(${Math.max(0.04, share / 100)})` }} /></span>
        : <button type="button" onClick={renew} className="btn mt-3 w-full text-lg"><Icon name="arrows-clockwise" className="size-5" />{t.appNewGo}</button>}
      {state === "fail" && <a href={file} className="mt-2 flex min-h-11 items-center justify-center gap-2 font-medium text-blue"><Icon name="download-simple" className="size-5" />{t.renewFile}</a>}
    </>
  );
}
