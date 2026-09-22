import { worldText } from "./identities";
import { describeOperation } from "./planning";
import { ResourcePreview } from "./resource-preview";
import { RescuePreviewPanel } from "./rescue-preview-panel";
import type { Operation, Plan, Preview, Run } from "./types";
import styles from "./mind.module.css";

/** Group only consecutive waiting in the view. The approved plan keeps every turn. */
function reviewSteps(plan: Plan) {
  const groups: { step: Operation; start: number; count: number }[] = [];
  (plan.intentions ?? plan.steps).forEach((step, start) => {
    if (!plan.intentions && step.verb === "MOVE") return;
    const last = groups.at(-1);
    if (step.verb === "WAIT" && last?.step.verb === "WAIT" && last.start + last.count === start) last.count++;
    else groups.push({ step, start, count: 1 });
  });
  return groups;
}

export function PlanReview({ run, plan, preview, aiLine, turns, onChange, onExecute, onDismiss }: {
  run: Run; plan: Plan; preview: Preview; aiLine: string; turns: number;
  onChange: (operations: Operation[]) => void; onExecute: () => void; onDismiss: () => void;
}) {
  const steps = reviewSteps(plan);
  return <div className={styles.planCard} id="mind-current-plan" tabIndex={-1} data-testid="current-plan">
    <p className={styles.eyebrow}>REVIEW · NOTHING HAS HAPPENED YET</p>
    <h3>{plan.name === "A Possible Future" ? "Your next move" : plan.name}</h3>
    {aiLine && <div className={styles.consequence}><span className={styles.eyebrow}>TILLY’S AI PROPOSAL</span><p>{worldText(aiLine)}</p></div>}
    <p>{turns} {turns === 1 ? "turn" : "turns"}, including walking.</p>
    {(!preview.rescue || !preview.legal || preview.steps.some(step => step.interruption)) && <p className={preview.legal ? styles.consequence : styles.warning}>{worldText(preview.legal ? preview.outcome === "The missing memory is recovered." ? "The missing record is recovered." : preview.outcome : preview.reason ?? "")}</p>}
    <ol className={styles.planSteps} aria-label="Planned actions">{steps.map(({ step, start, count }) => <li key={start}>
      <span>{count > 1 ? `Wait ${count} turns` : describeOperation(run, step)}</span>
      <button aria-label={count > 1 ? `Remove waiting (${count} turns)` : `Remove step ${start + 1}`} onClick={() => onChange((plan.intentions ?? plan.steps).filter((_, index) => index < start || index >= start + count))}>×</button>
    </li>)}</ol>
    <ResourcePreview run={run} preview={preview} compact rescueEvidenceShown={!!preview.rescue} />
    {preview.legal && preview.rescue && <RescuePreviewPanel evidence={preview.rescue} />}
    {preview.observations.length > 0 && (preview.rescue ? <details className={styles.why}><summary>Witnesses across all planned actions</summary><p>{preview.observations.join(", ")}</p></details> : <p className={styles.audience}><span>MAY SEE YOUR ACTIONS</span>{preview.observations.join(", ")}</p>)}
    {preview.complications.length > 0 && <details className={styles.why}><summary>Possible consequence · {preview.complications.length}</summary>{preview.complications.map(c => <p key={c}>{worldText(c)}</p>)}</details>}
    <div className={styles.buttonRow}><button className={styles.primary} disabled={!preview.legal} onClick={onExecute}>Execute the plan →</button><button onClick={onDismiss}>Change</button></div>
    <details className={styles.why}><summary>Every turn · movement and actions</summary><ol>{plan.steps.map((step, i) => <li key={i}>{describeOperation(run, step)}</li>)}</ol></details>
  </div>;
}
