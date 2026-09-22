import { PRINCIPLES } from "./catalogue";
import { rescueMemory } from "./decisions";
import { worldText } from "./identities";
import type { Run } from "./types";

/** Observations and confirmed rules are separate: an action does not prove a motive. */
export function companionMemory(run: Run) {
  const rescue = rescueMemory(run);
  const byId = new Map(run.facts.map(fact => [fact.id, fact]));
  const evidence = (ids: string[]) => ids.slice(-3).flatMap(id => {
    const fact = byId.get(id);
    return fact ? [{ id, chamber: fact.room + 1, text: worldText(fact.text) }] : [];
  });
  const confirmed = (ids: string[]) => ids.some(id => ["teaching", "correction"].includes(byId.get(id)?.kind ?? ""));
  return {
    lastRescue: rescue ? { factId: rescue.rescue.id, chamber: rescue.rescue.room + 1, summary: rescue.summary } : null,
    observedEvents: run.facts.filter(fact => !fact.private && fact.room >= run.room.index - 2 && fact.operation && !["MOVE", "WAIT", "OBSERVE"].includes(fact.operation.verb)).slice(-18).map(fact => ({
      id: fact.id, chamber: fact.room + 1, turn: fact.tick, action: fact.operation!.verb, text: worldText(fact.text),
    })),
    confirmedRules: run.relic.principles.filter(p => confirmed([...p.examples, ...p.corrections])).map(principle => ({
      id: principle.id, title: PRINCIPLES[principle.id].title, scope: principle.scope,
      // Tilly may have overgeneralised a rule. Keep that distinct from player confirmation.
      interpretation: principle.interpretation,
      needsCorrection: run.relic.misunderstanding && (!run.relic.mistakenPrinciple || run.relic.mistakenPrinciple === principle.id),
      evidence: evidence([...principle.examples, ...principle.corrections]),
    })),
    inferredRules: run.relic.principles.filter(p => !confirmed([...p.examples, ...p.corrections])).map(p => ({ id: p.id, scope: p.scope, interpretation: p.interpretation, evidence: evidence(p.examples) })),
    recentCorrections: run.facts.filter(fact => fact.kind === "correction" && fact.private).slice(-6).map(fact => ({ id: fact.id, chamber: fact.room + 1, text: worldText(fact.text) })),
  };
}

export const REFLECT_PROMPT = "Look at our actual latest rescue. What do you think mattered to me? Propose one tentative lesson and its scope for me to confirm or correct. An action alone does not prove my motive.";
export const REMEMBERED_PLAN_PROMPT = "Help me complete this room's stated goal. Use our actual past experience and my confirmed rules, including my latest corrections. Adapt to this room instead of copying the old route. Briefly say which lesson affects your proposal.";
