import { worldText } from "./identities";
import type { Preview, Run } from "./types";
import styles from "./resource-preview.module.css";

/** Explain the engine's forecast; do not present an unfinished plan as a safe outcome. */
export function ResourcePreview({ run, preview, compact = false, rescueEvidenceShown = false }: { run: Run; preview: Preview; compact?: boolean; rescueEvidenceShown?: boolean }) {
  if (!preview.legal) return null;
  const partial = preview.steps.some(step => step.interruption);
  const health = run.player.hp - preview.healthCost;
  const energy = run.relic.energy - preview.energyCost;
  const energyChanges = preview.steps.flatMap((step, index) => step.energyChanges?.map(change => ({ description: change.description, change: change.amount, index })) ?? []);
  const reactions = preview.steps.flatMap(step => step.reactions ?? []);
  if (compact) return <section className={`${styles.resources} ${styles.compact}`} aria-label="What this plan means for you">
    <p className={styles.caption}>{partial ? "NOW → AT THE INTERRUPTION" : "NOW → AFTER THIS PLAN"}</p>
    <div className={styles.totals}>
      <div data-testid="plan-health"><span>Your health</span><b>{run.player.hp} → {health}<small> / {run.player.maxHp}</small></b><span>{preview.healthCost > 0 ? `Lose ${preview.healthCost} health` : preview.healthCost < 0 ? `Recover ${-preview.healthCost} health` : preview.potionCost > 0 ? "Health unchanged overall" : "No health lost"}{partial ? " before stopping" : ""}</span></div>
      <div data-testid="plan-energy"><span>Tilly’s energy</span><b>{run.relic.energy} → {energy}</b><span>{preview.energyCost > 0 ? `Spend ${preview.energyCost} · ${energy} left` : preview.energyCost < 0 ? `Gain ${-preview.energyCost} overall` : "Unchanged overall"}</span></div>
    </div>
    {preview.targets?.length ? <p className={styles.effect}>{preview.targets.map(target => `${target.name}: ${target.freed ? "goes free" : `${target.before} → ${target.after} health${target.after === 0 ? " · defeated" : ""}`}`).join(". ")}</p> : null}
    {preview.potionCost > 0 && <p className={styles.effect}>Uses {preview.potionCost} {preview.potionCost === 1 ? "potion" : "potions"}. You will have {run.player.potions - preview.potionCost} left. Drinking takes a turn; the health total includes any damage taken in response.</p>}
    {!rescueEvidenceShown && <p className={styles.meaning}>{preview.reports?.length ? `Reaches the dungeon: ${preview.reports.join(", ")}.` : "No report delivered during this plan. Witnesses may report later."}</p>}
    <details className={styles.recovery}><summary>Why these costs? Health, energy and reactions</summary>
      {rescueEvidenceShown && <p>{preview.reports?.length ? `All reports delivered in this plan: ${preview.reports.join(", ")}.` : "No report delivered during this plan."}</p>}
      {energyChanges.length > 0 && <ul className={styles.changes} aria-label="Energy changes by action">{energyChanges.map((step, i) => <li key={`${step.index}-${i}`}><span>{step.description}</span><b>{step.change < 0 ? "−" : "+"}{Math.abs(step.change)} energy</b></li>)}</ul>}
      {reactions.map((line, i) => <p key={i}>{worldText(line)}</p>)}
      <p>Health is how much damage you can survive. At 0, you fall. Tilly uses energy for distractions, protection and Storm. Walking and sword attacks use no energy.</p>
      <p>Entering the next room restores up to 6 health and 8 energy, capped at {run.player.maxHp} health and 20 energy. A potion restores up to 16 health.</p>
    </details>
  </section>;
  return <section className={`${styles.resources} ${compact ? styles.compact : ""}`} aria-label="What this plan means for you">
    {preview.targets?.length ? <div className={styles.card}><b>Your plan changes the room</b>{preview.targets.map(target => <p key={target.id}>{target.name}: {target.freed ? "goes free" : `${target.before} → ${target.after} health${target.after === 0 ? " · defeated" : ""}`}</p>)}</div> : null}
    <p className={styles.caption}>{partial ? "NOW → AT THE INTERRUPTION" : "NOW → AFTER THIS PLAN"}</p>
    <div className={styles.card} data-testid="plan-health">
      <div className={styles.heading}><b>Your health</b><span aria-label={`${run.player.hp} of ${run.player.maxHp} now; ${health} of ${run.player.maxHp} in this forecast`}>{run.player.hp} → <strong>{health}</strong><small> / {run.player.maxHp}</small></span></div>
      <p className={styles.effect}>{partial ? `The forecast reaches ${health} health before stopping.` : preview.healthCost > 0 ? `You finish with ${preview.healthCost} less health.` : preview.healthCost < 0 ? `You finish with ${-preview.healthCost} more health.` : health === run.player.maxHp ? "You finish at full health." : "You finish with the same health you have now."}</p>
      {!compact && <p className={styles.meaning}>Health is how much damage you can survive. At 0, you fall.</p>}
    </div>
    <div className={styles.card} data-testid="plan-energy">
      <div className={styles.heading}><b>Tilly’s energy</b><span aria-label={`${run.relic.energy} now; ${energy} in this forecast`}>{run.relic.energy} → <strong>{energy}</strong></span></div>
      <p className={styles.effect}>{preview.energyCost > 0 ? `${preview.energyCost} energy spent overall. ${energy} left for other abilities.` : preview.energyCost < 0 ? `${-preview.energyCost} more energy overall. ${energy} available afterward.` : `You finish with ${energy} energy, the same amount as now.`}</p>
      {energyChanges.length > 0 && <ul className={styles.changes} aria-label="Energy changes by action">{energyChanges.map((step, i) => <li key={`${step.index}-${i}`}><span>{step.description}</span><b>{step.change < 0 ? "−" : "+"}{Math.abs(step.change)} energy</b></li>)}</ul>}
      {!compact && <p className={styles.meaning}>Tilly uses energy for distractions, protection and Storm. Walking and sword attacks use no energy.</p>}
    </div>
    {reactions.length > 0 && <details><summary>What happens in response?</summary>{reactions.map((line, i) => <p key={i}>{worldText(line)}</p>)}</details>}
    <p className={styles.meaning}>{preview.reports?.length ? `Reaches the dungeon during this plan: ${preview.reports.join(", ")}.` : "No report reaches the dungeon during this preview. Witnesses may still report later."}</p>
    {preview.potionCost > 0 && <p className={styles.effect}>Uses {preview.potionCost} {preview.potionCost === 1 ? "potion" : "potions"}. You will have {run.player.potions - preview.potionCost} left. Drinking takes a turn; the health total includes any damage taken in response.</p>}
    <details className={styles.recovery}><summary>{compact ? "About health, energy and recovery" : "How do I recover health and energy?"}</summary>{compact && <><p>Health is how much damage you can survive. At 0, you fall.</p><p>Tilly uses energy for distractions, protection and Storm. Walking and sword attacks use no energy.</p></>}<p>In your expedition, entering the next room restores up to 6 health and 8 energy, capped at {run.player.maxHp} health and 20 energy. A potion restores up to 16 health.</p></details>
  </section>;
}
