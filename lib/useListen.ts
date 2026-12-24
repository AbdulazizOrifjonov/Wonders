"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { deaf, listen, prepareEar, type Listening, type ListenTrouble, type Look } from "./listen";
import type { Lang } from "./text";
export type { ListenTrouble };

/** Speech to text. `onText` is called again and again while the person speaks; the last call has `done` set. With `long` the
    microphone opens again after every sentence, until it is pressed or nothing more is said; `before` is the text to add to. */
export function useListen(onText: (text: string, done: boolean) => void) {
  const ear = useRef<Listening | null>(null), more = useRef(false), tell = useRef(onText), [on, setOn] = useState(false), [busy, setBusy] = useState(false), [opening, setOpening] = useState(false), [trouble, setTrouble] = useState<ListenTrouble | null>(null);
  tell.current = onText;
  useEffect(() => { prepareEar(); return () => ear.current?.drop(); }, []);
  const toggle = useCallback((lang: Lang, { long = false, before = "", look = "sentence" }: { long?: boolean; before?: string; look?: Look } = {}) => {
    if (ear.current) { more.current = false; return ear.current.stop(); }
    const cannot = deaf(); setTrouble(cannot); if (cannot) return;
    let kept = before.trim(), any = false; more.current = long; setOpening(true);
    const join = (heard: string) => [kept, heard].filter(Boolean).join(" ");
    const hear = () => { ear.current = listen(lang, {
      open: () => { setOpening(false); setOn(true); }, text: (heard) => tell.current(join(heard), false), busy: () => setBusy(true),
      end: (heard, bad, over) => {
        setBusy(false); setOpening(false);
        if (heard) { any = true; kept = join(heard); tell.current(kept, false); if (more.current && !over) return hear(); }
        ear.current = null; setOn(false); if (any) tell.current(kept, true); else setTrouble(bad);
      },
    }, { look, long }); };
    hear();
  }, []);
  /** Closes the microphone and forgets what it was hearing. */
  const drop = useCallback(() => { more.current = false; ear.current?.drop(); ear.current = null; setOn(false); setBusy(false); setOpening(false); }, []);
  return { on, busy, /** pressed, but the microphone is not open yet */ opening, trouble, toggle, drop };
}
