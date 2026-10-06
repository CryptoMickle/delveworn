import type { Effect, Proposal, World } from "./engine";

/** Request metadata only. Never persist this alongside an engine Proposal. */
export const MAX_QUEUED_ACTIONS = 4;
export const MAX_PLANNED_ACTION_LENGTH = 1000;

export type CompoundPlan = { firstAction: string; queuedActions: string[] };
export type CompoundPlanResult =
  | { proposal: unknown; plan?: CompoundPlan; issue?: never }
  | { proposal: unknown; plan?: never; issue: string };

const actionText = (value: unknown): value is string => typeof value === "string"
  && value.trim().length >= 2 && value.length <= MAX_PLANNED_ACTION_LENGTH
  && !/[<>\u0000-\u001f]/.test(value);

/** Read a model's semantic plan; punctuation is never used to split player text.
 * Entirely absent metadata is the historical single-proposal response format. */
export function readCompoundPlan(value: unknown, sequenceContinuation = false, planningEnabled = true): CompoundPlanResult {
  if (!planningEnabled) return { proposal: value };
  if (!value || typeof value !== "object" || Array.isArray(value)) return { proposal: value };
  const record = value as Record<string, unknown>;
  if (!("firstAction" in record) && !("queuedActions" in record)) return { proposal: value };
  const { firstAction, queuedActions, ...proposal } = record;
  if (!actionText(firstAction)) return { proposal, issue: "compound-plan:first-action" };
  if (!Array.isArray(queuedActions) || queuedActions.length > MAX_QUEUED_ACTIONS
    || !queuedActions.every(actionText)) return { proposal, issue: "compound-plan:queued-actions" };
  if (sequenceContinuation && queuedActions.length) return { proposal, issue: "compound-plan:continuation" };
  return { proposal, plan: { firstAction: firstAction.trim(), queuedActions: queuedActions.map(action => action.trim()) } };
}

export function sameCompoundPlan(a: CompoundPlan | undefined, b: CompoundPlan | undefined): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

const normalized = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'");
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Source fidelity for the current action, where consent and method matter now.
 * Queued intentions may clarify a pronoun using its explicit source antecedent. */
