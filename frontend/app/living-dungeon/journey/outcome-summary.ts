import {type World} from "./engine";
import {roomDefinition} from "./rooms";
import {spokenOutcome} from "./voice-copy";
import {finalOutcomeFacts} from "./outcome-facts";
import {isOutcomeDialogue, isOutcomeHeader, isOutcomeReply, urgentOutcome} from "./outcome-lines";

/** The small visual receipt starts with the final consequence. Speech and the
 * full journal retain their chronological exchanges. Only committed lines count. */
export function visibleOutcome(world:World, changes:string[]):string {
  const urgent = changes.some(urgentOutcome);
  const replies = changes.filter(isOutcomeReply);
  const hasAction = changes.some(line => !isOutcomeHeader(line) && !isOutcomeDialogue(line));
  // A physical success does not cancel an NPC's answer. Keep that answer next
  // to the committed facts, including when a campaign reaction follows it.
  const mixed = hasAction && replies.length > 0 && !urgent && !world.won;
  const facts = mixed ? changes.filter(line => !isOutcomeDialogue(line)) : changes;
  const receipt = [coreVisibleOutcome(world, facts), ...(mixed ? replies : [])].join(" ");
  if (!world.campaign || world.won || urgent) return receipt;
  const reaction = world.campaign.events.findLast(event => !!event.speaker && event.turn === world.turn && changes.includes(event.text));
  if (!reaction || receipt.includes(reaction.text)) return receipt;
  const person = world.things.find(thing => thing.id === reaction.speaker);
  return `${receipt} ${person?.name ?? 'Tilly'}: “${reaction.text}”`;
}
function coreVisibleOutcome(world:World, changes:string[]):string {
  const ended=changes.find(line=>/^(You fall\.|Milo has fallen\.)/.test(line))
    ?? changes.findLast(line=>/^You(?: and Milo)? (?:reach the surface|pass Echo and reach the surface|take the opened emergency route to the surface|leave the Heart and reach the surface|raise the old lift and reach the surface)/.test(line));
  if(ended)return spokenOutcome([ended]);
  const attempted=changes.find(line=>line.startsWith("Attempt stopped:"));
  if(attempted)return spokenOutcome(changes.filter(line=>/^(Attempt stopped:|Current state:|Completed first:)|hits back|health|Promise broken|withdraws/i.test(line)),world);
  const stopped=changes.findLast(line=>line.startsWith("The remaining plan stops:"))
    ?? changes.findLast(line=>line.endsWith("; later steps did not run."));
  const door=world.things.find(t=>t.id===roomDefinition(world.room).door);
  const gates=changes.flatMap((line,index)=>{
    const closure=/^(.+?) shuts the unbraced gate\./.exec(line);
    if(closure)return [{index,text:`${closure[1]} closed the gate again.`}];
    if(door && (line===`${door.name}: now open.` || line===`${door.name}: no longer open.`))
      return [{index,text:`${door.name} is now ${door.tags.includes("open")?"open":"closed"}.`}];
    return [];
  });
  const gate=gates.at(-1);
  if(stopped) {
    const explanation=stopped.replace(/^The remaining plan stops:\s*/, "");
    // This exact engine rejection follows a closed gate; put the cause first.
    return `Plan stopped. ${gate && explanation.startsWith("Open the gate first,") ? `${gate.text} ` : ""}${explanation}`;
  }
  const dialogue=changes.filter(line=>/^[^:\r\n]+: “/.test(line) && !line.startsWith("You: “"));
  const facts=changes.filter(line=>!/: “/.test(line) && !/^(It worked\.|You talked\.|Tilly replies\.)$/.test(line));
  const urgent=facts.filter(line=>/fails\.|was interrupted|did not work|hits back|health|defeated|yields|Promise broken|withdraws/i.test(line));
  if(urgent.length)return spokenOutcome(urgent);
  const journey=changes.findLast(line=>/^You(?: and Milo)? enter(?: alone)? /.test(line));
  if(journey)return journey;
  const final=finalOutcomeFacts(world,changes);
  if(final.facts.length) {
    const selected:string[]=[];
    for(const fact of [...final.facts].sort((a,b)=>b.priority-a.priority||b.index-a.index)) {
      if(!selected.length||[...selected,fact.text].join(" ").length<=280)selected.push(fact.text);
    }
    return selected.join(" ");
  }
  // A later gate event supersedes an earlier opening/closing in the same plan.
  if(gate && !facts.some(line=>/Report |Echo received|no longer bound|Milo is free|→ |yours to keep|releases you/i.test(line)))return gate.text;
  if(!facts.length && dialogue.length) {
    // Even without a physical effect, a second speaker's thanks must not
    // replace the first speaker's refusal or condition.
    return dialogue.map(answer => answer.startsWith("Tilly: “") ? spokenOutcome([answer]) : answer).join(" ");
  }
  return spokenOutcome(changes.filter(line=>!line.startsWith("You: “") && !/^(It worked\.|You talked\.)$/.test(line)),world) || "Action completed.";
}
