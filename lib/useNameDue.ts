"use client";
import { useSyncExternalStore } from "react";
import { dayKey } from "./day";
import { firstDay, lively, nameDue } from "./first";
import { installed } from "./phone";
import { useMe } from "./useMe";
import { useProgress } from "./useProgress";

const never = () => () => {};
/** Is it time to remind somebody of choosing a username? From the second day on, in an installed app as soon as somebody learns with it (lib/first.ts), until there is one. */
export const useNameDue = (): boolean => { const { user } = useMe(), late = useSyncExternalStore(never, () => { const today = dayKey(Date.now()); return nameDue(null, firstDay(today), today); }, () => false), app = useSyncExternalStore(never, installed, () => false), busy = lively(useProgress()); return !user && (late || (app && busy)); };
