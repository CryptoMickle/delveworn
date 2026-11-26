import { useEffect, useId, useRef } from "react";
import type { QuickAction } from "./quick-actions";
import styles from "./campaign-actions.module.css";

export function CampaignActions({
  goal, actions, onAction, disabled, onWrite, onStop, pending, receipt, onEnding,
}: {
  goal: string;
  actions: QuickAction[];
  onAction: (action: QuickAction) => boolean;
  disabled: boolean;
  onWrite: () => void;
  onStop: () => void;
  pending: boolean;
  receipt?: string;
  onEnding?: () => void;
}) {
  const titleId = useId();
  const primary = useRef<HTMLButtonElement>(null);
  const focusNext = useRef(false);
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    primary.current?.focus();
  }, [actions, onEnding]);
  return (
    <section data-campaign-actions className={styles.moves} aria-labelledby={titleId}>
      <h2 id={titleId}>{onEnding ? "The journey ends here" : "Your next move"}</h2>
      <p>{goal}</p>
      {onEnding ? <button type="button" className={styles.lead} ref={primary} onClick={onEnding}>Read your ending</button>
        : <div className={styles.choices}>
          {actions.map((action, index) => (
            <button key={action.id} type="button" ref={index === 0 ? primary : undefined} data-quick-action={action.id} className={index === 0 ? styles.lead : styles.choice} disabled={disabled} onClick={event => { focusNext.current = onAction(action) && event.detail === 0; }}>
              <span>{action.label}</span>
              {action.chance < 100 && <small>{action.chance}% success</small>}
            </button>
          ))}
        </div>}
      {receipt && <p className={styles.receipt} role="status">{receipt}</p>}
      {!onEnding && <div className={styles.secondary}>
        <button type="button" ref={!actions.length ? primary : undefined} onClick={onWrite}>{pending ? "View pending idea" : "Try your own idea"}</button>
        {pending && <button type="button" onClick={onStop}>Stop waiting</button>}
      </div>}
    </section>
  );
}
