// A conversation with the teacher as the page keeps it.
import type { Answer } from "@/app/api/tutor/route";
import type { Block } from "./tutor";

export type Part = Block & { id?: string };
export type Answered = { parts: Part[]; next: string[]; engine?: "claude" | "google" | "own"; why?: string; bad?: "error" | "busy" };
export type Turn = { me: string } | Answered;

/** The last turns in plain words, for the server: it keeps nothing of the conversation itself. */
export function sofar(turns: Turn[]): { me: string; you: string }[] {
  return turns.flatMap((x, i) => { if (!("me" in x)) return []; const y = turns[i + 1], parts = y && "parts" in y ? y.parts : []; return [{ me: x.me.slice(0, 600), you: parts.map((p) => (p.kind === "text" ? p.text : p.kind === "cards" ? p.words.map((w) => w.word).join(", ") : p.kind === "examples" ? p.items.map(([en]) => en).join(" ") : p.kind === "fix" ? p.right : p.kind === "quiz" ? p.items.map((q) => q.ask).join(" ") : "")).filter(Boolean).join("\n").slice(0, 900) }]; }).slice(-6);
}
/** Adds one line of the server's answer to what has already come. */
export function grow(turn: Answered, a: Answer): Answered {
  if (a.type === "engine") return { ...turn, engine: a.engine, why: a.why };
  if (a.type === "next") return { ...turn, next: a.items };
  if (a.type === "block") return { ...turn, parts: [...turn.parts, a.block] };
  if (a.type !== "delta" && a.type !== "text") return turn;
  const i = turn.parts.findIndex((p) => p.id === a.id), before = turn.parts[i], part: Part = { kind: "text", id: a.id, text: a.type === "text" ? a.text : (before?.kind === "text" ? before.text : "") + a.text, ...(a.type === "text" && a.heard ? { heard: a.heard } : {}) };
  return { ...turn, parts: i < 0 ? [...turn.parts, part] : turn.parts.map((p, n) => (n === i ? part : p)) };
}
