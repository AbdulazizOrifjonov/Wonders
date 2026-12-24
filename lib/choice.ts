// Whose voice reads aloud, and so which of the two robots is the teacher. Kept in the browser.
import { isWho, type Who } from "./readers";

const VOICE = "wonders.voice";
let chosen: Who | undefined;
export function voiceChoice(): Who { try { const who = localStorage.getItem(VOICE); if (isWho(who)) return who; } catch { /* private mode */ } return chosen ?? "madina"; }
export function saveVoice(who: Who) { chosen = who; try { localStorage.setItem(VOICE, who); } catch { /* private mode: applies to this page only */ } dispatchEvent(new Event(VOICE)); }
/** Calls back whenever another voice is chosen, here or in another tab. */
export function onVoice(tell: () => void) { addEventListener(VOICE, tell); addEventListener("storage", tell); return () => { removeEventListener(VOICE, tell); removeEventListener("storage", tell); }; }
