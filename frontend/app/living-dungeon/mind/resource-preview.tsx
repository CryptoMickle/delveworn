import type { Preview, Run } from "./types";
import styles from "./resource-preview.module.css";

/** Explain the engine's forecast; do not present an unfinished plan as a safe outcome. */
export function ResourcePreview({ run, preview }: { run: Run; preview: Preview }) {
  if (!preview.legal) return null;
  const partial = preview.steps.some(step => step.interruption);
  const health = run.player.hp - preview.healthCost;
  const energy = run.relic.energy - preview.energyCost;
  const energyChanges = preview.steps.flatMap((step, index) => {
    const before = index ? preview.steps[index - 1].energy : run.relic.energy;
    return step.energy === before ? [] : [{ description: step.description, change: step.energy - before, index }];
  });
  return <section className={styles.resources} aria-label="What this plan means for you">
    <p className={styles.caption}>{partial ? "NOW → AT THE INTERRUPTION" : "NOW → AFTER THIS PLAN"}</p>
    <div className={styles.card} data-testid="plan-health">
      <div className={styles.heading}><b>Your health</b><span aria-label={`${run.player.hp} of ${run.player.maxHp} now; ${health} of ${run.player.maxHp} in this forecast`}>{run.player.hp} → <strong>{health}</strong><small> / {run.player.maxHp}</small></span></div>
      <p className={styles.effect}>{partial ? `The forecast reaches ${health} health before stopping.` : preview.healthCost > 0 ? `You finish with ${preview.healthCost} less health.` : preview.healthCost < 0 ? `You finish with ${-preview.healthCost} more health.` : health === run.player.maxHp ? "You finish at full health." : "You finish with the same health you have now."}</p>
      <p className={styles.meaning}>Health is how much damage you can survive. At 0, you fall.</p>
    </div>
    <div className={styles.card} data-testid="plan-energy">
      <div className={styles.heading}><b>Rook’s energy</b><span aria-label={`${run.relic.energy} now; ${energy} in this forecast`}>{run.relic.energy} → <strong>{energy}</strong></span></div>
      <p className={styles.effect}>{preview.energyCost > 0 ? `${preview.energyCost} energy spent overall. ${energy} left for other abilities.` : preview.energyCost < 0 ? `${-preview.energyCost} more energy overall. ${energy} available afterward.` : `You finish with ${energy} energy, the same amount as now.`}</p>
      {energyChanges.length > 0 && <ul className={styles.changes} aria-label="Energy changes by action">{energyChanges.map(step => <li key={step.index}><span>{step.description}</span><b>{step.change < 0 ? "−" : "+"}{Math.abs(step.change)} energy</b></li>)}</ul>}
      <p className={styles.meaning}>Rook uses energy for distractions, protection and Storm. Walking and sword attacks use no energy.</p>
    </div>
    {preview.potionCost > 0 && <p className={styles.effect}>Uses {preview.potionCost} {preview.potionCost === 1 ? "potion" : "potions"}. You will have {run.player.potions - preview.potionCost} left.</p>}
    <details className={styles.recovery}><summary>How do I recover health and energy?</summary><p>In your expedition, entering the next room restores up to 6 health and 8 energy, capped at {run.player.maxHp} health and 20 energy. A potion restores up to 16 health.</p></details>
  </section>;
}
