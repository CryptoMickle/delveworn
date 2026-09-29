"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import { ROOK_PORTRAIT } from "../mind/art";
import styles from "./journey.module.css";

type Props = {
  open: boolean; hidden: boolean; enabled: boolean; disabled: boolean; busy: boolean;
  recording: "idle" | "permission" | "recording" | "transcribing"; seconds: number;
  audio: "idle" | "loading" | "speaking"; caption: string; error: string; transcript: string;
  inputError: boolean; canRetry: boolean; retryIn: number; onRetry: () => void;
  ideaFailure: { message: string; retryIn: number } | null; onRetryIdea: () => void;
  phase: "idea" | "proposal" | "outcome";
  onOpen: () => void; onClose: () => void; onRecord: () => void; onSend: () => void;
  onCancel: () => void; onListen: () => void; onStopAudio: () => void;
  onDetails: () => void; onWrite: () => void;
};
function VoiceGlyph({ kind }: { kind: "mic" | "send" | "stop" | "retry" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "mic" ? <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6" /></> : kind === "send" ? <path d="m5 12 7-7 7 7M12 5v15" /> : kind === "retry" ? <><path d="M20 7v5h-5M20 12a8 8 0 1 0-2 5" /></> : <rect x="6" y="6" width="12" height="12" rx="2" />}
  </svg>;
}
export function TillyBubble(p: Props) {
  const portrait = useRef<HTMLButtonElement>(null), launcher = useRef<HTMLButtonElement>(null);
  const { open, hidden, onClose } = p;
  useEffect(() => { if (p.open && !p.hidden) portrait.current?.focus({ preventScroll: true }); }, [p.open, p.hidden]);
  useEffect(() => {
    if (!open || hidden) return;
    // Touch browsers may blur a button after tapping it; Escape must still stop recording.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault(); onClose();
      requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open, hidden, onClose]);
  if (p.hidden) return null;
  const working = p.recording === "permission" || p.recording === "transcribing" || p.busy;
  const recording = p.recording === "recording", audio = p.audio !== "idle";
  const state = recording ? "listening" : p.recording === "permission" ? "permission" : working ? "thinking" : p.audio === "loading" ? "preparing" : p.audio === "speaking" ? "speaking" : p.error || p.ideaFailure ? "error" : "ready";
  const status = recording ? "Listening" : p.recording === "permission" ? "Allow microphone access to begin…" : p.recording === "transcribing" ? "Hearing your words…" : p.busy ? "Tilly is considering your idea…" : p.audio === "loading" ? "Tilly is about to answer…" : p.audio === "speaking" ? "Tilly is speaking" : p.ideaFailure ? "No reply this time" : p.error ? p.inputError ? "Your words haven’t been sent" : "Voice playback is unavailable" : p.caption ? p.phase === "outcome" ? "Here’s what happened" : "Let’s work it out" : "Ready when you are";
  const recordLabel = !p.enabled ? "Start talking" : p.phase === "proposal" ? "Change my idea" : "Speak again";
  const actionLabel = recording ? "Send to Tilly" : working ? "Cancel" : audio ? p.audio === "loading" ? "Cancel voice" : "Stop voice" : p.ideaFailure ? "Retry this idea" : p.canRetry ? "Retry sending" : recordLabel;
  const portraitAction = recording ? p.onSend : working ? p.onCancel : audio ? p.onStopAudio : p.ideaFailure ? p.onRetryIdea : p.canRetry ? p.onRetry : p.onRecord;
  const close = () => { p.onClose(); requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true })); };
  const reviewing = !working && !recording && Boolean(p.caption) && !p.ideaFailure;
  return <aside data-open={p.open||undefined} className={styles.tillyConversation} aria-label="Speak with Tilly">
    {p.open ? <section className={styles.voicePresence} aria-label="Tilly voice conversation" data-voice-state={state}>
      <button className={styles.voiceDismiss} onClick={close} aria-label="Close Tilly’s voice conversation">✕</button>
      <div className={styles.voiceBody}>
        <div className={styles.voiceOrbit}>
          <span className={styles.voiceHalo} aria-hidden="true" />
          <span className={styles.voiceHaloEcho} aria-hidden="true" />
          <button ref={portrait} className={styles.voicePortrait} aria-label={actionLabel} onClick={portraitAction} disabled={(p.disabled || (p.ideaFailure ? p.ideaFailure.retryIn > 0 : p.retryIn > 0)) && !recording && !working && !audio}>
            <span className={styles.voiceCrop}><Image src={ROOK_PORTRAIT} alt="Tilly" width={192} height={192} sizes="160px" priority /></span>
            <span className={styles.voiceGlyph}><VoiceGlyph kind={recording ? "send" : working || audio ? "stop" : p.ideaFailure || p.canRetry ? "retry" : "mic"} /></span>
          </button>
          <span className={styles.voiceWaves} aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </div>
        <p className={styles.voiceStatus} role="status">{status}</p>
        <p className={styles.voiceHint}>{recording ? <><span>{p.seconds}s / 60s · </span>Tap Tilly to send</> : working ? "Tap Tilly to cancel" : audio ? "Tap Tilly to stop" : p.ideaFailure ? p.ideaFailure.retryIn > 0 ? `Retry in ${p.ideaFailure.retryIn}s` : "Tap Tilly to retry this idea" : p.canRetry ? p.retryIn > 0 ? `Retry in ${p.retryIn}s` : "Tap Tilly to resend your recording" : "Tap Tilly to speak"}</p>
        {reviewing && !p.error && <small className={styles.voicePhase}>{p.phase === "proposal" ? "A detail to work out" : p.phase === "outcome" ? "What actually happened" : "Tilly’s reply"}</small>}
        {p.ideaFailure && <div className={styles.voiceNotice} role="alert"><p>{p.ideaFailure.message}</p><details><summary>Your idea · ready to retry</summary><p>{p.transcript}</p></details></div>}
        {!p.ideaFailure && p.error && <div className={styles.voiceNotice} role="alert"><b>{p.inputError ? "Voice input" : "Voice playback"}</b><p>{p.error}</p>{p.canRetry && <small>Your recording stays here only until you retry or close. Nothing happened in the room.</small>}</div>}
        <div className={styles.voiceActions}>
          {p.ideaFailure && !working && !recording && <button onClick={p.onRecord} disabled={p.disabled}>Say something else</button>}
          {recording && <button onClick={p.onCancel}>Cancel</button>}
          {reviewing && !p.inputError && !audio && <button onClick={p.onListen}>Listen</button>}
          {reviewing && !p.inputError && p.phase !== "idea" && <button onClick={p.onDetails}>Full details</button>}
          {!working && !recording && (p.phase === "idea" || p.error) && <button onClick={p.onWrite}>Write instead</button>}
        </div>
        {reviewing && <details key={p.caption} className={styles.voiceTranscript} open={p.error && !p.inputError ? true : undefined}>
          <summary>{p.inputError ? "Previous reply" : "Read reply"}</summary>
          {p.error && <small className={styles.voicePhase}>{p.phase === "proposal" ? "A detail to work out" : p.phase === "outcome" ? "What actually happened" : "Tilly’s reply"}</small>}
          <p>{p.caption}</p>
          {p.inputError && <div className={styles.voiceActions}>{!audio && <button onClick={p.onListen}>Listen to previous reply</button>}{p.phase !== "idea" && <button onClick={p.onDetails}>Previous details</button>}</div>}
          {p.transcript && <><b>Your words</b><p>{p.transcript}</p></>}
        </details>}
        {!p.enabled && <details className={styles.voicePrivacy}><summary>AI voice · Audio shared with OpenAI</summary><p>Sending shares your audio, words and game context with OpenAI. Replies use an AI voice. The game keeps no raw recording. Sending an action carries it out. Tilly asks if something is unclear.</p></details>}
      </div>
    </section> : <>{!p.ideaFailure && p.error && !p.inputError && p.caption && <div className={styles.voiceRetryNotice} role="alert"><span>Voice interrupted. Your action is unchanged.</span><button onClick={p.onListen}>Hear reply again</button></div>}<button ref={launcher} aria-label="Speak with Tilly" className={`${styles.tillyBubbleButton} ${p.audio !== "idle" ? styles.tillyReplying : ""}`} data-speaking={p.audio === "speaking"} title={p.audio !== "idle" ? "Tilly is replying · open voice controls" : undefined} onClick={p.onOpen}><Image src={ROOK_PORTRAIT} alt="" width={38} height={38} /><span>Speak with Tilly <span aria-hidden="true">✧</span></span></button></>}
  </aside>;
}
