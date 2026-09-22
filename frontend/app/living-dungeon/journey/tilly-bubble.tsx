"use client";
import Image from "next/image";
import { ROOK_PORTRAIT } from "../mind/art";
import styles from "./journey.module.css";

type Props = {
  open: boolean; hidden: boolean; enabled: boolean; disabled: boolean; busy: boolean;
  recording: "idle" | "permission" | "recording" | "transcribing"; seconds: number;
  audio: "idle" | "loading" | "speaking"; caption: string; error: string; transcript: string;
  phase: "idea" | "proposal" | "outcome"; canAct: boolean; caution: boolean; risks: string[];
  onOpen: () => void; onClose: () => void; onRecord: () => void; onSend: () => void;
  onCancel: () => void; onListen: () => void; onStopAudio: () => void;
  onAct: () => void; onDetails: () => void; onWrite: () => void;
};
export function TillyBubble(p: Props) {
  if (p.hidden) return null;
  return <aside className={styles.tillyConversation} aria-label="Talk with Tilly">
    {p.open ? <section className={styles.tillyBubble} aria-labelledby="tilly-bubble-title">
      <div className={styles.bubbleHeading}><Image src={ROOK_PORTRAIT} alt="" width={42} height={42} /><div><b id="tilly-bubble-title">With Tilly</b><small>AI-generated voice</small></div><button onClick={p.onClose} aria-label="Close Tilly’s speech bubble">✕</button></div>
      <div className={styles.bubbleContent}>
        {!p.enabled && <p>Speak your idea, then tap Send. Tilly will suggest a way. You choose whether to try it.</p>}
        {p.recording !== "idle" ? <p role="status">{p.recording === "permission" ? "Allow microphone access to begin…" : p.recording === "recording" ? `Listening · ${p.seconds}s / 60s` : "Hearing your words…"}</p>
          : p.busy ? <p role="status">Tilly is considering your idea…</p>
          : p.caption ? <><small className={styles.bubblePhase}>{p.phase === "proposal" ? "Proposed · not yet tried" : p.phase === "outcome" ? "What actually happened" : "Tilly"}</small><p role="status">{p.caption}</p></> : p.enabled && <p>What shall we try?</p>}
        {p.error && <p role="alert" className={styles.bubbleError}>{p.error}</p>}
        {p.phase === "proposal" && p.risks.length > 0 && <details className={styles.heardWords}><summary>If it fails</summary>{p.risks.map((line, i) => <p key={i}>{line}</p>)}</details>}
        {p.canAct && p.recording === "idle" && !p.busy && <>{p.caution && <p className={styles.bubbleError}>This plan includes a promise or an incoming report. Check the full details before acting.</p>}<button className={styles.primary} disabled={p.disabled} onClick={p.caution ? p.onDetails : p.onAct}>{p.caution ? "Check the details" : "Try it · 1 turn"}</button></>}
        <div className={styles.bubbleActions}>
          {p.recording === "recording" ? <button className={styles.primary} onClick={p.onSend}>Send to Tilly</button>
            : p.recording === "idle" && !p.busy && <button onClick={p.onRecord} disabled={p.disabled}>{!p.enabled ? "Start talking" : p.phase === "proposal" ? "Change my idea" : "🎙 Talk to Tilly"}</button>}
          {(p.recording !== "idle" || p.busy) && <button onClick={p.onCancel}>Cancel</button>}
          {p.audio !== "idle" ? <button onClick={p.onStopAudio}>{p.audio === "loading" ? "Cancel voice" : "Stop voice"}</button> : p.caption && !p.busy && p.recording === "idle" && <button onClick={p.onListen}>Listen</button>}
          {p.enabled && p.phase !== "idea" && p.recording === "idle" && !p.busy && <button onClick={p.onDetails}>Full details</button>}
          {(p.phase === "idea" || p.error) && <button onClick={p.onWrite}>Write instead</button>}
        </div>
        {p.transcript && <details className={styles.heardWords}><summary>Your words</summary><p>{p.transcript}</p></details>}
        {!p.enabled && <p className={styles.bubblePrivacy}>Sending shares your audio, words and game context with OpenAI. Replies use an AI voice. The game keeps no raw recording.</p>}
      </div>
    </section> : <button className={styles.tillyBubbleButton} aria-label="Open Tilly’s speech bubble" onClick={p.onOpen}><Image src={ROOK_PORTRAIT} alt="" width={38} height={38} /><span>Talk with Tilly <span aria-hidden="true">✧</span></span></button>}
  </aside>;
}
