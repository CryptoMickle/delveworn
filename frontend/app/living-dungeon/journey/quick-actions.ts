import { campaignReadProposal, CAMPAIGN_PLAN, CAMPAIGN_RECORD } from "./campaign-rules";
import { combatProposal, journeyLost, opponents, vitality } from "./combat";
import { liftReady, worksCrossing, worksPassable } from "./deep-rules";
import { discoveryReadProposal } from "./discovery-rules";
import { checkProposal, departureProposal, here, type Effect, type Proposal, type Thing, type World } from "./engine";
import { escapeRoutesOpen, foundryCooled, forgeReady, heatGuard, sealAuthority } from "./heart-rules";
import { itemOwner } from "./item-agreements";
import { garyReleaseAvailable } from "./npc-unshackle";
import { repairSupplies, loadingRampState } from "./repair-description";
import { hasIronClasp, hasLockedChain } from "./restraint-description";
import { roomDefinition } from "./rooms";
import { destinationName, roomConnections } from "./side-trip";
import { equippedSwordAvailable } from "./unshackle";
import { characterCapabilities, looseMaterial } from "./world-rules";

export type QuickAction = {
  id: string;
  label: string;
  chance: number;
  proposal: Proposal;
  memoryOnly?: true;
};

const effect = (kind: Effect["kind"], target: string, fields: Partial<Effect> = {}): Effect => ({
  kind, target, tag: "quiet", enabled: false, place: "entry", materials: [],
  name: "", traits: [], text: "", ...fields,
});

function propose(label: string, action: Effect, risk: Proposal["risk"] = "safe"): Proposal {
  return {
    status: "ready", garyDecision: "none", agreements: [],
    understanding: label, assumption: "", reason: "", risk, effects: [action],
  };
}

/** Bounded fast path for an explicit Gary command. The caller validates the
 * candidate as it would any authored action before offering or resolving it. */
export function garyQuickProposal(world: World, action: "release" | "open"): Proposal | null {
  if (world.room !== 0 || !world.opening || world.won || journeyLost(world) || opponents(world).length ||
      !here(world).some(thing => thing.id === "gary") || !characterCapabilities(world, "gary").canSpeak) return null;
  const risk = world.garyPermission ? "safe" : "uncertain";
  if (action === "release") {
    return garyReleaseAvailable(world) ? propose("Ask Gary to free Milo", effect("operate", "milo", { name: "gary", tag: "bound", materials: ["key"] }), risk) : null;
  }
  const gate = here(world).find(thing => thing.id === "door");
  if (!gate || gate.tags.some(tag => tag === "open" || tag === "broken" || tag === "burning")) return null;
  return propose("Ask Gary to open the gate", effect("operate", gate.id, { name: "gary", tag: "open", enabled: true }), risk);
}

const PRIMARY_ROUTES: Record<number, number[]> = {
  0: [1], 1: [2, 5], 2: [3], 3: [4, 6, 7], 5: [1], 6: [8, 4], 7: [8, 4],
  8: [4, 9, 10], 9: [11, 4], 10: [11, 4], 11: [4],
  12: [0], 13: [0], 14: [15, 0], 15: [14],
};

/** Suggestions come from the current room and ordinary engine rules. Resolving
 * one still requires an explicit choice and uses the same roll/save as text. */
