import { useId } from "react";
import { destinationName, type RoomConnection } from "./side-trip";
import type { travelFeedback } from "./travel-feedback";
import styles from "./journey.module.css";

type PassageRoute = RoomConnection & { feedback: ReturnType<typeof travelFeedback> };

export function PassageTravel({ routes, conflict, onTravel, onRecover }: {
  routes: PassageRoute[];
  conflict: boolean;
  onTravel: (destination: number) => void;
  onRecover: (destination: number) => void;
}) {
  const id = useId();
  if (!routes.length) return null;

  return <section className={styles.passageTravel} aria-label="Passage destinations">
    {routes.map(({ destination, feedback }) => {
      const label = destination === 4 ? "Leave for the surface" : `Go to ${destinationName(destination)}`;
      const reason = conflict ? "Reload the updated room before travelling." : feedback.blocked;
      const note = `${id}-${destination}`;
      const hasNote = Boolean(reason || feedback.opensDoor || feedback.brokenPromises.length);
      return <div key={destination} className={styles.travelRoute}>
        <button type="button" className={styles.primary} data-passage-destination={destination}
          disabled={Boolean(reason)} onClick={() => onTravel(destination)}
          aria-describedby={hasNote ? note : undefined}>{label}</button>
        {hasNote && <div id={note}>
          {reason ? <p className={styles.small}>{reason}</p> : <>
            {feedback.opensDoor && <p className={styles.small}>Open the passage, then go through. This takes two turns.</p>}
            {feedback.brokenPromises.length > 0 && <div className={styles.travelConsequence} role="note">
              <b>{feedback.brokenPromises.length === 1 ? "Leaving now breaks a promise" : "Leaving now breaks these promises"}</b>
              <ul>{feedback.brokenPromises.map((text, index) => <li key={index}>{text}</li>)}</ul>
            </div>}
          </>}
        </div>}
        {feedback.recovery && <div className={styles.travelRecovery}>
          <button type="button" disabled={conflict} onClick={() => onRecover(destination)} aria-describedby={`${note}-recovery`}>
            <span>{feedback.recovery.label}</span>
            <small>{feedback.recovery.chance}% chance · {feedback.recovery.turns} turns if completed</small>
          </button>
          <p id={`${note}-recovery`} className={styles.small}>{feedback.recovery.detail}</p>
        </div>}
      </div>;
    })}
  </section>;
}
