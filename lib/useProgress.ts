"use client";
import { useSyncExternalStore } from "react";
import { empty, parse, type Progress } from "./progress";

const KEY = "wonders.progress";
const listeners = new Set<() => void>();
let current: Progress | undefined;

function read(): Progress {
  if (!current) { try { current = parse(localStorage.getItem(KEY)); } catch { current = empty; } }
  return current;
}
function subscribe(listener: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { current = undefined; listener(); } }; // changed in another tab
  listeners.add(listener); window.addEventListener("storage", other);
  return () => { listeners.delete(listener); window.removeEventListener("storage", other); };
}
export function update(change: (p: Progress) => Progress) {
  current = change(read());
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* private mode: kept until the page closes */ }
  listeners.forEach((l) => l());
}
export const useProgress = () => useSyncExternalStore(subscribe, read, () => empty);
