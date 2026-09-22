import { checkProposal, type Proposal, type World } from "./engine";

const short = (value: string, limit: number) => value.length <= limit ? value : `${value.slice(0, limit - 1).replace(/\s+\S*$/, "")}…`;
/** Short summaries never turn a proposed effect into an accomplished fact. */
export function spokenPlan(world: World, proposal: Proposal): string {
  if (proposal.status === "clarify") return short(`One thing to work out. ${proposal.reason || proposal.understanding}`, 280);
  const checked = checkProposal(world, proposal);
  if (!checked.ok) return short(`We need to change that plan. ${checked.reason}`, 280);
  const risk = checked.chance < 100 ? `${checked.chance} percent chance; failure has consequences.` : "It costs one turn.";
  return `Here’s the idea. ${short(proposal.understanding, 155)} ${risk} Shall we try?`;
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
