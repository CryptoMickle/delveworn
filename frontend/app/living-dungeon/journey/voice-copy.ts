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
  const victory = changes.find(line => /^You and Milo pass Echo and reach the surface together\./.test(line));
  if (victory) return "You and Milo reached the surface. You found your way home together.";
  const priority = (line: string) => /^You: “/.test(line) ? -20 : /: “/.test(line) ? 10
    : /no longer bound|Milo is free/.test(line) ? 100
    : /hits back|health|defeated|yields/i.test(line) ? 95
    : /→ your satchel|→ player/.test(line) ? 90
    : /now open|shuts |Report stopped|Echo received|queues a report/.test(line) ? 85
    : /Promise broken|withdraws/.test(line) ? 80
    : /You and Milo enter/.test(line) ? 75
    : /→|covers|extinguish|holds|muffles|soaks|made/.test(line) ? 60
    : /^You:/.test(line) ? -20 : /: “/.test(line) ? 10 : /promise/i.test(line) ? 20 : 40;
  const meaningful = changes.filter(line => !/^(It worked\.|You talked\.)$/.test(line));
  const sorted = meaningful.map((line, index) => ({line, index})).sort((a,b) => priority(b.line)-priority(a.line) || a.index-b.index).map(x=>x.line);
  const prefix = changes[0] === "It worked." ? [changes[0]] : [];
  const lines = [...prefix, ...sorted].map(naturalOutcome);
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
