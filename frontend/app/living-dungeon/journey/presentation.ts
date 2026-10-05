import { travelsAlone, waitingMessage } from "./milo-wait";
import { here, echoKnowledge, type World } from "./engine";
import { journeyLost, opponents, vitality } from "./combat";
import { roomDefinition } from "./rooms";
import {deeperJourney} from './side-trip';
import {heartJourney} from './heart-rooms';
import { thudHomeContext } from "./heart-personal";
import {forgeReady,foundryCooled,sealAuthority,escapeRoutesOpen,heartStopped} from './heart-rules';
import {liftReady,worksPassable,worksCrossing,worksPowered,sluiceHeld} from './deep-rules';
import {chapterItemLocation} from './chapter-description';

export function currentGoal(w: World): string {
  if (w.won && w.miloWaiting) return `You reached the surface alone. ${waitingMessage(w,true)} Return to collect him when you are ready.`;
  if (w.won && w.miloHome) return "You reached the surface. Milo is already safe at home. Your journey is complete.";
  if (w.won) return "You and Milo reached the surface. Your journey is complete.";
  if (journeyLost(w)) return "Your journey has ended. Your journal remembers what happened.";
  if (opponents(w).length) return "Find an opening, disarm your opponent or retreat.";
  if (w.discovery && w.room >= 12 && w.room <= 15) {
    const goal = w.room === 12 ? w.things.find(t => t.id === "password-chest")?.tags.includes("open") ? "The chest is open. Take what you need, meet the keeper, or return upstairs." : "Find the chest’s password, guess it, or try a real tool. The stairs remain open."
      : w.room === 13 ? w.discovery.riding ? "You are riding on dry land. Dismount before crossing back to the dungeon." : w.discovery.riverSide === "bank" ? "You reached dry land. Meet the wildebeest, or cross back to the landing ledge." : "Find your own way across the crocodile river using real supplies."
      : w.room === 14 ? w.discovery.known.includes("face-inscription") ? "You found the concealed door. Open it to meet the court, or return through the mouth." : "Read the inscription to find the concealed court doorway, or return through the mouth."
      : w.discovery.crown ? `You are the court’s guest ${w.discovery.crown}. Talk to the rulers or take your crown back into the dungeon.` : "Meet the rulers, read their charter, and decide whether to seek the crown.";
    return `${goal}${w.miloWaiting ? ` ${waitingMessage(w)}` : ""}`;
  }
  if (w.miloWaiting) return `${waitingMessage(w)} You can explore and return for him.`;
  if (w.things.find(t => t.id === "milo")?.tags.includes("bound")) return w.room===0 ? "Free Milo and find a way past Gary." : "Free Milo before travelling together.";
  if (w.company?.status === "waiting" && here(w).find(t => t.id === roomDefinition(w.room).door)?.tags.includes("open")) return "The gate is open. Call Milo back before leaving together.";
  if(w.miloHome) return "Milo is safe at home. Explore further, revisit someone, or find your own way out.";
  if(w.scenario && w.room===5)return "Choose what to take, then return to Kevin with Milo.";
  if(deeperJourney(w)&&w.room===3&&here(w).find(t=>t.id==='echo-door')?.tags.includes('open'))return 'Echo’s gate is open. Reach the surface now, or choose the Flooded Works or Beast Pens below.';
  if(deeperJourney(w)&&w.room===6){
    const exit=w.things.find(t=>t.id==='works-exit')?.tags.includes('open') ? 'The exit to the Old Lift is open.' : 'Open the exit to the Old Lift when you are ready.';
    if(worksCrossing(w))return `Your safety line crosses the flood. ${exit}`;
    if(w.things.find(t=>t.id==='works-sluice')?.tags.includes('broken'))return `The damaged sluice drains the passage. ${exit}`;
    if(worksPassable(w))return w.attachments.some(a=>a.target==='works-sluice'&&a.mode==='brace')||sluiceHeld(w)
      ? `The sluice is held open. ${exit}`
      : 'The water has lowered for now. Hold or wedge the sluice before it springs back, or secure a crossing.';
    return 'Redirect the water, secure a crossing, or return to Echo and try the pens.';
  }
  if(deeperJourney(w)&&w.room===7){
    if (w.thudHome) return `Thud is safely at the surface. ${chapterItemLocation(w,"pens-harness","The hauling harness")} You can keep exploring.`;
    const departure = thudHomeContext(w);
    if (departure?.canGoHome) return `Thud is free. ${chapterItemLocation(w,"pens-harness","The hauling harness")} Invite him to leave by ${departure.passage}, or choose your own next step.`;
    const bound=w.things.find(t=>t.id==='thud')?.tags.includes('bound');
    return `${bound ? 'Thud is still bound.' : 'Thud is free of restraints.'} ${chapterItemLocation(w,'pens-harness','The hauling harness')} ${bound ? 'You can help him or find your own way onward.' : 'Choose what to do here, or continue to the Old Lift.'}`;
  }
  if(deeperJourney(w)&&w.room===8){
    if(!liftReady(w))return 'Restore water power or repair the manual winch using a real part. You can return to either branch.';
    if(heartJourney(w))return here(w).find(t=>t.id==='lift-exit')?.tags.includes('open')
      ? 'The lift exit is open. Choose the surface, the Broken Foundry or the Overseer’s Office.'
      : 'The lift can move. Open its exit before choosing the surface, the Broken Foundry or the Overseer’s Office.';
    return `The lift can move${worksPowered(w)?' with water power':' by its manual winch'}. ${here(w).find(t=>t.id==='lift-exit')?.tags.includes('open') ? 'Its exit is open; you can head to the surface.' : 'Open the lift exit when you are ready.'}`;
  }
  if(heartJourney(w)&&w.room===9){
    if(forgeReady(w))return 'The cooled forge works. Use any remaining loose materials, reuse what you made, or explore the Heart.';
    if(!w.things.find(t=>t.id==='foundry-forge')?.tags.includes('broken'))return 'The forge is repaired, but it needs cooling. Restore water power or pour water into the basin, or continue without crafting.';
    return foundryCooled(w)?'The fittings are cooled. Patch the forge with a loose metal part and a carried tool, or take another approach.':'Cool and repair the forge, explore another use for the materials, or continue without crafting.';
  }
  if(heartJourney(w)&&w.room===10)return sealAuthority(w)?'The actual control seal gives you authority at the Heart. Decide what to ask of it.':`${chapterItemLocation(w,'control-seal','The control seal')} An intact seal must be carried or fitted to the working register to grant control. Other routes remain possible.`;
  if(heartJourney(w)&&w.room===11){
    const routes=escapeRoutesOpen(w)?'Emergency escape routes are open.':'Emergency escape routes are closed.';
    if(w.things.find(t=>t.id==='heart-governor')?.tags.includes('broken'))return `${routes} The machinery is permanently stopped. You can still change the escape routes or head home.`;
    return `${routes} ${heartStopped(w)?'The machinery has stopped; it can be restarted.':'The machinery is running.'} Choose what to change, or head home.`;
  }
  if (here(w).find(t => t.id === roomDefinition(w.room).door)?.tags.includes("open"))
    return w.room === 3 ? "The final gate is open. Lead Milo to the surface." : "The gate is open. Choose what to take, then go together.";
  if(w.living && w.room===1 && here(w).find(t=>t.id==="stores-door")?.tags.includes("broken"))return w.scenario ? "Find a way across the collapsed ramp, or explore the supply alcove." : "Repair the collapsed ramp, or secure a line and climb with Milo.";
  if(w.scenario && w.room===1)return "Explore the supply alcove, or continue to the archive.";
  if(w.room===0 && w.garyPermission && !here(w).find(t=>t.id==="door")?.tags.some(tag=>tag==="broken"||tag==="burning")) {
    return "Milo is free. Gary will let you open the gate and leave together.";
  }
  return w.room === 0 ? "Milo is free. Find a way to open the gate." : roomDefinition(w.room).goal;
}
export function promiseCounts(w:World) {
  const all=[...w.agreements,...(w.living?.debts??[])];
  return {kept:all.filter(a=>a.status==="kept").length,broken:all.filter(a=>a.status==="broken").length};
}
export function epilogue(w: World): string[] {
  const kept = w.agreements.filter(a => a.status === "kept").length, broken = w.agreements.filter(a => a.status === "broken").length;
  const scars = vitality(w, "player").max - vitality(w, "player").health;
  const made = w.things.filter(t => t.id.startsWith("made-") && (t.place === "player" || t.place === "milo" && !travelsAlone(w)));
  return [w.miloWaiting ? `You reached the surface alone. ${waitingMessage(w,true)} His rescue is not yet complete.` : w.miloHome ? "Milo reached home ahead of you. His rescue stayed safe while you continued exploring." : "Milo adds the way home to his map. For once, he lets you check the directions.",
    broken ? `Gary will remember ${broken} broken ${broken === 1 ? "promise" : "promises"}. Getting out did not erase your debts.` : kept ? "Gary has a story about an adventurer who kept their word." : w.agreements.some(a=>a.status==="released") ? "Gary agreed to release you from your remaining promise." : "You found a way through without borrowing Gary’s trust.",
    ...Array.from(new Set(w.living?.debts.map(d=>d.person)??[])).map(id=>{
      const debts=w.living!.debts.filter(d=>d.person===id);
      const name=w.things.find(t=>t.id===id)?.name??id, kept=debts.filter(d=>d.status==="kept").length, broken=debts.filter(d=>d.status==="broken").length;
      const released=debts.filter(d=>d.status==="released").length;
      return `${name} remembers your promises: ${kept} kept, ${broken} broken.${released ? ` ${released} released by agreement.` : ""}`;
    }),
    ...Object.entries(w.living?.gifts??{}).filter(([id])=>(!w.living?.gifts?.[id]?.to || w.living.gifts[id].to === "player") && w.things.some(t=>t.id===id&&(t.place === "player" || t.place === "milo" && !travelsAlone(w)))).map(([id,g])=>g.exchangedFor ? `You traded for ${w.things.find(t=>t.id===id)!.name}. It is yours to keep.` : `${w.things.find(t=>t.id===g.from)?.name??g.from} let you keep ${w.things.find(t=>t.id===id)!.name}. You carry it as a gift.`),
    echoKnowledge(w).length ? `Echo prepared for ${echoKnowledge(w).join(", ")}. You found a way beyond those expectations.` : "Echo received no reports of your tricks. Your methods leave the dungeon with you.",
    w.miloWaiting ? "You can return to the dungeon and collect Milo. He remains where you left him." : made.length ? `You bring ${made.map(t => t.name).join(" and ")} back into daylight — something that did not exist when you entered.` : scars ? "Your wounds tell part of the story. Bringing Milo home tells the rest." : w.miloHome ? "You step into daylight without wounds. Milo is already safe at home." : "You and Milo step into daylight without wounds."];
}
