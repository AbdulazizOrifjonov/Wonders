"use client";
import { useEffect } from "react";
import { canKeep, free, keepAll, useKeep, wished } from "@/lib/keep";
import { useAway } from "@/lib/net";
import { way } from "./Install";
import { Icon } from "./Icon";

const CALM = 20_000; // the app first opens in peace
/** Above every page: says when there is no internet. An installed app on free internet also begins to bring its copy for such times (lib/keep.ts). */
export function Away({ pocket, plain }: { pocket: string; plain: string }) {
  const away = useAway(), { state } = useKeep();
  useEffect(() => { const timer = setTimeout(() => { if (canKeep() && !wished() && way() === "none" && free()) keepAll(); }, CALM); return () => clearTimeout(timer); }, []);
  return away && <p role="status" className="away pop mb-4 flex items-center gap-2.5 rounded-2xl bg-tint px-4 py-2.5 text-sm font-medium"><Icon name="no-net" className="size-5 text-blue" />{state === "ready" ? pocket : plain}</p>;
}
