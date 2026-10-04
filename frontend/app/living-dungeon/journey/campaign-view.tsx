import type { World } from './engine';
import type { JourneyMemory } from './journal-memory';
import { campaignGuidance, campaignResume, campaignEnding } from './campaign-story';
import styles from './journey.module.css';

export function CampaignGuidance({ world }: { world: World }) {
  const help = campaignGuidance(world);
  if (!help) return null;
  return <section className={styles.guide} aria-label="Optional journey help">
    <h2>A second look, if you want one.</h2>
    <p>Looking and walking cost no turn. Tell Tilly what you want to try; you do not need a special phrase.</p>
    <details className={styles.openingDetail}><summary>What can I notice?</summary>{help.observations.map(line => <p key={line}>{line}</p>)}</details>
    <details className={styles.openingDetail}><summary>Help me think of an approach</summary>{help.possibilities.map(line => <p key={line}>{line}</p>)}<p>Use these as a starting point, change them or try your own idea.</p></details>
  </section>;
}

export function CampaignResume({ world, memory, onJournal }: { world: World; memory: JourneyMemory; onJournal: () => void }) {
  const resume = campaignResume(world, memory);
  if (!resume) return null;
  return <details className={styles.openingDetail} aria-label="Your journey so far">
    <summary>Back in {resume.place}</summary>
    {resume.goal && <p>Your goal: {resume.goal}</p>}
    <p>{resume.event}</p>
    {resume.warnings.map(warning => <p key={warning}>{warning}</p>)}
    {resume.agreements.map(agreement => <p key={agreement}>{agreement}</p>)}
    <button onClick={onJournal}>Open your journal</button>
  </details>;
}

export function CampaignFinale({ world }: { world: World }) {
  const ending = campaignEnding(world);
  if (!ending) return null;
  return <section className={styles.openingDetail} aria-label="What you leave behind">
    <h2>{ending.title}</h2><p>{ending.introduction}</p>
    {ending.reaction && <p>{ending.reaction}</p>}
    {ending.facts.map(fact => <p key={fact}>{fact}</p>)}
  </section>;
}

/** Only committed knowledge is rendered; inspecting a title reveals no contents. */
export function CampaignKnowledge({ world, source }: { world: World; source?: string }) {
  const known = world.campaign?.knowledge.filter(fact => !source || fact.source === source) ?? [];
  if (!known.length) return null;
  return <section className={styles.openingDetail} aria-label={source ? 'What you learned' : 'What you have learned'} aria-live={source ? 'polite' : undefined}>
    <h3>{source ? 'What you learned' : 'What you have learned'}</h3>
    {known.map(fact => <div key={fact.fact}><p>{fact.text}</p>{!source && <small>Source: {world.things.find(t => t.id === fact.source)?.name ?? fact.source} · turn {fact.turn}</small>}</div>)}
  </section>;
}
