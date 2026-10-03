import {vitality} from "./combat";
import { checkProposal, type Proposal, type World } from "./engine";
import {finalOutcomeFacts} from "./outcome-facts";

const short = (value: string, limit: number) => value.length <= limit ? value : `${value.slice(0, limit - 1).replace(/\s+\S*$/, "")}…`;
/** Only unresolved requests need an intermediate spoken answer. */
export function spokenClarification(world: World, proposal: Proposal): string {
  const reason = proposal.status === "clarify" ? proposal.reason || proposal.understanding : checkProposal(world, proposal).reason;
  return short(`One thing to work out. ${reason || "Tell me more about what you want to do."}`, 280);
}

function naturalOutcome(line: string): string {
  // The journal keeps speaker labels; speech reads just the actual line.
  const dialogue = /^[^:\r\n]+: “([\s\S]*)”$/.exec(line);
  if (dialogue) return dialogue[1];
  const places: Record<string, string> = { "your satchel": "in your satchel", entry: "at the entrance", table: "at the worktable", gate: "at the gate", gary: "with Gary", kevin: "with Kevin", witness: "with the Witness", echo: "with Echo", milo: "with Milo" };
  const moved = /^(.+) → (your satchel|entry|table|gate|gary|kevin|witness|echo|milo)\.$/.exec(line);
  if (moved) return `${moved[1]} is now ${places[moved[2]]}.`;
  return line.replace(/^(.+) → (.+?)\. (Carried by you\.|Placed at the .+\.)$/, (_, materials: string, made: string, location: string) => `You make ${made} from ${materials.replaceAll(" + ", " and ")}. ${location}`)
    .replace(/(Your health|Health): \d+ → (\d+)\/(\d+)\./g, "$1 is now $2 out of $3.")
    .replace(/: (now|no longer) (\w+)\.$/, " is $1 $2.");
}
/** Compact v16 combat receipts retain the last real health event per person.
 * Dialogue and the journal are untouched; retained facts keep their event order. */
