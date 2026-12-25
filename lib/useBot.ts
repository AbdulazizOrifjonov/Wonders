"use client";
import { useSyncExternalStore } from "react";
import type { Teacher } from "./readers";
import { onVoice, teacherChoice } from "./choice";

/** The chosen teacher: it changes at once wherever it is seen, also in another tab. */
export const useBot = (): Teacher => useSyncExternalStore<Teacher>(onVoice, teacherChoice, () => "robotGirl");
