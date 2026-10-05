"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { captureHandsFreeMicrophone, HandsFreeSession, type HandsFreeEndReason, type HandsFreeSnapshot } from "./handsfree-session";
export type HandsFreeVoiceOptions = {
  onText(text: string): void;
  onSpeechStart(): void;
  onEnd?(reason: HandsFreeEndReason): void;
  outputActive: boolean;
  outputText?: string;
  outputHeld?: () => boolean;
};
export function useHandsFreeVoice(options: HandsFreeVoiceOptions) {
  const callbacks = useRef(options);
  useEffect(() => { callbacks.current = options; }, [options]);
  const [snapshot, setSnapshot] = useState<HandsFreeSnapshot>({ status: "off", error: "", canRetry: false, retryIn: 0, bargeIn: false });
  const session = useRef<HandsFreeSession | null>(null);
  const start = useCallback(() => session.current?.start(), []);
  const stop = useCallback(() => session.current?.stop(), []);
  const interrupt = useCallback(() => session.current?.interrupt() ?? false, []);
  const retry = useCallback(() => session.current?.retry(), []);
  useEffect(() => {
    let mounted = true;
    const active = new HandsFreeSession({
    onText: text => callbacks.current.onText(text),
    onSpeechStart: () => callbacks.current.onSpeechStart(),
    onEnd: reason => callbacks.current.onEnd?.(reason),
    onChange: value => { if (mounted) setSnapshot(value); },
    output: () => { const hold = callbacks.current.outputHeld?.() ?? false; return { active: callbacks.current.outputActive || hold, text: callbacks.current.outputText, hold }; },
    }, captureHandsFreeMicrophone);
    session.current = active;
    const hidden = () => { if (document.hidden) active.stop("hidden"); };
    const pageHide = () => active.stop("hidden");
    document.addEventListener("visibilitychange", hidden); window.addEventListener("pagehide", pageHide);
    return () => { document.removeEventListener("visibilitychange", hidden); window.removeEventListener("pagehide", pageHide); mounted = false; active.stop("unmount"); session.current = null; };
  }, []);
  return { ...snapshot, start, stop, interrupt, retry, active: snapshot.status !== "off" && snapshot.status !== "error" };
}
