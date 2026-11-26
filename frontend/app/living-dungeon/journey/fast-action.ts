import { checkProposal, here, type Effect, type Proposal, type World } from "./engine";
import { emptyConversation, type ConversationContext } from "./conversation";
import { itemOwner } from "./item-agreements";
import { garyQuickProposal } from "./quick-actions";
import { startingThings } from "./rooms";

// Only immutable authored names enter the fast path. Player-created names can
// contain a whole instruction, so exact text matching alone is not enough.
const authoredPickupNames = new Map(startingThings().filter(t => t.kind === "object" && t.tags.includes("portable")).map(t => [t.id, t.name.toLowerCase()]));
const authoredPickupAliases = new Map([
  ["rope", "rope"],
  ["cloth", "cloak"],
  ["planks", "planks"],
  ["bell", "bell"],
]);

/** Only exact, self-contained commands bypass interpretation. This produces an
 * ordinary proposal, never a committed turn. The HTTP caller must still check
 * authorization, request cancellation and the current save before returning it.
 * Contextual replies and every creative or compound request stay with Tilly. */
export function fastAction(world: World, text: string, conversation: ConversationContext = emptyConversation()): Proposal | null {
  if (conversation.turns.length) return null;
  const command = text.trim();
  const gary = command.match(/^(?:please )?ask gary to (free milo|open the (?:exit )?gate)[.!]?$/i);
  if (gary && world.campaign) {
    const proposal = garyQuickProposal(world, gary[1].toLowerCase() === "free milo" ? "release" : "open");
    return proposal && checkProposal(world, proposal).ok ? proposal : null;
  }
  const wait = /^(?:please )?(?:wait(?:(?: for)? (?:one|1) turn)?|watch for (?:one|1) turn)[.!]?$/i.test(command);
  const sword = command.match(/^(?:please )?(sheathe|put away|draw|unsheathe) (?:(?:my|the) )?sword[.!]?$/i);
  if (!wait && !sword) return loosePickup(world, command);
  const name = sword ? /^(?:sheathe|put away)$/i.test(sword[1]) ? "sheathe" : "draw" : "";
  const effect: Effect = {
    kind: wait ? "wait" : "sword", target: wait ? "" : "player", tag: "quiet",
    enabled: false, place: wait ? "table" : "player", materials: [], name, traits: [], text: "",
  };
  const proposal: Proposal = {
    garyDecision: "none", status: "ready", risk: "safe", agreements: [], effects: [effect],
    understanding: wait ? "Wait and watch the room for one turn." : name === "sheathe" ? "Sheathe your sword." : "Draw your sword.",
    assumption: "", reason: "",
  };
  const checked = checkProposal(world, proposal);
  return checked.ok ? proposal : { ...proposal, status: "clarify", effects: [], reason: checked.reason.slice(0, 240) };
}

/** Exact authored names and short aliases only. Ambiguous targets, NPC
 * inventory and attached or risky objects stay with the interpreter. */
function loosePickup(world: World, command: string): Proposal | null {
  const match = command.match(/^(?:please )?(?:pick up|take|collect|grab) (?:the )?([^.!?\n]+)[.!]?$/i);
  if (!match || /[;,"“”]|\b(and|then|if|unless|before|after|but|instead|not)\b/i.test(match[1])) return null;
  const requested = match[1].toLowerCase();
  const named = here(world).filter(t => t.name.toLowerCase() === requested || authoredPickupAliases.get(t.id) === requested);
  if (named.length !== 1) return null;
  const item = named[0], owner = itemOwner(world, item.id);
  if (authoredPickupNames.get(item.id) !== item.name.toLowerCase() || item.kind !== "object" || item.room !== world.room || !["entry", "table", "gate"].includes(item.place)
    || !item.tags.includes("portable") || item.tags.some(t => t === "burning" || t === "bound" || t === "broken")
    || owner !== null && owner !== "player"
    || world.attachments.some(a => a.material === item.id || a.target === item.id)
    || world.living?.links.some(a => a.material === item.id || a.target === item.id)
    || world.helper?.item === item.id && ["working", "blocked"].includes(world.helper.status)) return null;
  const effect: Effect = { kind: "move", target: item.id, place: "player", tag: "quiet", enabled: false, materials: [], name: "", traits: [], text: "" };
  const proposal: Proposal = { status: "ready", garyDecision: "none", risk: "safe", agreements: [],
    understanding: `Pick up ${item.name}.`, assumption: "", reason: "", effects: [effect] };
  return checkProposal(world, proposal).ok ? proposal : null;
}
