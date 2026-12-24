"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePlace } from "./usePlace";

const never = () => () => {};
/** What stands after "?" in the address. The page is made ahead of time, one and the same for everybody, so while it wakes up this is null;
    between pages inside the site it is there from the first moment. While a word is open on top of the page (lib/wordView.ts) the address is
    that of the word, and the page below keeps its own question: a search or a lesson is still there after "back". */
export function useAsked(): URLSearchParams | null {
  // At the build Next would leave out everything that reads the address; without the question the page is written whole. The server never calls a hook twice, so their number may differ there.
  const asked = typeof window === "undefined" ? null : useSearchParams(), awake = useSyncExternalStore(never, () => true, () => false);
  const path = usePlace(), [home] = useState(path), own = useRef(asked), here = path === home;
  useEffect(() => { if (here) own.current = asked; });
  return !awake ? null : here ? asked : own.current;
}
