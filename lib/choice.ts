// Whose voice reads aloud and which of the people is the teacher. Kept in the browser.
import { isLook, SEX, type Look } from "./looks";
import { isWho, person, teacherOf, type Who } from "./readers";

const VOICE = "wonders.voice", TEACHER = "wonders.teacher";
let chosen: Who | undefined, one: Look | undefined;
export function voiceChoice(): Who { try { const who = localStorage.getItem(VOICE); if (isWho(who)) return who; } catch { /* private mode */ } return chosen ?? "madina"; }
export function saveVoice(who: Who) { chosen = who; try { localStorage.setItem(VOICE, who); } catch { /* private mode: applies to this page only */ } dispatchEvent(new Event(VOICE)); }
/** The teacher; before anybody chose one it is the girl or the boy to whom the chosen voice belongs. So it is too after an update that has no such teacher any more. */
export function teacherChoice(): Look { const who = voiceChoice(); let t: unknown = one; try { t = localStorage.getItem(TEACHER) ?? one; } catch { /* private mode */ } return isLook(t) && SEX[t] === person(who).sex ? t : teacherOf(who); }
/** A teacher is chosen together with a voice: a girl never speaks with the voice of a man. */
export function saveTeacher(t: Look, who: Who) { one = t; try { localStorage.setItem(TEACHER, t); } catch { /* private mode */ } saveVoice(who); }
/** Calls back whenever another teacher or voice is chosen, here or in another tab. */
export function onVoice(tell: () => void) { addEventListener(VOICE, tell); addEventListener("storage", tell); return () => { removeEventListener(VOICE, tell); removeEventListener("storage", tell); }; }
