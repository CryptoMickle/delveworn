import { checkProposal, type Proposal, type World } from "./engine";

const short = (value: string, limit: number) => value.length <= limit ? value : `${value.slice(0, limit - 1).replace(/\s+\S*$/, "")}…`;
/** Only unresolved requests need an intermediate spoken answer. */
export function spokenClarification(world: World, proposal: Proposal): string {
  const reason = proposal.status === "clarify" ? proposal.reason || proposal.understanding : checkProposal(world, proposal).reason;
  return short(`One thing to work out. ${reason || "Tell me more about what you want to do."}`, 280);
}

function naturalOutcome(line: string): string {
  const places: Record<string, string> = { "your satchel": "in your satchel", entry: "at the entrance", table: "at the worktable", gate: "at the gate", gary: "with Gary", kevin: "with Kevin", witness: "with the Witness", echo: "with Echo", milo: "with Milo" };
  const moved = /^(.+) → (your satchel|entry|table|gate|gary|kevin|witness|echo|milo)\.$/.exec(line);
  if (moved) return `${moved[1]} is now ${places[moved[2]]}.`;
  return line.replace(/^(.+) → (.+?)\. (Carried by you\.|Placed at the .+\.)$/, (_, materials: string, made: string, location: string) => `You make ${made} from ${materials.replaceAll(" + ", " and ")}. ${location}`)
    .replace(/(Your health|Health): \d+ → (\d+)\/(\d+)\./g, "$1 is now $2 out of $3.")
    .replace(/: (now|no longer) (\w+)\.$/, " is $1 $2.");
}
export function spokenOutcome(changes: string[]): string {
  // Never hide a lost journey behind a successful individual action.
  const ended = changes.find(line => /^(You fall\.|Milo has fallen\.)/.test(line));
  if (ended) return short(ended, 280);
  const lines = changes.map(naturalOutcome);
  let result = "";
  for (let i = 0; i < lines.length; i++) {
    const next = `${result} ${lines[i]}`.trim();
    if (next.length > 260) {
      // Always retain something about the actual effect, not just “It worked”.
      if (i <= 1) return `${short(next, 240)} More in the full reply.`;
      return `${result} More in the full reply.`;
    }
    result = next;
  }
  return result;
}
