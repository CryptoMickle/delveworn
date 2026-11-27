import { combatProposal, journeyLost, opponents, vitality } from "./combat";
import { liftReady, worksCrossing, worksPassable } from "./deep-rules";
import { discoveryActionProposal, isBridgeMaterial, riverSupports } from "./discovery-rules";
import { SAFARI_ROOM } from "./discovery-rooms";
import { checkProposal, here, type Effect, type Proposal, type Thing, type World } from "./engine";
import { escapeRoutesOpen, foundryCooled, forgeReady, heatGuard, sealAuthority } from "./heart-rules";
import { itemOwner, kevinThankYouOffer } from "./item-agreements";
import { garyReleaseAvailable } from "./npc-unshackle";
import { repairSupplies, loadingRampState } from "./repair-description";
import { hasIronClasp, hasLockedChain } from "./restraint-description";
import { roomDefinition } from "./rooms";
import { equippedSwordAvailable } from "./unshackle";
import { characterCapabilities, looseMaterial } from "./world-rules";

export type QuickAction = {
  id: string;
  label: string;
  chance: number;
  proposal: Proposal;
  consequence?: string;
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

function carried(item: Thing) {
  return item.room === "party" && item.place === "player";
}

/** Ordinary actions attached to a person or object the player chose to inspect. */
export function actionsForThing(world: World, thingId: string): QuickAction[] {
  if (!world.campaign || world.won || journeyLost(world)) return [];

  const local = here(world);
  const first = (id: string) => local.find(thing => thing.id === id);
  const selected = first(thingId);
  if (!selected) return [];

  const actions: QuickAction[] = [];
  function add(id: string, label: string, proposal: Proposal, consequence?: string) {
    const checked = checkProposal(world, proposal);
    if (!checked.ok) return false;
    actions.push({
      id, label, chance: checked.chance, proposal,
      ...(consequence ? { consequence } : {}),
    });
    return true;
  }
  function offer(id: string, label: string, action: Effect, consequence?: string, risk: Proposal["risk"] = "safe") {
    return add(id, label, propose(label, action, risk), consequence);
  }

  const enemies = opponents(world);
  if (enemies.length) {
    const enemy = enemies.find(opponent => opponent.id === thingId);
    if (!enemy) return actions;
    if (equippedSwordAvailable(world)) {
      add("strike", `Strike ${enemy.name}`, combatProposal("strike", enemy.id), "Deal 5 damage on a hit. Your opponent can strike back.");
      add("guard", "Guard with your sword", combatProposal("defend"), "Reduce incoming blows by 4 this turn. Your next attack or disarm gains 20 percentage points.");
      add("disarm", `Disarm ${enemy.name}`, combatProposal("disarm", enemy.id), "On success, their blows drop to 1 damage. They can still guard the gate.");
    }
    add("retreat", "Break off the fight", combatProposal("retreat"), "On success, break away to the room entrance. Injuries remain.");
    return actions;
  }

  function gate(actor: string, label: string) {
    if (!characterCapabilities(world, actor).canSpeak) return;
    const door = first(roomDefinition(world.room).door);
    if (!door || door.tags.some(tag => tag === "open" || tag === "broken" || tag === "burning")) return;
    const operation = effect("operate", door.id, { name: actor, tag: "open", enabled: true });
    if (!offer(`open-${door.id}`, label, operation)) {
      offer(`open-${door.id}`, label, operation, "A refusal spends a turn and can raise suspicion.", "uncertain");
    }
  }

  function repair(subject: string) {
    if (!selected?.tags.includes("broken")) return;
    const { parts, tools } = repairSupplies(world, thingId);
    const carriedTools = tools.filter(carried);
    for (const part of parts.filter(carried).slice(0, 4)) {
      const label = `Repair ${subject} with ${part.name}`;
      const consequence = "The fitted part stays here.";
      if (thingId === "lift-winch" && part.tags.includes("flexible")) {
        offer(`repair-${thingId}-${part.id}`, label, effect("fit-repair", thingId, { materials: [part.id] }), consequence);
        continue;
      }
      const tool = carriedTools.find(item => item.id !== part.id);
      if (tool) {
        offer(`repair-${thingId}-${part.id}`, `${label} and ${tool.name}`, effect("fit-repair", thingId, { materials: [part.id, tool.id] }), consequence + " You keep your tool.");
      }
    }
  }

  // Take reachable items when they are loose and free to carry. Owned stock
  // belongs in the owner's conversation, even when visible on the table.
  if (selected.kind === "object" && selected.room === world.room && ["entry", "table", "gate"].includes(selected.place) &&
      selected.tags.includes("portable") && looseMaterial(world, selected)) {
    const owner = itemOwner(world, selected.id);
    if (!owner || owner === "player" || selected.id === "stores-boards" && world.opening?.kevin.resolution !== "acted") {
      const label = owner === "kevin" ? "Take the spare boards Kevin offered" : `Take ${selected.name}`;
      offer(`take-${selected.id}`, label, effect("move", selected.id, { place: "player" }), "This goes in your satchel.");
    }
  }

  if (world.discovery && world.room === SAFARI_ROOM) {
    const river = "safari-river";
    const inspectingRiver = thingId === river;
    const supports = riverSupports(world);
    if (inspectingRiver) {
      const bank = world.discovery.riverSide === "bank";
      add(bank ? "return-across-river" : "cross-river", bank ? "Cross back to the ledge" : "Cross to the dry bank",
        discoveryActionProposal(world, river, bank ? "return" : "cross"),
        supports.length ? "Use the support already secured here." : undefined);
    }
    const candidates = inspectingRiver ? local.filter(thing => thing.id.startsWith("made-") || thing.id === "safari-boards") : [selected];
    for (const material of candidates) {
      if (material.kind !== "object" || !isBridgeMaterial(material) || !material.tags.includes("portable") || !looseMaterial(world, material)) continue;
      add(`lay-river-${material.id}`, `Lay ${material.name} across the river`,
        discoveryActionProposal(world, river, "lay", "", [material.id]), "It stays secured here on success. You stay on this bank.");
    }
  }

  switch (thingId) {
    case "gary": {
      const milo = first("milo");
      const key = first("key");
      const heldPromise = world.agreements.some(agreement => agreement.condition === "return-key" && agreement.status === "active");
      if (milo?.tags.includes("bound") && garyReleaseAvailable(world)) {
        const release = garyQuickProposal(world, "release");
        if (release) add("gary-release", release.understanding, release,
          release.risk === "safe" ? "Gary already gave his word. He keeps the key." : "Gary keeps the key. A refusal spends a turn and can raise suspicion.");
        if (!heldPromise) {
          const label = "Borrow Gary’s key";
          add("borrow-key", label, {
            ...propose(label, effect("move", "key", { place: "player" }), "uncertain"),
            garyDecision: "accepts-deal", agreements: ["return-key"],
          }, "Promise to return it before you leave. Breaking your word costs Gary’s help.");
        }
      }
      if (key && carried(key) && heldPromise) {
        offer("return-key", "Return Gary’s key", effect("move", "key", { place: "gary" }), "Keep your promise and give the key back.");
      }
      const opening = garyQuickProposal(world, "open");
      if (opening) add("open-door", opening.understanding, opening,
        milo?.tags.includes("bound") ? "Opening the gate does not release Milo." : undefined);
      break;
    }
    case "milo": {
      const key = first("key");
      if (hasLockedChain(world, selected) && key?.room === "party") {
        offer("unlock-milo", "Unlock Milo’s chain with the Iron key", effect("unshackle", "milo", { materials: ["key"] }));
      }
      if (hasLockedChain(world, selected) && equippedSwordAvailable(world)) {
        offer("force-chain", "Pry open Milo’s chain with your sword", effect("unshackle", "milo", { materials: ["equipped-sword"] }),
          "Force can fail and raise Gary’s suspicion.", "bold");
      }
      break;
    }
    case "kevin": {
      const hammer = first("hammer");
      const owesHammer = world.living?.debts.some(debt => debt.person === "kevin" &&
        debt.condition === "return-item" && debt.item === "hammer" && debt.status === "active");
      if (hammer?.place === "kevin" && itemOwner(world, hammer.id) === "kevin" && !kevinThankYouOffer(world)) {
        const transfer = effect("move", "hammer", { place: "player" });
        const borrowLabel = "Borrow Kevin’s hammer";
        const promise = effect("promise", "kevin", { name: "return-item", materials: ["hammer"] });
        const borrow = { ...propose(borrowLabel, promise, "uncertain"), effects: [promise, transfer] };
        if (owesHammer || !add("borrow-hammer", borrowLabel, borrow, "Return it intact before you escape. It still belongs to Kevin.")) {
          const label = "Ask Kevin to hand over his spare hammer";
          offer("ask-for-hammer", label, effect("agreement", "kevin", { name: "handover", materials: ["hammer"] }),
            "Kevin can refuse. If he agrees, the hammer still belongs to him.", "uncertain");
        }
      } else if (hammer && carried(hammer) && owesHammer) {
        offer("return-hammer", "Return Kevin’s hammer", effect("move", "hammer", { place: "kevin" }), "Keep your promise and give the tool back.");
      }
      const boards = first("stores-boards");
      if (boards && itemOwner(world, boards.id) === "kevin" && !carried(boards) && world.opening?.kevin.resolution === "acted") {
        offer("ask-for-boards", "Ask Kevin for the ramp boards", effect("agreement", "kevin", { name: "handover", materials: [boards.id] }), "Kevin can refuse while his stock is under guard.", "uncertain");
      }
      const player = vitality(world, "player");
      const milo = vitality(world, "milo");
      if (player.health < player.max || milo.health < milo.max) offer("rest", "Rest in Kevin’s stores", effect("rest", "kevin"), "Recover strength and let a turn pass.");
      break;
    }
    case "stores-door": {
      if (loadingRampState(world) === "broken") {
        repair("the ramp");
        const rope = first("rope");
        if (rope && carried(rope) && looseMaterial(world, rope)) {
          offer("ramp-rope", "Secure your rope and climb past the ramp", effect("climb", "stores-door", { materials: [rope.id] }), "The rope stays fastened here on success.", "bold");
        }
      }
      break;
    }
    case "witness":
      gate("witness", "Ask Miss Morgue to open the gate");
      break;
    case "conduit":
      if (selected.tags.includes("open")) {
        offer("close-conduit", "Close the report conduit", effect("tag", "conduit", { tag: "open" }), "Stops pending reports. Anything Echo has already heard stays with him.");
      }
      break;
    case "echo":
      gate("echo", "Ask Echo to open the gate");
      break;
    case "works-sluice":
      if (!worksPassable(world) && !worksCrossing(world)) {
        offer("turn-sluice", "Turn the sluice wheel", effect("tag", "works-sluice", { tag: "open", enabled: true }), "Let water out. The wheel can turn back if it is left unsupported.");
      } else if (selected.tags.includes("open") && !world.attachments.some(part => part.target === thingId)) {
        const support = first("works-spar");
        if (support && carried(support)) offer("brace-sluice", "Wedge the sluice with your spar", effect("brace", thingId, { materials: [support.id] }), "The spar stays in the wheel.");
      }
      break;
    case "works-pump":
      repair("the pump");
      break;
    case "thud": {
      const bar = first("pens-bar");
      if (hasIronClasp(world, selected) && bar && carried(bar)) {
        offer("free-thud", "Pry open Thud’s clasp with the iron bar", effect("unshackle", "thud", { materials: [bar.id] }), "Force can fail and spend a turn.", "bold");
      } else if (itemOwner(world, "pens-harness") === "thud" && first("pens-harness")?.place === "thud") {
        offer("ask-for-harness", "Ask Thud to give you his lift harness", effect("agreement", "thud", { name: "gift", materials: ["pens-harness"] }), "The harness is Thud’s to give. He can refuse.", "uncertain");
      }
      if (!selected.tags.includes("bound")) gate("thud", "Ask Thud to open the gate");
      break;
    }
    case "lift-winch":
      if (!liftReady(world)) repair("the winch");
      break;
    case "foundry-basin": {
      const flask = first("foundry-water");
      if (!foundryCooled(world) && flask && carried(flask) && (flask.water ?? 0) > 0) {
        offer("cool-forge", "Pour the flask into the cooling basin", effect("pour", "foundry-basin", { materials: [flask.id] }), "Use one measure of water.");
      }
      break;
    }
    case "foundry-forge": {
      if (!forgeReady(world)) {
        repair("the forge");
        break;
      }
      const metal = first("foundry-metal");
      const cloth = first("foundry-cloth");
      if (metal && carried(metal) && looseMaterial(world, metal)) {
        if (cloth && carried(cloth) && looseMaterial(world, cloth)) {
          offer("forge-guard", "Forge a heat guard from iron and cloth", effect("forge-guard", thingId, {
            materials: [metal.id, cloth.id], name: "Heat guard", text: "A padded iron guard for hot machinery.", place: "player", traits: ["metal", "cloth", "portable", "tool"],
          }), "Uses your iron blank and insulating cloth.");
        }
        offer("forge-pry", "Forge a heavy pry bar from the iron blank", effect("forge-pry", thingId, {
          materials: [metal.id], name: "Heavy pry bar", text: "A shaped iron bar for levering heavy mechanisms.", place: "player", traits: ["metal", "portable", "tool"],
        }), "Uses your iron blank.");
      }
      break;
    }
    case "overseer":
      if (first("control-seal")?.place === "overseer") {
        offer("request-seal", "Ask the Overseer for the control seal", effect("agreement", thingId, { name: "gift", materials: ["control-seal"] }), "The Overseer can refuse.", "uncertain");
      }
      gate("overseer", "Ask the Overseer to open the gate");
      break;
    case "office-register": {
      const seal = first("control-seal");
      if (seal && carried(seal)) offer("fit-seal", "Fit the control seal into the register", effect("brace", thingId, { materials: [seal.id] }), "The seal stays here and authorises the Heart’s controls.");
      break;
    }
    case "heart-manifold":
      if (!escapeRoutesOpen(world)) offer("manifold", "Open the emergency passages", effect("tag", thingId, { tag: "open", enabled: true }));
      break;
    case "heart-governor":
      if ((sealAuthority(world) || heatGuard(world)) && selected.tags.includes("open")) {
        offer("stop-machinery", "Stop the Heart’s machinery", effect("tag", thingId, { tag: "open" }));
      }
      break;
  }
  return actions;
}