export function quickActions(world: World): QuickAction[] {
  if (!world.campaign || world.won || journeyLost(world)) return [];

  const actions: QuickAction[] = [];
  function add(id: string, label: string, proposal: Proposal, memoryOnly?: true) {
    const checked = checkProposal(world, proposal);
    if (!checked.ok) return false;
    actions.push({ id, label, chance: checked.chance, proposal, ...(memoryOnly ? { memoryOnly } : {}) });
    return true;
  }

  function offer(id: string, label: string, action: Effect, risk: Proposal["risk"] = "safe") {
    return add(id, label, propose(label, action, risk));
  }

  const enemy = opponents(world)[0];
  if (enemy) {
    if (equippedSwordAvailable(world)) {
      add("strike", `Strike ${enemy.name}`, combatProposal("strike", enemy.id));
      add("guard", "Guard with your sword", combatProposal("defend"));
    }
    add("retreat", "Break off the fight", combatProposal("retreat"));
    return actions;
  }

  const local = here(world);
  const first = (id: string) => local.find(thing => thing.id === id);
  function take(item: Thing | undefined) {
    if (!item || item.room === "party") return false;
    return offer(`take-${item.id}`, `Take ${item.name}`, effect("move", item.id, { place: "player" }));
  }

  function read(id: string, label: string) {
    const proposal = campaignReadProposal(world, id) ?? discoveryReadProposal(world, id);
    if (proposal) add(`read-${id}`, label, proposal, true);
  }

  function gate(actor: string, label: string) {
    if (!first(actor) || !characterCapabilities(world, actor).canSpeak) return;
    const door = first(roomDefinition(world.room).door);
    if (!door || door.tags.some(tag => tag === "open" || tag === "broken" || tag === "burning")) return;
    const operation = effect("operate", door.id, { name: actor, tag: "open", enabled: true });
    if (!offer(`open-${door.id}`, label, operation)) offer(`open-${door.id}`, label, operation, "uncertain");
  }

  function repair(id: string, subject: string, preferredPart: string) {
    if (!first(id)?.tags.includes("broken")) return false;
    const { parts, tools } = repairSupplies(world, id);
    // Prioritize the part placed for this machine. An alternate still names
    // the actual material consumed, and the ordinary repair keeps the tool.
    const choices = [...parts].sort((a, b) => Number(b.id === preferredPart) - Number(a.id === preferredPart));
    const orderedTools = [...tools].sort((a, b) => Number(b.room === "party") - Number(a.room === "party"));
    for (const part of choices.slice(0, 4)) {
      const label = `Repair ${subject} with ${part.name}`;
      if (id === "lift-winch" && part.tags.includes("flexible") &&
          offer(`repair-${id}`, label, effect("fit-repair", id, { materials: [part.id] }))) return true;
      for (const tool of orderedTools.slice(0, 3)) {
        if (part.id === tool.id) continue;
        if (offer(`repair-${id}`, `${label} and ${tool.name}`, effect("fit-repair", id, { materials: [part.id, tool.id] }))) return true;
      }
    }
    return false;
  }

  let delayRoutes = false;
  switch (world.room) {
    case 0: {
      const milo = first("milo");
      const key = first("key");
      if (milo?.tags.includes("bound")) {
        delayRoutes = true;
        if (garyReleaseAvailable(world)) {
          const release = garyQuickProposal(world, "release");
          if (release) add("gary-release", release.understanding, release);
          if (!world.agreements.some(agreement => agreement.condition === "return-key" && agreement.status === "active")) {
            const label = "Borrow Gary’s key and promise to return it";
            add("borrow-key", label, {
              ...propose(label, effect("move", "key", { place: "player" }), "uncertain"),
              garyDecision: "accepts-deal", agreements: ["return-key"],
            });
          }
        }
        if (key && ["player", "milo"].includes(key.place) && hasLockedChain(world, milo)) {
          offer("unlock-milo", "Unlock Milo’s chain with the Iron key", effect("unshackle", "milo", { materials: ["key"] }));
        }
        if (hasLockedChain(world, milo) && equippedSwordAvailable(world)) {
          offer("force-chain", "Pry open Milo’s chain with your sword", effect("unshackle", "milo", { materials: ["equipped-sword"] }), "bold");
        }
      } else {
        if (key?.place === "player" && world.agreements.some(agreement => agreement.condition === "return-key" && agreement.status === "active")) {
          offer("return-key", "Return Gary’s key", effect("move", "key", { place: "gary" }));
        }
        const opening = garyQuickProposal(world, "open");
        if (opening) add("open-door", opening.understanding, opening);
      }
      break;
    }
    case 1: {
      if (loadingRampState(world) === "broken") {
        if (!repair("stores-door", "ramp", "stores-boards")) {
          const hammer = first("hammer");
          if (hammer?.place === "kevin" && !take(hammer)) {
            offer("ask-for-hammer", "Ask Kevin to lend his spare hammer", effect("agreement", "kevin", { name: "handover", materials: [hammer.id] }), "uncertain");
          }
          const boards = first("stores-boards");
          if (boards && itemOwner(world, boards.id) === "kevin" && boards.place !== "player" && world.opening?.kevin.resolution === "acted") {
            offer("ask-for-boards", "Ask Kevin for the ramp boards", effect("agreement", "kevin", { name: "handover", materials: [boards.id] }), "uncertain");
          }
        }
        const rope = first("rope");
        if (rope?.room === "party" && looseMaterial(world, rope)) {
          offer("ramp-rope", "Secure your rope and climb past the ramp", effect("climb", "stores-door", { materials: [rope.id] }), "bold");
        }
      }
      const player = vitality(world, "player");
      const milo = vitality(world, "milo");
      if (player.health < player.max || milo.health < milo.max) offer("rest", "Rest in Kevin’s stores", effect("rest", "kevin"));
      break;
    }
    case 2:
      gate("witness", "Ask Miss Morgue to open the gate");
      if (first("conduit")?.tags.includes("open")) offer("close-conduit", "Close the report conduit", effect("tag", "conduit", { tag: "open" }));
      read(CAMPAIGN_RECORD, "Read the old intake record");
      break;
    case 3:
      gate("echo", "Ask Echo to open the gate");
      break;
    case 5:
      take(first("spare-slats"));
      break;
    case 6: {
      const sluice = first("works-sluice");
      if (!worksPassable(world) && !worksCrossing(world)) {
        offer("turn-sluice", "Turn the sluice wheel", effect("tag", "works-sluice", { tag: "open", enabled: true }));
      } else if (sluice?.tags.includes("open") && !world.attachments.some(part => part.target === sluice.id)) {
        const support = first("works-spar");
        if (support) offer("brace-sluice", "Wedge the sluice with the loose spar", effect("brace", sluice.id, { materials: [support.id] }));
      }
      if (world.attachments.some(part => part.target === "works-sluice")) repair("works-pump", "pump", "works-timber");
      break;
    }
    case 7: {
      const thud = first("thud"), bar = first("pens-bar");
      if (thud && hasIronClasp(world, thud)) {
        if (bar?.room !== "party") take(bar);
        else offer("free-thud", "Pry open Thud’s clasp with the iron bar", effect("unshackle", "thud", { materials: [bar.id] }), "bold");
      } else if (thud && itemOwner(world, "pens-harness") === "thud" && first("pens-harness")?.place === "thud") {
        offer("ask-for-harness", "Ask Thud to give you his lift harness", effect("agreement", "thud", { name: "gift", materials: ["pens-harness"] }), "uncertain");
      }
      if (!thud?.tags.includes("bound")) gate("thud", "Ask Thud to open the gate");
      break;
    }
    case 8:
      if (!liftReady(world)) repair("lift-winch", "winch", "lift-salvage");
      read(CAMPAIGN_PLAN, "Read the lift routing plan");
      break;
    case 9: {
      if (!foundryCooled(world) && (first("foundry-water")?.water ?? 0) > 0) {
        offer("cool-forge", "Cool the forge with the flask", effect("pour", "foundry-basin", { materials: ["foundry-water"] }));
      } else if (forgeReady(world)) {
        const metal = first("foundry-metal"), cloth = first("foundry-cloth");
        if (metal && looseMaterial(world, metal)) {
          if (cloth && looseMaterial(world, cloth)) offer("forge-guard", "Forge a heat guard from iron and cloth", effect("forge-guard", "foundry-forge", {
            materials: [metal.id, cloth.id], name: "Heat guard", text: "A padded iron guard for hot machinery.", place: "player", traits: ["metal", "cloth", "portable", "tool"],
          }));
          offer("forge-pry", "Forge a heavy pry bar from the iron blank", effect("forge-pry", "foundry-forge", {
            materials: [metal.id], name: "Heavy pry bar", text: "A shaped iron bar for levering heavy mechanisms.", place: "player", traits: ["metal", "portable", "tool"],
          }));
        }
      } else repair("foundry-forge", "forge", "foundry-patch");
      break;
    }
    case 10: {
      const seal = first("control-seal");
      if (seal?.place === "overseer") {
        offer("request-seal", "Ask the Overseer for the control seal", effect("agreement", "overseer", { name: "gift", materials: [seal.id] }), "uncertain");
      } else if (seal?.room === "party") {
        offer("fit-seal", "Fit the control seal into the register", effect("brace", "office-register", { materials: [seal.id] }));
      }
      gate("overseer", "Ask the Overseer to open the gate");
      break;
    }
    case 11:
      if (!escapeRoutesOpen(world)) offer("manifold", "Open the emergency passages", effect("tag", "heart-manifold", { tag: "open", enabled: true }));
      if ((sealAuthority(world) || heatGuard(world)) && first("heart-governor")?.tags.includes("open")) {
        offer("stop-machinery", "Stop the Heart’s machinery", effect("tag", "heart-governor", { tag: "open" }));
      }
      break;
    case 14:
      read("face-inscription", "Read the passage inscription");
      break;
  }

  if (delayRoutes) return actions;

  const connections = roomConnections(world);
  function travel(destination: number) {
    if (!connections.some(route => route.destination === destination)) return;
    // Reveal only destinations this save can use. Leave consequences and
    // risky recovery routes to the full Journey panel.
    const proposal = departureProposal(world, destination);
    const checked = checkProposal(world, proposal);
    if (!checked.ok || checked.changes.some(line => line.startsWith("Promise broken: "))) return;
    const label = destination !== 4 ? `Go to ${destinationName(destination)}`
      : world.miloWaiting ? "Leave for the surface alone" : "Leave for the surface";
    actions.push({ id: `travel-${destination}`, label, chance: checked.chance, proposal });
  }
  for (const destination of PRIMARY_ROUTES[world.room] ?? []) {
    if (actions.length >= 4) break;
    travel(destination);
  }
  if (world.room !== 0 && actions.length === 0) {
    const back = connections.find(route => route.door === null && world.visited.includes(route.destination));
    if (back) travel(back.destination);
  }
  return actions;
}
