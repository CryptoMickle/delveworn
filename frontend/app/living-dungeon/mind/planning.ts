import { operationError, transition } from "./engine";
import { entityName } from "./identities";
import { bind, hash } from "./protocol";
import { rescuePreview } from "./rescue-preview";
import type { Maneuver, Operation, Plan, Point, Preview, Role, Run, Verb } from "./types";
import { canSee, distance, entity, lineOfSight, passable, playerEntity } from "./world";

export const VERB_COPY: Record<Verb, string> = { MOVE: "Move", ATTACK: "Attack", STORM: "Storm", POTION: "Potion", PROTECT: "Protect", DISTRACT: "Distract", HIDE: "Hide", OBSERVE: "Examine", CREATE_NOISE: "Make noise", EXTINGUISH_LIGHT: "Extinguish the light", RELEASE: "Release", TRANSFER_ITEM: "Give a potion", REVEAL_EVIDENCE: "Reveal evidence", PLANT_EVIDENCE: "Plant evidence", REPORT: "Let the witness report", INTERRUPT_REPORT: "Interrupt the report", RETREAT: "Retreat", WAIT: "Wait one turn" };
export function describeOperation(run: Run, op: Operation): string {
  const target = entity(run.room, op.target);
  if (op.verb === "MOVE") return `Move to ${op.at?.x}, ${op.at?.y}`;
  return `${VERB_COPY[op.verb]}${target ? ` · ${entityName(run.room, target)}` : ""}`;
}
const rangeFor = (verb: Verb) => ["OBSERVE", "REPORT", "HIDE", "WAIT", "POTION"].includes(verb) ? 99 : verb === "STORM" ? 6 : ["DISTRACT", "CREATE_NOISE", "INTERRUPT_REPORT"].includes(verb) ? 3 : 1;
/** A path to a legal interaction cell, with predictable tie-breaking. */
function approach(run: Run, target: Point, range: number): Point[] {
  const from = playerEntity(run.room), queue = [{ at: { x: from.x, y: from.y }, path: [] as Point[] }], seen = new Set<string>();
  while (queue.length) {
    const step = queue.shift()!, key = `${step.at.x},${step.at.y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (distance(step.at, target) <= range && lineOfSight(run.room, step.at, target)) return step.path;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const at = { x: step.at.x + dx, y: step.at.y + dy };
      if (passable(run.room, at)) queue.push({ at, path: [...step.path, at] });
    }
  }
  return [];
}
export function compilePlan(run: Run, desired: Operation[], options: { name?: string; boundary?: Maneuver["boundary"]; maneuverId?: string } = {}): Plan {
  let simulated = run;
  const steps: Operation[] = [];
  let problem = desired.length > 16 ? "This plan has more than 16 actions. Split it into shorter plans; nothing has been removed or executed." : undefined;
  const add = (operation: Operation) => {
    if (steps.length >= 48) { problem = "This plan needs more than 48 steps, including walking. Split it into shorter plans; nothing will execute until the whole plan fits."; return; }
    steps.push(operation);
    simulated = transition(simulated, { type: "act", operation }, simulated.revision, false);
  };
  for (const wanted of desired.slice(0, 16)) {
    if (wanted.verb === "MOVE" && wanted.at) {
      const path = approach(simulated, wanted.at, 0);
      if (!path.length && distance(playerEntity(simulated.room), wanted.at) !== 0) add(wanted);
      else for (const at of path) add({ verb: "MOVE", at });
      continue;
    }
    const target = entity(simulated.room, wanted.verb === "RETREAT" ? "exit" : wanted.target);
    if (wanted.verb === "HIDE" && target?.role === "cover") {
      for (const at of approach(simulated, target, 0)) add({ verb: "MOVE", at });
    }
    if (target && rangeFor(wanted.verb) !== 99) {
      // A guard, witness or freed captive can move on every inserted walking turn.
      // Re-read it from the simulated room, rather than chasing its original tile.
      // The shared step budget also bounds an unreachable or endlessly fleeing target.
      while (steps.length < 48 && simulated.status === "playing") {
        const current = entity(simulated.room, target.id);
        if (!current?.active || current.hp <= 0) break;
        const next = approach(simulated, current, rangeFor(wanted.verb))[0];
        if (!next) break; // Already in range, or no route; preview explains failures.
        const move: Operation = { verb: "MOVE", at: next };
        if (operationError(simulated, move)) break;
        add(move);
      }
    }
    add(wanted);
  }
  return { id: `plan-${hash([run.revision, steps])}`, binding: bind(run), name: (options.name ?? "A Possible Future").slice(0, 60), boundary: options.boundary ?? "none", steps, intentions: structuredClone(desired), ...(problem ? { problem } : {}), ...(options.maneuverId ? { maneuverId: options.maneuverId } : {}) };
}
export function previewPlan(run: Run, plan: Plan): Preview {
  let simulated = run;
  const result: Preview = { legal: true, reason: null, steps: [], healthCost: 0, energyCost: 0, potionCost: 0, complications: [], observations: [], outcome: "These steps are possible with what you know now." };
  if (plan.problem) return { ...result, legal: false, reason: plan.problem };
  if (plan.steps.length > 48) return { ...result, legal: false, reason: "Split this plan into fewer than 49 steps." };
  if (!plan.steps.length) return { ...result, legal: false, reason: "Choose at least one connection in the room." };
  if (plan.boundary === "no-harm" && plan.steps.some(s => ["ATTACK", "STORM"].includes(s.verb))) return { ...result, legal: false, reason: "This plan breaks your promise to let the guard live." };
  for (const operation of plan.steps) {
    const before = simulated, from = { ...playerEntity(simulated.room) }, error = operationError(simulated, operation);
    const witnesses = simulated.room.entities.filter(e => canSee(simulated.room, e, from, simulated.player.hiddenUntil >= simulated.tick)).map(e => entityName(run.room, e));
    if (!error) simulated = transition(simulated, { type: "act", operation }, simulated.revision, false);
    const to = playerEntity(simulated.room);
    const facts = simulated.facts.slice(before.facts.length);
    const energyChanges: { description: string; amount: number }[] = [];
    for (const fact of facts) {
      if (fact.actor === "relic" && fact.kind === "choice") energyChanges.push({ description: fact.private ? "Tilly shields you" : "Tilly protects the captive", amount: fact.private ? -2 : -3 });
      if (fact.actor === "relic" && fact.kind === "learning" && fact.operation?.target === "resonator") energyChanges.push({ description: "Tilly opens a path with the shadow resonator", amount: -4 });
    }
    const directEnergy = simulated.relic.energy - before.relic.energy - energyChanges.reduce((sum, c) => sum + c.amount, 0);
    if (directEnergy) energyChanges.unshift({ description: describeOperation(run, operation), amount: directEnergy });
    result.steps.push({ energyChanges, reactions: facts.filter(f => f.actor !== "player" && ["harm", "choice", "learning", "scar", "echo-break"].includes(f.kind) && !f.private).map(f => f.text), operation, from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, witnesses, hp: simulated.player.hp, energy: simulated.relic.energy, description: describeOperation(run, operation), interruption: error });
    if (error) {
      const changedTarget = operation.target && entity(run.room, operation.target)?.active && !entity(simulated.room, operation.target)?.active;
      if (changedTarget && result.steps.length > 1) {
        result.complications.push(`The plan may be interrupted: ${error}`);
        result.outcome = "You can attempt this opening. An object you need may disappear along the way.";
      } else { result.legal = false; result.reason = error; }
      break;
    }
  }
  result.healthCost = run.player.hp - simulated.player.hp;
  result.energyCost = run.relic.energy - simulated.relic.energy;
  result.potionCost = run.player.potions - simulated.player.potions;
  result.observations = [...new Set(simulated.observations.slice(run.observations.length).map(o => { const witness = entity(run.room, o.observer.split(":").slice(1).join(":")); return witness ? entityName(run.room, witness) : "A witness"; }))];
  if (simulated.room.entities.some(e => e.role === "observer" && e.active && e.intent === "report" && (() => { const before = entity(run.room, e.id); return before && (before.x !== e.x || before.y !== e.y); })())) result.complications.push("A witness moves towards the conduit during this plan.");
  if (entity(simulated.room, "guardian")?.active && simulated.room.alert >= 2 && simulated.room.turn > run.room.turn) result.complications.push("The guard may get in the way or destroy a distraction.");
  if (run.room.captiveDeadline && entity(simulated.room, "captive")?.active && !entity(simulated.room, "captive")?.freed) result.complications.push(`The captive is in danger after turn ${run.room.captiveDeadline}.`);
  if (simulated.status === "fallen") { result.legal = false; result.reason = "You will fall before the plan is finished."; }
  if (simulated.room.solved) result.outcome = simulated.room.escaped ? "You retreat. Those left behind keep their own story." : simulated.room.goal === "echo" ? "The Echo collapses." : simulated.room.goal === "evidence" ? "The missing memory is recovered." : simulated.room.goal === "story" ? "You decide which story travels onward." : simulated.room.goal === "escort" ? "The captive reaches the stairs safely." : "The captive goes free. The story is still yours to shape.";
  if (plan.boundary === "free-target" && !entity(simulated.room, "captive")?.freed) { result.legal = false; result.reason = "These steps do not free the captive."; }
  result.targets = run.room.entities.filter(e => ["guardian", "echo", "captive"].includes(e.role)).flatMap(e => {
    const after = entity(simulated.room, e.id);
    return after && (e.hp !== after.hp || e.freed !== after.freed) ? [{ id: e.id, name: entityName(simulated.room, after), before: e.hp, after: after.hp, freed: !e.freed && after.freed }] : [];
  });
  result.reports = [...new Set(simulated.reports.filter(r => r.delivered !== null && !run.reports.some(old => old.id === r.id && old.delivered !== null)).map(r => r.claim))];
  const rescue = rescuePreview(run, simulated);
  if (rescue) result.rescue = rescue;
  return result;
}

export function generalizeManeuver(run: Run, maneuver: Maneuver): Plan {
  const desired: Operation[] = [];
  for (const step of maneuver.steps) {
    if (step.verb === "EXTINGUISH_LIGHT" && !run.room.light) continue;
    // Roles are rebound by affordance, not by the previous object's ID or name.
    const candidates = run.room.entities.filter(e => e.active && (e.role === step.role || step.role === "guardian" && e.role === "echo"));
    const target = candidates.find(e => e.id === "resonator" && run.room.components.some(c => c.id === "echo-snare")) ?? candidates[0];
    if (step.role && !target) {
      // Keep a failed prerequisite visible. Never execute a different, partial ability.
      desired.push({ verb: step.verb, target: `missing-${step.role}` }); continue;
    }
    if (step.verb === "HIDE" && run.room.light && !desired.some(s => s.verb === "EXTINGUISH_LIGHT")) {
      const light = entity(run.room, "light");
      if (light?.active) desired.push({ verb: "EXTINGUISH_LIGHT", target: light.id });
    }
    desired.push({ verb: step.verb, ...(target ? { target: target.id } : {}), ...(step.signature ? { signature: step.signature } : {}) });
  }
  if ((maneuver.boundary === "free-target" || maneuver.intent === "rescue") && !desired.some(s => s.verb === "RELEASE")) desired.push({ verb: "RELEASE", target: "captive" });
  return compilePlan(run, desired, { name: maneuver.name, boundary: maneuver.boundary, maneuverId: maneuver.id });
}

export function verbsForRole(role: Role): Verb[] {
  const values: Record<Role, Verb[]> = { player: ["HIDE", "POTION", "WAIT"], guardian: ["ATTACK", "STORM", "OBSERVE", "REPORT"], echo: ["ATTACK", "STORM", "OBSERVE"], captive: ["RELEASE", "PROTECT", "TRANSFER_ITEM", "OBSERVE"], distraction: ["DISTRACT", "CREATE_NOISE", "OBSERVE"], light: ["EXTINGUISH_LIGHT", "OBSERVE"], relay: ["INTERRUPT_REPORT", "OBSERVE"], observer: ["REPORT", "INTERRUPT_REPORT", "OBSERVE"], exit: ["RETREAT", "OBSERVE"], evidence: ["PLANT_EVIDENCE", "REVEAL_EVIDENCE", "OBSERVE"], cover: ["HIDE", "OBSERVE"] };
  return values[role];
}
/** Three contextual starting points; the composer can make arbitrary certified sequences. */
function authoredSuggestions(run: Run): { label: string; detail: string; operations: Operation[]; boundary: Maneuver["boundary"] }[] {
  const boss = run.room.family === "echo";
  if (!run.room.solved && (run.campaign || run.room.index >= 12) && run.room.goal === "evidence") return [
    { label: "Recover the missing memory", detail: "Reach the witness seal and reveal what the dungeon hid.", operations: [{ verb: "REVEAL_EVIDENCE", target: "evidence" }], boundary: "none" },
    { label: "Free someone first", detail: "The memory is the goal. The captive can still become your responsibility.", operations: [...(run.room.light ? [{ verb: "EXTINGUISH_LIGHT" as const, target: "light" }] : []), { verb: "RELEASE", target: "captive" }], boundary: "free-target" },
    { label: "Close the report route", detail: "Recover the knowledge without returning it to the depths.", operations: [{ verb: "INTERRUPT_REPORT", target: "relay" }], boundary: "none" },
  ];
  if (run.room.goal === "story" || run.room.goal === "escort" && entity(run.room, "captive")?.freed) return [
    { label: "Stop the story", detail: "Break the physical report route.", operations: [{ verb: "INTERRUPT_REPORT", target: "relay" }], boundary: "none" },
    { label: "Let them tell it", detail: "Let a credible witness carry what was seen.", operations: [{ verb: "REPORT", target: "observer" }, { verb: "WAIT" }, { verb: "WAIT" }], boundary: "none" },
    { label: "Escort them out", detail: "Every step buys time to reach the stairs.", operations: [{ verb: "MOVE", at: { x: 8, y: 7 } }], boundary: "none" },
  ];
  if (run.room.solved) return [
    { label: "Stop the story", detail: "Reach the conduit before the witness.", operations: [{ verb: "INTERRUPT_REPORT", target: "relay" }], boundary: "none" },
    { label: "Let them tell it", detail: "A costly, visible action can strengthen your role.", operations: [{ verb: "REPORT", target: entity(run.room, "observer")?.active ? "observer" : "guardian" }], boundary: "none" },
    { label: "Find the stairs", detail: "Move on with what you have learned.", operations: [{ verb: "MOVE", at: { x: 8, y: 7 } }], boundary: "none" },
  ];
  return [
    { label: "Create a hidden opening", detail: `${run.room.light ? "Extinguish the light, then distract" : "Use the darkness and distract"} the guard to free the captive.`, operations: [...(run.room.light ? [{ verb: "EXTINGUISH_LIGHT" as const, target: "light" }] : []), { verb: "DISTRACT", target: boss && run.room.components.some(c => c.id === "echo-snare") ? "resonator" : "distraction" }, { verb: "HIDE" }, { verb: "RELEASE", target: "captive" }], boundary: "no-harm" },
    { label: "Let them see Storm", detail: "Spend 4 energy on a visible pattern. Keep another way hidden.", operations: [{ verb: "STORM", target: "guardian" }], boundary: "none" },
    { label: boss ? "Strike the blind side" : "Protect and free the captive", detail: boss ? "Hide. Attack what the ward overlooks." : "Shield the captive, then release them.", operations: boss ? [...(run.room.light ? [{ verb: "EXTINGUISH_LIGHT" as const, target: "light" }] : []), { verb: "HIDE" }, { verb: "ATTACK", target: "guardian" }] : [{ verb: "PROTECT", target: "captive" }, { verb: "RELEASE", target: "captive" }], boundary: boss ? "none" : "free-target" },
  ];
}

/** Only promise an ability the engine can actually remember. */
export function suggestedBoundary(run: Run): Maneuver["boundary"] {
  const steps = run.lastSequence?.steps ?? [];
  return steps.some(s => ["ATTACK", "STORM"].includes(s.verb)) ? steps.some(s => s.verb === "RELEASE") ? "free-target" : "none" : "no-harm";
}
export function canSaveManeuver(run: Run): boolean {
  return !!run.lastSequence?.success && run.lastSequence.steps.length > 1 && run.relic.maneuvers.length < 24
    && run.lastSequence.steps.some(s => !["MOVE", "WAIT", "OBSERVE", "REPORT"].includes(s.verb));
}
export function availableVerbs(run: Run, id: string): Verb[] {
  const target = entity(run.room, id);
  if (!target?.active || target.hp <= 0) return [];
  return verbsForRole(target.role).filter(verb => !(verb === "RELEASE" && target.freed)
    && !(verb === "EXTINGUISH_LIGHT" && !run.room.light)
    && !(verb === "TRANSFER_ITEM" && (!run.player.potions || target.hp === target.maxHp))
    && !(verb === "POTION" && (!run.player.potions || run.player.hp === run.player.maxHp))
    && !(verb === "STORM" && run.relic.energy < 4)
    && !(["PROTECT", "DISTRACT", "CREATE_NOISE", "INTERRUPT_REPORT"].includes(verb) && run.relic.energy < 2)
    && !(verb === "PLANT_EVIDENCE" && run.relic.energy < 3));
}
export function suggestions(run: Run): ReturnType<typeof authoredSuggestions> {
  const choices = authoredSuggestions(run);
  const fallbacks: ReturnType<typeof authoredSuggestions> = [
    { label: "Free the captive", detail: "Reach the chain and open it. Check the cost before committing.", operations: [{ verb: "RELEASE", target: "captive" }], boundary: "free-target" },
    { label: "Strike an opening", detail: "Approach the enemy and strike. The preview includes its response.", operations: [{ verb: "ATTACK", target: "guardian" }], boundary: "none" },
    { label: "Recover your strength", detail: "Use a potion before your next move.", operations: [{ verb: "POTION" }], boundary: "none" },
    { label: "Leave this room", detail: "Reach the stairs and retreat. Those left behind are not rescued.", operations: [{ verb: "RETREAT" }], boundary: "none" },
    { label: "Read the stairs", detail: "Take a free look before deciding your next move.", operations: [{ verb: "OBSERVE", target: "exit" }], boundary: "none" },
  ];
  // Before teaching, the authored examples explain the coming loop without advancing it.
  if (!run.relic.principles.length) return choices;
  const usable: ReturnType<typeof authoredSuggestions> = [];
  for (const choice of [...choices, ...fallbacks]) {
    if (previewPlan(run, compilePlan(run, choice.operations, { boundary: choice.boundary })).legal) usable.push(choice);
    if (usable.length === 3) break;
  }
  return usable;
}
