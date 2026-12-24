// A conversation with the teacher as the page keeps it.
import type { Answer } from "@/app/api/tutor/route";
import type { Block } from "./tutor";

export type Part = Block & { id?: string };
export type Answered = { parts: Part[]; next: string[]; engine?: "claude" | "google" | "own"; why?: string; bad?: "error" | "busy" };
export type Turn = { me: string } | Answered;

/** Adds one line of the server's answer to what has already come. */
export function grow(turn: Answered, a: Answer): Answered {
  if (a.type === "engine") return { ...turn, engine: a.engine, why: a.why };
  if (a.type === "next") return { ...turn, next: a.items };
  if (a.type === "block") return { ...turn, parts: [...turn.parts, a.block] };
  if (a.type !== "delta" && a.type !== "text") return turn;
  const i = turn.parts.findIndex((p) => p.id === a.id), before = turn.parts[i], part: Part = { kind: "text", id: a.id, text: a.type === "text" ? a.text : (before?.kind === "text" ? before.text : "") + a.text };
  return { ...turn, parts: i < 0 ? [...turn.parts, part] : turn.parts.map((p, n) => (n === i ? part : p)) };
}
