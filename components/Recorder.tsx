"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

/** Records in the browser only: the sound is never sent anywhere. */
export function Recorder({ start, stop, blocked }: { start: string; stop: string; blocked: string }) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [state, setState] = useState<"idle" | "on" | "blocked">("idle");
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);
  const toggle = async () => {
    if (state === "on") return recorder.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const parts: Blob[] = [], r = new MediaRecorder(stream);
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setUrl(URL.createObjectURL(new Blob(parts, { type: r.mimeType }))); setState("idle"); };
      recorder.current = r; r.start(); setState("on");
    } catch { setState("blocked"); }
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button type="button" onClick={toggle} className={`chip relative isolate ${state === "on" ? "halo border-bad text-bad" : ""}`}><Icon name={state === "on" ? "stop" : "microphone"} className="size-5" />{state === "on" ? stop : start}</button>
      {url && state !== "on" && <audio controls src={url} className="pop h-10 max-w-56" />}
      {state === "blocked" && <span role="alert" className="text-sm text-bad">{blocked}</span>}
    </span>
  );
}
