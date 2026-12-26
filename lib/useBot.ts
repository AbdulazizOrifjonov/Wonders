"use client";
import { useSyncExternalStore } from "react";
import type { Look } from "./looks";
import { onVoice, teacherChoice } from "./choice";

/** The chosen teacher: it changes at once wherever it is seen, also in another tab. */
export const useBot = (): Look => useSyncExternalStore<Look>(onVoice, teacherChoice, () => "personScarf");
