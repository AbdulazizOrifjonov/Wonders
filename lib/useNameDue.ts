"use client";
import { useSyncExternalStore } from "react";
import { dayKey } from "./day";
import { firstDay, nameDue } from "./first";
import { useMe } from "./useMe";

const never = () => () => {};
/** Is it time to remind somebody of choosing a username? From the second day on (lib/first.ts), until there is one. */
export const useNameDue = (): boolean => { const { user } = useMe(), late = useSyncExternalStore(never, () => { const today = dayKey(Date.now()); return nameDue(null, firstDay(today), today); }, () => false); return late && !user; };
