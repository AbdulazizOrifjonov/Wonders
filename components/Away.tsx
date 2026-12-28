"use client";
import { useEffect } from "react";
import { begin, useKeep } from "@/lib/keep";
import { useAway } from "@/lib/net";
import { installed } from "@/lib/phone";
import { Icon } from "./Icon";

const CALM = 8_000; // the app first opens in peace
/** Above every page: says when there is no internet. It also begins to bring the copy for such times (lib/keep.ts). */
export function Away({ pocket, plain }: { pocket: string; plain: string }) {
  const away = useAway(), { state } = useKeep();
  useEffect(() => { const timer = setTimeout(() => { begin(installed()); }, CALM); return () => clearTimeout(timer); }, []);
  return away && <p role="status" className="away pop mb-4 flex items-center gap-2.5 rounded-2xl bg-tint px-4 py-2.5 text-sm font-medium"><Icon name="no-net" className="size-5 text-blue" />{state === "ready" ? pocket : plain}</p>;
}
