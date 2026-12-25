// Whose voice reads aloud and which of the four is the teacher. Kept in the browser.
import { botOf, isTeacher, isWho, person, TEACHERS, type Teacher, type Who } from "./readers";

const VOICE = "wonders.voice", TEACHER = "wonders.teacher";
let chosen: Who | undefined, one: Teacher | undefined;
export function voiceChoice(): Who { try { const who = localStorage.getItem(VOICE); if (isWho(who)) return who; } catch { /* private mode */ } return chosen ?? "madina"; }
export function saveVoice(who: Who) { chosen = who; try { localStorage.setItem(VOICE, who); } catch { /* private mode: applies to this page only */ } dispatchEvent(new Event(VOICE)); }
/** The teacher; before anybody chose one it is the robot whose voice is chosen. */
export function teacherChoice(): Teacher { const who = voiceChoice(); let t: unknown = one; try { t = localStorage.getItem(TEACHER) ?? one; } catch { /* private mode */ } return isTeacher(t) && TEACHERS[t] === person(who).sex ? t : botOf(who); }
/** A teacher is chosen together with a voice: a girl never speaks with the voice of a man. */
export function saveTeacher(t: Teacher, who: Who) { one = t; try { localStorage.setItem(TEACHER, t); } catch { /* private mode */ } saveVoice(who); }
/** Calls back whenever another teacher or voice is chosen, here or in another tab. */
export function onVoice(tell: () => void) { addEventListener(VOICE, tell); addEventListener("storage", tell); return () => { removeEventListener(VOICE, tell); removeEventListener("storage", tell); }; }
