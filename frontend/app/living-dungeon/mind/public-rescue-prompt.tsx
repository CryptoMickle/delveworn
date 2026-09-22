import { RookWaiting } from "./rook-waiting";
import { publicRescueStage } from "./public-rescue";
import type { Run } from "./types";
import styles from "./decisions.module.css";

export function PublicRescuePrompt({ run, busy, blocked, feedback, onAsk, onStop }: { onStop?: () => void; run: Run; busy: boolean; blocked: string | null; feedback: string; onAsk: (text: string) => void }) {
  const next = publicRescueStage(run);
  if (!next) return null;
  return <section className={styles.planPrompt} aria-label="Plan a public rescue in two steps">
    <span className={styles.eyebrow}>ANOTHER APPROACH · A PUBLIC RESCUE</span>
    <h3>{next.stage ? `Step ${next.stage} of 2 · ${next.stage === 1 ? "Let someone see the rescue" : "Get that report through"}` : next.label}</h3>
    <p>{next.detail}</p>
    {next.prompt && <button disabled={busy || !!blocked} onClick={() => onAsk(next.prompt)}>{busy && onStop ? "Tilly is thinking…" : next.label}</button>}
    {busy && onStop && <RookWaiting onStop={onStop} />}
    {feedback && <p role="status">{feedback}</p>}
    {blocked && <small>{blocked}</small>}
    {next.prompt && <small>This asks the AI for one part of your goal. Nothing happens until you approve the plan.</small>}
  </section>;
}
