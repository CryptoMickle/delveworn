import type {Proposal, Resolution, World} from "./engine";
import {interruptedAttemptLines} from "./attempt-memory";
import {isConversation} from "./dialogue";

/** Engine success says that the supplied effects ran. It does not prove that
 * the player got everything they asked for: a completed conversation may be a
 * refusal. Present committed changes instead of declaring the whole idea won. */
export function committedOutcomeLines(before: World, proposal: Proposal, outcome: Resolution): string[] {
  if (!outcome.success) {
    const detail=before.living?interruptedAttemptLines(before,proposal,outcome):[];
    return [...(detail.length?detail:[before.living ? "The plan was interrupted." : "It did not work this time."]), ...outcome.changes];
  }
  if (proposal.effects.length && proposal.effects.every(effect => effect.kind === "reflect")) return ["Tilly replies.", ...outcome.changes];
  if (isConversation(proposal)) return ["You talked.", ...outcome.changes];
  return outcome.changes.length ? [...outcome.changes] : ["No change was recorded."];
}

export const isOutcomeDialogue = (line: string) => /^[^:\r\n]+: “/.test(line);
export const isOutcomeReply = (line: string) => isOutcomeDialogue(line) && !line.startsWith("You: “");
export const isOutcomeHeader = (line: string) => /^(It worked\.|You talked\.|Tilly replies\.)$/.test(line);
export const urgentOutcome = (line: string) => !isOutcomeDialogue(line) && /^(You fall\.|Milo has fallen\.|Attempt stopped:|The remaining plan stops:)|later steps did not run|fails\.|was interrupted|did not work|hits back|health|defeated|yields|Promise broken|withdraws/i.test(line);
