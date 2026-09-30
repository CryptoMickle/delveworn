import { here, echoKnowledge, type World } from "./engine";
import { journeyLost, opponents, vitality } from "./combat";
import { roomDefinition } from "./rooms";
import {deeperJourney} from './side-trip';
import {heartJourney} from './heart-rooms';
import {forgeReady,foundryCooled,sealAuthority,escapeRoutesOpen,heartStopped} from './heart-rules';
import {liftReady,worksPassable,worksCrossing,worksPowered,sluiceHeld} from './deep-rules';

export function currentGoal(w: World): string {
  if (w.won) return "You and Milo reached the surface. Your journey is complete.";
  if (journeyLost(w)) return "Your journey has ended. Your journal remembers what happened.";
  if (opponents(w).length) return "Find an opening, disarm your opponent or retreat.";
  if (w.things.find(t => t.id === "milo")?.tags.includes("bound")) return "Free Milo and find a way past Gary.";
  if (w.company?.status === "waiting" && here(w).find(t => t.id === roomDefinition(w.room).door)?.tags.includes("open")) return "The gate is open. Call Milo back before leaving together.";
  if(w.scenario && w.room===5)return "Choose what to take, then return to Kevin with Milo.";
  if(deeperJourney(w)&&w.room===3&&here(w).find(t=>t.id==='echo-door')?.tags.includes('open'))return 'Echo’s gate is open. Reach the surface now, or choose the Flooded Works or Beast Pens below.';
  if(deeperJourney(w)&&w.room===6)return worksPassable(w)?w.attachments.some(a=>a.target==='works-sluice')||sluiceHeld(w)?'The sluice is held open. The passage is clear; open the exit when you are ready.':'The water has lowered for now. Open the exit before the sluice springs back.':worksCrossing(w)?'Your safety line crosses the flood. Open the exit to the Old Lift when you are ready.':'Redirect the water, secure a crossing, or return to Echo and try the pens.';
  if(deeperJourney(w)&&w.room===7)return 'Thud holds a hauling harness. Free him, earn his trust, take your chances, or pass him and find another way.';
  if(deeperJourney(w)&&w.room===8){
    if(!liftReady(w))return 'Restore water power or repair the manual winch using a real part. You can return to either branch.';
    if(heartJourney(w))return here(w).find(t=>t.id==='lift-exit')?.tags.includes('open')
      ? 'The lift exit is open. Choose the surface, the Broken Foundry or the Overseer’s Office.'
      : 'The lift can move. Open its exit before choosing the surface, the Broken Foundry or the Overseer’s Office.';
    return `The lift can move${worksPowered(w)?' with water power':' by its manual winch'}. Open the lift exit when you are ready.`;
  }
  if(heartJourney(w)&&w.room===9)return forgeReady(w)?'The cooled forge works. Shape a heat guard or heavy pry bar, reuse materials, or take the passage to the Heart.':foundryCooled(w)?'The fittings are cooled. Patch the forge with a loose metal part and a carried tool, or take another approach.':'Cool and repair the forge, explore another use for the materials, or continue without crafting.';
  if(heartJourney(w)&&w.room===10)return sealAuthority(w)?'The actual control seal gives you authority at the Heart. Decide what to ask of it.':'The Overseer owns the seal. Negotiate, deceive, risk taking it, or find another route.';
  if(heartJourney(w)&&w.room===11){
    const routes=escapeRoutesOpen(w)?'Emergency escape routes are open.':'Emergency escape routes are closed.';
    if(w.things.find(t=>t.id==='heart-governor')?.tags.includes('broken'))return `${routes} The machinery is permanently stopped. You can still change the escape routes or head home.`;
    return `${routes} ${heartStopped(w)?'The machinery has stopped; it can be restarted.':'The machinery is running.'} Choose what to change, or head home.`;
  }
  if (here(w).find(t => t.id === roomDefinition(w.room).door)?.tags.includes("open"))
    return w.room === 3 ? "The final gate is open. Lead Milo to the surface." : "The gate is open. Choose what to take, then go together.";
  if(w.scenario && w.room===1)return "Explore the supply alcove, or continue to the archive.";
  if(w.living && w.room===1 && here(w).find(t=>t.id==="stores-door")?.tags.includes("broken"))return "Repair the collapsed ramp, or secure a line and climb with Milo.";
  return w.room === 0 ? "Milo is free. Find a way to open the gate." : roomDefinition(w.room).goal;
}
export function promiseCounts(w:World) {
  const all=[...w.agreements,...(w.living?.debts??[])];
  return {kept:all.filter(a=>a.status==="kept").length,broken:all.filter(a=>a.status==="broken").length};
}
export function epilogue(w: World): string[] {
  const kept = w.agreements.filter(a => a.status === "kept").length, broken = w.agreements.filter(a => a.status === "broken").length;
  const scars = vitality(w, "player").max - vitality(w, "player").health;
  const made = w.things.filter(t => t.id.startsWith("made-") && ["player", "milo"].includes(t.place));
  return ["Milo adds the way home to his map. For once, he lets you check the directions.",
    broken ? `Gary will remember ${broken} broken ${broken === 1 ? "promise" : "promises"}. Getting out did not erase your debts.` : kept ? "Gary has a story about an adventurer who kept their word." : w.agreements.some(a=>a.status==="released") ? "Gary agreed to release you from your remaining promise." : "You found a way through without borrowing Gary’s trust.",
    ...Array.from(new Set(w.living?.debts.map(d=>d.person)??[])).map(id=>{
      const debts=w.living!.debts.filter(d=>d.person===id);
      const name=w.things.find(t=>t.id===id)?.name??id, kept=debts.filter(d=>d.status==="kept").length, broken=debts.filter(d=>d.status==="broken").length;
      const released=debts.filter(d=>d.status==="released").length;
      return `${name} remembers your promises: ${kept} kept, ${broken} broken.${released ? ` ${released} released by agreement.` : ""}`;
    }),
    ...Object.entries(w.living?.gifts??{}).filter(([id])=>(!w.living?.gifts?.[id]?.to || w.living.gifts[id].to === "player") && w.things.some(t=>t.id===id&&["player","milo"].includes(t.place))).map(([id,g])=>g.exchangedFor ? `You traded for ${w.things.find(t=>t.id===id)!.name}. It is yours to keep.` : `${w.things.find(t=>t.id===g.from)?.name??g.from} let you keep ${w.things.find(t=>t.id===id)!.name}. You carry it as a gift.`),
    echoKnowledge(w).length ? `Echo prepared for ${echoKnowledge(w).join(", ")}. You found a way beyond those expectations.` : "Echo received no reports of your tricks. Your methods leave the dungeon with you.",
    made.length ? `You bring ${made.map(t => t.name).join(" and ")} back into daylight — something that did not exist when you entered.` : scars ? "Your wounds tell part of the story. Bringing Milo home tells the rest." : "You and Milo step into daylight without wounds."];
}