export function compoundPlanSourceIssue(text: string, plan: CompoundPlan | undefined): string {
  if (!plan) return "";
  const normalizeSource = (value: string) => normalized(value).replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  const original = normalizeSource(text), first = normalizeSource(plan.firstAction);
  const start = original.indexOf(first);
  if (start < 0) return "compound-plan:first-action-source";
  if (plan.queuedActions.length && original === first) return "compound-plan:duplicated-source";
  const condition = /\b(?:if|unless|provided that|on condition that)\b/;
  const allIntents = normalizeSource([plan.firstAction, ...plan.queuedActions].join(" "));
  const conditionCount = (value: string) => [...value.matchAll(/\b(?:if|unless|provided that|on condition that)\b/g)].length;
  if (conditionCount(original) > conditionCount(allIntents)) return "compound-plan:condition-omitted";
  // Explicit negative restrictions must survive in retained request metadata.
  // This lexical guard detects omissions, not equivalent meanings or scope.
  const negativeCount = (value: string) => [...value.matchAll(/\b(?:do not|don't|never|without)\b/g)].length;
  if (negativeCount(original) > negativeCount(allIntents)) return "compound-plan:negation-omitted";
  const before = original.slice(0, start), after = original.slice(start + first.length);
  if (!condition.test(first) && (condition.test(before)
    || /^\s+(?:(?:only|but only)\s+)?(?:if|unless|provided that|on condition that)\b/.test(after)))
    return "compound-plan:first-condition-omitted";
  if (!/\bwithout\b/.test(first) && (/^\s+without\b/.test(after)
    || /^without\b[^,;.!?]+,\s*$/.test(before)))
    return "compound-plan:first-negation-omitted";
  return "";
}

/** A narrow guard against executing a clearly queued mechanic early. This is
 * not a general intent classifier and never manufactures effects from text. */
export function compoundProposalIssue(world: World, proposal: Proposal, plan: CompoundPlan | undefined): string {
  if (!plan?.queuedActions.length || proposal.status !== "ready") return "";
  const first = normalized(plan.firstAction);
  const queued = plan.queuedActions.map(normalized);
  const goals: { requested: (text: string) => boolean; effect: (effect: Effect) => boolean }[] = [
    { requested: text => /\b(?:exit|escape|travel|leave (?:the|this|with)|go (?:through|to|into)|walk (?:through|to|into)|enter|return to)\b/.test(text), effect: e => e.kind === "travel" },
    { requested: text => /\b(?:open|close)\s+(?:(?:the|this|exit|onward|final)\s+)*(?:gate|door)\b/.test(text), effect: e => e.kind === "tag" && e.tag === "open" || e.kind === "operate" && e.tag === "open" },
    { requested: text => /\b(?:sheathe|put away) (?:my|the) sword\b/.test(text), effect: e => e.kind === "sword" && e.name === "sheathe" },
    { requested: text => /\b(?:draw|unsheathe) (?:my|the) sword\b/.test(text), effect: e => e.kind === "sword" && e.name === "draw" },
  ];
  for (const person of ["milo", "thud"]) goals.push({
    requested: text => new RegExp(`\\b(?:free|release|unlock|unshackle)\\s+(?:${person}|(?:his|the)\\s+(?:chain|shackle|clasp))\\b`).test(text),
    effect: e => e.target === person && (e.kind === "unshackle" || (e.kind === "tag" || e.kind === "operate") && e.tag === "bound" && !e.enabled),
  });
  for (const item of world.things.filter(t => t.kind === "object")) {
    const aliases = [item.name, item.id.replaceAll("-", " "), ...(item.id === "key" ? ["key"] : [])].map(normalized);
    goals.push({ requested: text => /\b(?:take|collect|pick up|give|return|hand|borrow|lend|loan|offer)\b/.test(text)
      && aliases.some(name => new RegExp(`\\b${escaped(name)}\\b`).test(text)), effect: e => e.kind === "move" && e.target === item.id });
  }
  if (goals.some(goal => queued.some(goal.requested) && !goal.requested(first) && proposal.effects.some(goal.effect)))
    return "The current proposal executes a dormant queued action. Keep only firstAction in the current effects and preserve the future intents in queuedActions; they are interpreted after the actual result.";
  return "";
}

export const compoundPlanSchema = {
  firstAction: { type: "string", minLength: 2, maxLength: MAX_PLANNED_ACTION_LENGTH,
    description: "Copy a verbatim span of the player's request for the first independently requested action, including its actor, method, material, recipient and conditions. For a single action, copy the whole intent." },
  queuedActions: { type: "array", maxItems: MAX_QUEUED_ACTIONS,
    items: { type: "string", minLength: 2, maxLength: MAX_PLANNED_ACTION_LENGTH },
    description: "Remaining explicitly requested action intents in the player's order. Future text only: do not resolve state, predict success, choose substitutes or add preparations." },
};

export function compoundPlanInstructions(sequenceContinuation: boolean): string {
  if (sequenceContinuation) return `
This request is one queued action, sent after the preceding action actually resolved. Interpret this current intent against the CURRENT world and actual history. Return firstAction copying this entire current intent verbatim and queuedActions: []. Do not split, rebuild or resume any earlier plan from conversation or memory. A missing choice still needs clarify; a changed situation may prevent the attempt. No earlier plan grants resources, consent or success.
`;
  return `
Plan the player's explicit action request semantically before interpreting it. Return firstAction for the FIRST independently requested action and queuedActions for the remaining intents, in exactly the player's order. Copy firstAction as a verbatim span of playerAttempt, preserving its explicit method and ALL attached conditions; do not paraphrase current consent or infer acceptance. Only firstAction is interpreted into status, effects, agreements and risk NOW. Those proposal fields and understanding describe this first action only. Later intents are dormant text: never check their current feasibility, simulate them, grant their consent, include their effects, or claim they succeeded. Each will be interpreted again against actual outcomes and reactions after the previous action. An impossible future step does not prevent a currently valid first action. A clarification or counteroffer for the first action may keep the remaining intents dormant; it authorizes no continuation.
For 'take Gary’s key, free Milo and exit with Milo', firstAction is 'Take Gary’s key'; queuedActions is ['Free Milo with Gary’s key', 'Exit with Milo']. Preserve explicit actors, tools, materials, recipients, negations, return obligations, and conditions in the appropriate intent. Resolve a pronoun to an explicitly named antecedent only to keep an intent understandable later; do not select a future item id or substitute a different method. 'Borrow the key so I can free Milo' requests a loan, with a purpose, and has queuedActions: []; it does not request the rescue yet. Never insert gate opening, collecting, accepted promises, confirmations or other unrequested actions merely to make a future intent feasible. Do not turn a question, quoted speech, hypothetical, purpose, or advice into an action queue. A correction, replacement, 'instead' or changed mind overrides the earlier intent; do not queue the cancelled actions.
A trailing global restriction is a constraint, not another action. Preserve it verbatim in each applicable dormant intent and obey it in the current proposal. For "Take Gary's key, unlock Milo with it, and leave this room with Milo. Do not attack anyone.", firstAction="Take Gary's key"; queuedActions=["Unlock Milo with Gary's key. Do not attack anyone.", "Leave this room with Milo. Do not attack anyone."]. firstAction remains a verbatim source span; only its action executes now.
Punctuation and 'and' alone do not define action boundaries. One conversation such as 'ask Gary about the key and Milo' stays one action. One creative operation such as 'wrap the cloth round the bell and tie it with the cord' stays one action and preserves its materials. A bargain's requested payment, accepted terms, reply and handover can remain one coherent exchange; direct material gathering, approach and an integrated creative operation stay together under the existing rules. Separate independently requested goals such as taking the key, freeing Milo, returning the key, asking Gary to open the gate and then travelling. The engine's existing integration rules still determine the effects inside each current operation.
At most five independently requested actions fit (firstAction plus four queuedActions). If the player asks for more, return clarify with no effects/agreements and queuedActions: [], asking which actions to begin with; never silently truncate the plan. For a single action or free advice, queuedActions: [] and firstAction preserves the whole intent. Never refuse a supported composite request by telling the player to send only one action or requiring separate manual requests: the visible queue handles the ordered attempts.
`;
}
