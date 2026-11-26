import { useId, useMemo, type ReactNode } from "react";
import { actionsForThing, type QuickAction } from "./quick-actions";
import type { World } from "./engine";
import styles from "./campaign-actions.module.css";

export function CampaignStatus({
  goal, onWrite, onStop, pending, receipt, onEnding, combat, reaction,
}: {
  goal: string;
  onWrite: () => void;
  onStop: () => void;
  pending: boolean;
  receipt?: string;
  reaction?: string;
  onEnding?: () => void;
  combat?: ReactNode;
}) {
  const titleId = useId();
  return (
    <section className={styles.status} data-campaign-status aria-labelledby={titleId}>
      <h2 id={titleId}>{onEnding ? "Your ending" : "In this room"}</h2>
      <p>{goal}</p>
      {combat}
      {(receipt || reaction) && <div className={styles.receipt} role="status">
        {receipt && <p>{receipt}</p>}
        {reaction && <p className={styles.reaction}>{reaction}</p>}
      </div>}
      {onEnding && <button type="button" onClick={onEnding}>Read your ending</button>}
      {pending && <div className={styles.pending}>
        <button type="button" onClick={onWrite}>View pending idea</button>
        <button type="button" onClick={onStop}>Stop waiting</button>
      </div>}
    </section>
  );
}

export function InspectedActions({ world, thingId, onAction, disabled, title = "Interact", children }: {
  world: World;
  thingId: string;
  title?: string;
  children?: ReactNode;
  onAction: (action: QuickAction) => void;
  disabled: boolean;
}) {
  const titleId = useId();
  const combat = title === "Combat moves";
  const actions = useMemo(() => actionsForThing(world, thingId), [world, thingId]);
  if (!actions.length) return null;

  return (
    <section className={styles.inspectedActions} data-combat-moves={combat || undefined} aria-labelledby={titleId}>
      <h4 id={titleId}>{title}</h4>
      {children}
      <div className={styles.choices}>
        {actions.map(action => (
          <button key={action.id} type="button" data-quick-action={action.id} disabled={disabled} onClick={() => onAction(action)}>
            <span>{action.label}</span>
            {action.consequence && <small>{action.consequence}</small>}
            {action.chance < 100 && <small className={styles.risk}>{action.chance}% chance of success</small>}
          </button>
        ))}
      </div>
    </section>
  );
}