function openingHealthFacts(world: World | null | undefined, changes: string[]) {
  const selected = new Map<string,string>();
  if (!world?.opening || !world.combat) return {changes,selected};
  const people = world.things.filter(thing=>thing.kind === "person");
  const affected = changes.map(line=>{
    if (/: “/.test(line) || !/(?:Your health|Health): \d+ → \d+\/\d+\./.test(line)) return undefined;
    if (line.includes("Your health:")) return "player";
    const lead = line.slice(0,line.indexOf(" for "));
    return people.find(person=>lead === `You hit ${person.name}` || lead === `Fire burns ${person.name}` || lead.endsWith(` hits ${person.name}`))?.id;
  });
  const last = new Map<string,number>();
  affected.forEach((id,index)=>{if(id)last.set(id,index);});
  return {changes:changes.flatMap((line,index)=>{
    const id = affected[index];
    if (!id) return [line];
    if (last.get(id) !== index) return [];
    const hp = vitality(world,id);
    const current = line.replace(/(Your health|Health): \d+ → \d+\/\d+\./, `$1 is now ${hp.health} out of ${hp.max}.`);
    selected.set(current,id === "player" ? `Your health is now ${hp.health} out of ${hp.max}.` : `${people.find(person=>person.id === id)!.name} has ${hp.health} out of ${hp.max} health.`); return [current];
  }),selected};
}
export function spokenOutcome(changes: string[], world?: World | null): string {
  const final=world ? finalOutcomeFacts(world,changes) : null;
  const priorities=new Map(final?.facts.map(fact=>[fact.text,fact.priority]) ?? []);
  const health=openingHealthFacts(world,final?.changes ?? changes);
  changes=health.changes;
  // A spoken player must hear the response window too. These are committed,
  // still-pending v16 notices, not dialogue claims or a new game action.
  const warningPrefix = world?.opening?.gary.state === "warned" && changes.some(line=>line.startsWith("Gary warns:")) ? "Gary warns:"
    : world?.opening?.kevin.state === "warned" && changes.some(line=>line.startsWith("Kevin warns:")) ? "Kevin warns:" : null;
  let upcoming: string | null = warningPrefix === "Gary warns:" ? "Gary will inspect the workbench after your next attempt. You can still change that."
    : warningPrefix === "Kevin warns:" ? "After your next attempt, Kevin will guard uncollected spare stock. Taking it will need agreement or risk. You can still change that." : null;
  changes=changes.map(line=>warningPrefix && line.startsWith(warningPrefix) ? upcoming! : line);
  if(upcoming)changes=changes.map(line=>line.startsWith("This step fails.")?"That attempt failed.":line);
  // Multiple actual injuries can otherwise fill the receipt and hide the
  // response window. Shorten those facts at their original event positions.
  if(upcoming && upcoming.length + [...health.selected.keys()].reduce((n,line)=>n+line.length+1,0) + 32 > 260) {
    const brief = world?.opening?.kevin.state === "warned"
      ? "After your next attempt, Kevin will guard uncollected spares and end free access."
      : "After your next attempt, Gary will inspect the workbench. You can still change that.";
    changes=changes.map(line=>line === upcoming ? brief : health.selected.get(line) ?? line);
    health.selected=new Map([...health.selected.values()].map(line=>[line,line]));
    upcoming=brief;
  }
  // Never hide a lost journey behind a successful individual action.
  const ended = changes.find(line => /^(You fall\.|Milo has fallen\.)/.test(line));
  if (ended) return short(ended, 280);
  const solo = changes.find(line => /^You reach the surface alone\./.test(line));
  if (solo) return solo;
  const victory = changes.find(line => /^You and Milo pass Echo and reach the surface together\./.test(line));
  if (victory) return "You and Milo reached the surface. You found your way home together.";
  const priority = (line: string) => health.selected.has(line) ? 109 : upcoming && line === upcoming ? 108 : line === "That attempt failed." ? 100 : /later steps did not run|remaining plan stops/.test(line) ? 110 : /The plan was interrupted|This step fails/.test(line) ? 100 : /^You: “/.test(line) ? -20 : /: “/.test(line) ? 10
    : /no longer bound|Milo is free/.test(line) ? 100
    : /hits back|health|defeated|yields/i.test(line) ? 95
    : priorities.has(line) ? priorities.get(line)!
    : /→ your satchel|→ player/.test(line) ? 90
    : /now open|shuts |Report stopped|Echo received|queues a report|is now on the floor|sounds remotely|investigates the actual sound/.test(line) ? 85
    : /Promise broken|withdraws/.test(line) ? 80
    : /You(?: and Milo)? enter(?: alone)?/.test(line) ? 75
    : /yours to keep|releases you/.test(line) ? 85
    : /→|covers|extinguish|holds|muffles|soaks|made/.test(line) ? 60
    : /^You:/.test(line) ? -20 : /: “/.test(line) ? 10 : /promise/i.test(line) ? 20 : 40;
  // Recipe affordances describe possible future uses, not what just happened.
  const meaningful = changes.filter(line => !/^(It worked\.|You talked\.)$/.test(line) && !/^.+ can (block a line of sight|make a sound you can trigger remotely|pry open a gate|support a damaged ramp)/.test(line));
  const ranked = meaningful.map((line, index) => ({line:naturalOutcome(line), index, priority:priority(line)})).sort((a,b) => b.priority-a.priority || a.index-b.index);
  const prefix = changes[0] === "It worked." ? [changes[0]] : [];
  // Salience decides what fits, never who speaks first. Keep the selected facts
  // and dialogue in their actual order, including question → answer → follow-up.
  const chosen: typeof ranked = [];
  let used = prefix.join(" ").length, omitted = false;
  for (const entry of ranked) {
    if (used + entry.line.length + 1 <= 260) { chosen.push(entry); used += entry.line.length + 1; }
    else if (!chosen.length) { const line=short(entry.line, 239-used); chosen.push({...entry,line}); used+=line.length+1; omitted=true; }
    else omitted = true;
  }
  const result = [...prefix, ...chosen.sort((a,b)=>a.index-b.index).map(e=>e.line)].join(" ");
  return result + (omitted ? " More in the full reply." : "");
}
