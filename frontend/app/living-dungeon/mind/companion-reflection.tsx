import { RookWaiting } from "./rook-waiting";
import { useState } from "react";
import { PRINCIPLES } from "./catalogue";
import { companionMemory, REFLECT_PROMPT, REMEMBERED_PLAN_PROMPT } from "./companion-memory";
import type { MindReply, MindRequest } from "./ai-contract";
import type { PrincipleId, Run, Scope } from "./types";
import styles from "./decisions.module.css";

export type ReflectionProposal = { teaching: NonNullable<MindReply["teaching"]>; line: string; requestId: string };
const SCOPES: Record<Scope, string> = { always: "Every time", "innocent-at-risk": "When an innocent is in danger", "no-one-else-hurt": "When no one else is harmed", "suspicious-offer": "When an offer seems too easy" };

export function CompanionReflection({ run, busy, blocked, feedback, proposal, onAsk, onConfirm, onDismiss, onStop }: {
  run: Run; busy: boolean; blocked: string | null; feedback: string; proposal: ReflectionProposal | null;
  onAsk: (task: MindRequest["task"], text: string) => void;
  onStop?: () => void;
  onConfirm: (principle: PrincipleId, scope: Scope) => void; onDismiss: () => void;
}) {
  const memory = companionMemory(run);
  if (!memory.lastRescue || run.activePlan || run.status !== "playing" || run.relic.pendingChoice || run.relic.misunderstanding) return null;
  const previousRoom = memory.lastRescue.chamber < run.room.index + 1;
  return <section className={styles.reflection} aria-label="What Tilly makes of your choices">
    <span className={styles.eyebrow}>YOU AND TILLY</span><h3>{previousRoom ? "What did our last rescue mean?" : "What did that mean to you?"}</h3>
    <p>{previousRoom ? "Ask Tilly how she interpreted our last rescue. You can confirm or correct the lesson before using it again." : "Tilly saw what you did. She still needs to understand why. Let her suggest a lesson, then correct it in your own way."}</p>
    {memory.confirmedRules.length > 0 && <details><summary>Rules you have confirmed</summary><ul>{memory.confirmedRules.map(rule => <li key={rule.id}><b>{rule.title}</b><br />{SCOPES[rule.scope]}{rule.evidence.length > 1 && " · Updated together"}</li>)}</ul></details>}
    {proposal ? <ReflectionReview key={proposal.requestId} proposal={proposal} onConfirm={onConfirm} onDismiss={onDismiss} /> : <>
      <button disabled={busy || !!blocked} onClick={() => onAsk("reflect", REFLECT_PROMPT)}>{busy && onStop ? "Tilly is thinking…" : "Ask Tilly what she learned"}</button>
    </>}
    {busy && onStop && <RookWaiting onStop={onStop} />}
    {feedback && !proposal && <p role="status">{feedback}</p>}
    {blocked && <p role="status">{blocked}</p>}
    <small>Asking sends this expedition’s actions and private lessons to OpenAI. Only the rule you confirm is saved; Tilly’s proposed interpretation is not a fact about you.</small>
  </section>;
}

/** A current-room request stays with decisions, separate from reviewing old memories. */
export function CompanionPlanPrompt({ run, busy, blocked, feedback, onAsk, onStop }: { onStop?: () => void; run: Run; busy: boolean; blocked: string | null; feedback: string; onAsk: (text: string) => void }) {
  const memory = companionMemory(run);
  if (!memory.lastRescue || memory.lastRescue.chamber >= run.room.index + 1 || run.room.solved || run.status !== "playing" || run.relic.pendingChoice || run.relic.misunderstanding) return null;
  return <section className={styles.planPrompt} aria-label="Plan with Tilly’s experience">
    <button disabled={busy || !!blocked} onClick={() => onAsk(REMEMBERED_PLAN_PROMPT)}>{busy && onStop ? "Tilly is thinking…" : "Ask Tilly to use our lessons here →"}</button>
    {busy && onStop && <RookWaiting onStop={onStop} />}
    <small>AI uses this room’s goal, your past actions and confirmed rules. Sent to OpenAI when you ask. You review the plan before acting.</small>
    {feedback && <p role="status">{feedback}</p>}
    {blocked && <p role="status">{blocked}</p>}
  </section>;
}

function ReflectionReview({ proposal, onConfirm, onDismiss }: { proposal: ReflectionProposal; onConfirm: (principle: PrincipleId, scope: Scope) => void; onDismiss: () => void }) {
  const [principle, setPrinciple] = useState(proposal.teaching.principle);
  const [scope, setScope] = useState(proposal.teaching.scope);
  const changed = principle !== proposal.teaching.principle || scope !== proposal.teaching.scope;
  return <div className={styles.reflectionReview}>
    <span className={styles.eyebrow}>TILLY’S INTERPRETATION · NOT YET SAVED</span><blockquote>“{proposal.line}”</blockquote>
    <p>Does that match your intention? Change either part before you confirm.</p>
    <label>What I meant<select aria-label="What I meant" value={principle} onChange={event => { const id = event.target.value as PrincipleId; setPrinciple(id); setScope(PRINCIPLES[id].scope); }}>{Object.entries(PRINCIPLES).map(([id, entry]) => <option key={id} value={id}>{entry.title}</option>)}</select></label>
    <label>When this applies<select aria-label="When this lesson applies" value={scope} onChange={event => setScope(event.target.value as Scope)}>{Object.entries(SCOPES).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>
    <p><b>Tilly will remember:</b> {PRINCIPLES[principle].interpretation} Applies: {SCOPES[scope].toLowerCase()}.</p>
    <button onClick={() => onConfirm(principle, scope)}>{changed ? "Remember my correction →" : "Yes. Remember that lesson →"}</button><button onClick={onDismiss}>Not a lesson. Let’s continue.</button>
  </div>;
}
