import { useState } from 'react';
import type { World } from './engine';
import type { JourneyMemory } from './journal-memory';
import { firstOpeningScene, openingHelp, openingInspection, openingResume } from './opening-story';
import styles from './journey.module.css';

export function OpeningMap({ world }: { world: World }) {
  if (!firstOpeningScene(world)) return null;
  return <details className={styles.openingDetail}>
    <summary>Milo’s map</summary>
    {openingInspection(world, 'milo').map(line => <p key={line}>{line}</p>)}
  </details>;
}

export function OpeningGuidance({ world }: { world: World }) {
  const help = openingHelp(world);
  if (!help) return null;
  return <section className={styles.guide} aria-label="Optional opening help">
    <h2>A second look, if you want one.</h2>
    <p>Inspecting and walking cost no turn. Sending an idea starts an attempt; you can change your mind before sending it.</p>
    <details className={styles.openingDetail}><summary>What can I notice?</summary>
      {help.observations.length ? help.observations.map(line => <p key={line}>{line}</p>) : <p>Look at the people, the exit and what is still here. The room keeps the changes you made.</p>}
    </details>
    <details className={styles.openingDetail}><summary>Help me think of an approach</summary>
      {help.possibilities.map(line => <p key={line}>{line}</p>)}
      <p>Change these ideas or try your own. Help never sends an action for you.</p>
    </details>
  </section>;
}

export function OpeningResume({ world, memory, onJournal }: { world: World; memory: JourneyMemory; onJournal: () => void }) {
  const resume = openingResume(world, memory);
  return <details className={styles.openingDetail} aria-label="Your test journey so far">
    <summary>Back in {resume.place}</summary>
    <p>Last important event: {resume.event}</p>
    <p>{resume.goal ? `Your saved goal: ${resume.goal}` : 'You have not saved a goal. You can set your own goal in the journal if you want Tilly to keep it in mind.'}</p>
    <button onClick={onJournal}>Open your journal</button>
  </details>;
}

export function OpeningGoal({ goal, disabled, onSave, onClear }: { goal: string | null; disabled: boolean; onSave: (goal: string) => void; onClear: () => void }) {
  const [draft, setDraft] = useState(goal ?? '');
  return <section className={styles.openingGoal} aria-label="Your chosen goal">
    <label htmlFor="opening-goal">Your goal</label>
    <input id="opening-goal" value={draft} maxLength={230} onChange={event => setDraft(event.target.value)} aria-describedby="opening-goal-help" placeholder="What do you want to achieve?" />
    <p id="opening-goal-help" className={styles.small}>Optional. Tilly keeps your words; you can change or clear them without spending a turn.</p>
    <button disabled={disabled || !draft.trim() || draft.trim() === goal} onClick={() => onSave(draft.trim())}>Save goal · no turn</button>
    {goal && <button disabled={disabled} onClick={onClear}>Clear goal · no turn</button>}
  </section>;
}
