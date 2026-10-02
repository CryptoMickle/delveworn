import {type World} from "./engine";
import {roomDefinition} from "./rooms";
import {spokenOutcome} from "./voice-copy";

/** The small visual receipt starts with the final consequence. Speech and the
 * full journal retain their chronological exchanges. Only committed lines count. */
export function visibleOutcome(world:World, changes:string[]):string {
  const ended=changes.find(line=>/^(You fall\.|Milo has fallen\.|You and Milo pass Echo and reach the surface together\.|You reach the surface alone\.)/.test(line));
  if(ended)return spokenOutcome([ended]);
  const stopped=changes.find(line=>line.startsWith("The remaining plan stops:"))
    ?? changes.find(line=>line.endsWith("; later steps did not run."));
  const door=world.things.find(t=>t.id===roomDefinition(world.room).door);
  const gates=changes.flatMap((line,index)=>{
    const closure=/^(.+?) shuts the unbraced gate\./.exec(line);
    if(closure)return [{index,text:`${closure[1]} closed the gate again.`}];
    if(door && (line===`${door.name}: now open.` || line===`${door.name}: no longer open.`))
      return [{index,text:`${door.name} is now ${line.includes(": now open.")?"open":"closed"}.`}];
    return [];
  });
  const gate=gates.at(-1);
  if(stopped) {
    const explanation=stopped.replace(/^The remaining plan stops:\s*/, "");
    // This exact engine rejection follows a closed gate; put the cause first.
    return `Plan stopped. ${gate && explanation.startsWith("Open the gate first,") ? `${gate.text} ` : ""}${explanation}`;
  }
  const journey=changes.findLast(line=>/^You(?: and Milo)? enter(?: alone)? /.test(line));
  if(journey)return journey;
  const dialogue=changes.filter(line=>/^[^:\r\n]+: “/.test(line) && !line.startsWith("You: “"));
  const facts=changes.filter(line=>!/: “/.test(line) && !/^(It worked\.|You talked\.|Tilly replies\.)$/.test(line));
  // A later gate event supersedes an earlier opening/closing in the same plan.
  // Injury and a failed attempt still take precedence over the gate status.
  if(gate && !facts.some(line=>/fails\.|was interrupted|did not work|hits back|health|defeated|yields|Promise broken|withdraws|Report |Echo received|no longer bound|Milo is free|→ |yours to keep|releases you/i.test(line)))return gate.text;
  if(!facts.length && dialogue.length) {
    const answer=dialogue.at(-1)!;
    return answer.startsWith("Tilly: “") ? spokenOutcome([answer]) : answer;
  }
  return spokenOutcome(changes.filter(line=>!line.startsWith("You: “") && !/^(It worked\.|You talked\.)$/.test(line))) || "Action completed.";
}
