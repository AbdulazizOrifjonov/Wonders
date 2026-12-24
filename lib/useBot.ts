"use client";
import { useSyncExternalStore } from "react";
import { botOf, type Bot } from "./readers";
import { onVoice, voiceChoice } from "./choice";

/** The robot whose voice is chosen: it changes at once wherever it is seen, also in another tab. */
export const useBot = (): Bot => useSyncExternalStore(onVoice, () => botOf(voiceChoice()), () => "robotGirl");
