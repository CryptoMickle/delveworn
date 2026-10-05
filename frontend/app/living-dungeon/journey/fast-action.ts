import { checkProposal, type Effect, type Proposal, type World } from "./engine";
import { emptyConversation, type ConversationContext } from "./conversation";

/** Only exact, self-contained commands bypass interpretation. This produces an
 * ordinary proposal, never a committed turn. The HTTP caller must still check
 * authorization, request cancellation and the current save before returning it.
 * Contextual replies and every creative or compound request stay with Tilly. */
export function fastAction(world: World, text: string, conversation: ConversationContext = emptyConversation()): Proposal | null {
  if (conversation.turns.length) return null;
  const command = text.trim();
  const wait = /^(?:please )?(?:wait(?: for)?|watch for) (?:one|1) turn[.!]?$/i.test(command);
  const sword = command.match(/^(?:please )?(sheathe|put away|draw|unsheathe) my sword[.!]?$/i);
  if (!wait && !sword) return null;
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
