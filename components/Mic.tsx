"use client";
import type { ListenTrouble, useListen } from "@/lib/useListen";
import type { Ui } from "@/lib/ui";
import { Icon } from "./Icon";
import { Bars } from "./Voices";

/** The microphone button: while it listens, five bars move like a voice. */
export function Mic({ on, busy = false, onClick, t, className = "" }: { on: boolean; /** what was said is being written down */ busy?: boolean; onClick: () => void; t: Ui; className?: string }) {
  return (
    <button type="button" aria-pressed={on} aria-label={busy ? t.voiceWriting : on ? t.voiceStop : t.voiceStart} title={busy ? t.voiceWriting : on ? t.voiceStop : t.voiceStart} onClick={onClick} className={`round relative isolate ${on ? "halo bg-fill text-white" : ""} ${className}`}>
      {busy ? <Icon name="arrows-clockwise" className="size-5 animate-spin" /> : on ? <Bars /> : <Icon name="microphone" className="size-5" />}
    </button>
  );
}
/** What the microphone is doing now, or "" when it is closed. */
export const hearing = (ear: Pick<ReturnType<typeof useListen>, "on" | "busy" | "opening">, t: Ui) => (ear.opening ? t.voiceOpen : ear.busy ? t.voiceWriting : ear.on ? t.voiceSpeak : "");
export const trouble = (kind: ListenTrouble, t: Ui) => ({ none: t.voiceNone, blocked: t.micBlocked, quiet: t.voiceQuiet, network: t.voiceNetwork, language: t.voiceLanguage, insecure: t.voiceInsecure })[kind];
