import { waitingMessage } from "./milo-wait";
import { PROMISES, type World } from "./engine";
import type { JourneyMemory, JournalEvent } from "./journal-memory";
import { alcoveSupplies } from "./alcove-supplies";
import { deeperJourney,sideTrip, SIDE_SCENARIO } from "./side-trip";
import {worksPowered} from './deep-rules';
import {heartJourney} from './heart-rooms';
import {escapeRoutesOpen,heartStopped,sealAuthority} from './heart-rules';
import { ROOMS } from "./rooms";
export type EndingChapter = { id: string; title: string; summary: string; details: string[] };
const unique = (lines: string[]) => [...new Set(lines)];
/** Read-only epilogue. Statements, AI advice and proposed effects are never evidence. */
export function journeyEnding(w: World, memory: JourneyMemory) {
  if (!w.won) return null;
  const events = memory.events;
  const describe = (e: JournalEvent) => e.key.startsWith("health:") && e.key.endsWith(":defeated") ? `${w.things.find(t => t.id === e.subjects[0])?.name ?? e.subjects[0]} was defeated.` : e.kind === "route" ? e.text.replace("The part stays fitted; you keep the tool.", "The part was fitted; the tool was not used up.") : e.text;
  const rescue = events.find(e => e.kind === "rescue");
  const rescueHistory = rescue ? events.slice(0, events.indexOf(rescue)).filter(e => e.subjects.includes("gary") && (e.kind === "promise" || e.key.startsWith("trade:") || e.key.startsWith("yielded:") || e.key.startsWith("disarmed:") || e.key === "health:gary:defeated")) : [];
  const chapters: EndingChapter[] = [{ id: "rescue", title: w.miloWaiting ? "Milo is still in the dungeon" : "Bringing Milo home", summary: w.miloWaiting ? `You reached the surface alone. ${waitingMessage(w,true)} Return to collect him when you are ready.` : rescue?.text ?? (w.scenario === SIDE_SCENARIO ? "Milo was already free when this practice began." : "You and Milo reached the surface together."), details: unique(rescueHistory.map(e => `Before the rescue: ${describe(e)}`)) }];
  const made = events.filter(e => e.kind === "construction");
  const battle = events.filter(e => e.kind === "combat" && (e.key.startsWith("yielded:") || e.key.startsWith("disarmed:") || e.key.endsWith(":defeated")));
  const routes = events.filter(e => e.kind === "route");
  const methods = [...made, ...battle, ...routes];
  if (methods.length) chapters.push({ id: "methods", title: "The way you made", summary: describe(methods[0]), details: unique(methods.slice(1).map(describe)) });
  if (sideTrip(w)) chapters.push({ id: "detour", title: "The optional detour", summary: w.visited.includes(5) ? "You explored the Supply Alcove and returned to Kevin’s stores." : "You reached the surface without visiting the Supply Alcove.", details: alcoveSupplies(w).map(t => `${t.name}: ${t.status}.`) });
  if(deeperJourney(w)&&w.visited.some(n=>n===6||n===7||n===8)){
    const thud=w.things.find(t=>t.id==='thud')!,harness=w.things.find(t=>t.id==='pens-harness')!;
    chapters.push({id:'below',title:'Below Echo’s gate',summary:heartJourney(w)&&w.room!==8?'The Old Lift carried your journey deeper.':w.visited.includes(8)?`You returned by the Old Lift ${worksPowered(w)?'with water power':'using its manual winch'}.`:'You found a route below Echo.',details:[w.visited.includes(6)?`The Flooded Works: ${worksPowered(w)?'the repaired pump and open sluice still power the lift':'water power is no longer running'}.`:'You did not enter the Flooded Works.',w.visited.includes(7)?`Thud: ${thud.tags.includes('bound')?'still bound':'freed'}; ${thud.tags.includes('friendly')?'willing to help':'not allied'}; harness ${harness.place==='thud'?'still with him':`left with ${harness.place}`}.`:'You did not enter the Beast Pens.']});
  }
  if(heartJourney(w)&&w.visited.some(n=>n>=9))chapters.push({id:'heart',title:'What became of the Heart',summary:`${escapeRoutesOpen(w)?'Emergency escape routes are open.':'Emergency escape routes remain closed.'} ${heartStopped(w)?w.things.find(t=>t.id==='heart-governor')!.tags.includes('broken')?'The machinery was stopped permanently.':'The machinery was stopped and can still be restarted.':'The machinery keeps running.'}`,details:[w.visited.includes(9)?'You entered the Broken Foundry. Its finite parts and your constructions remain where you left them.':'You did not enter the Broken Foundry.',w.visited.includes(10)?`You entered the Overseer’s Office. ${sealAuthority(w)?'An actual seal or registered order supplied control authority.':'No active seal authority remains.'}`:'You did not enter the Overseer’s Office.','Opening escape routes did not undo restraints or teleport anyone to safety. Your recorded rescues remain the actual rescues.']});
  const promises = [...w.agreements.map(a => ({ ...a, person: "gary", text: PROMISES[a.condition] })), ...(w.living?.debts ?? [])];
  const broken = unique(events.filter(e => e.kind === "promise" && e.key.endsWith(":broken")).map(e => e.key));
  const breaches = Math.max(broken.length, promises.filter(p => p.status === "broken").length);
  const kept = promises.filter(p => p.status === "kept").length;
  const state = { active: "Still owed", kept: "Kept", broken: "Broken", released: "Released by agreement" };
  const earlierBreaches = events.filter(e => e.kind === "promise" && e.key.endsWith(":broken") && !promises.some(p => e.key === `promise:${p.id}:broken` && p.status === "broken"));
  chapters.push({ id: "promises", title: "Your word", summary: promises.length ? `${kept} ${kept === 1 ? "promise" : "promises"} kept. ${breaches} ${breaches === 1 ? "breach" : "breaches"} recorded.` : "You made no recorded promises.", details: [...promises.map(p => `${w.things.find(t => t.id === p.person)?.name ?? p.person} · ${state[p.status]}: ${p.text}`), ...unique(earlierBreaches.map(e => `Earlier in the journey: ${e.text}`))] });
  const sent = w.reports.filter(r => r.status === "sent");
  const kinds = unique(sent.map(r => r.kind === "violence" ? "combat" : r.kind));
  chapters.push({ id: "echo", title: "What reached Echo", summary: sent.length ? `Echo received reports of ${kinds.join(", ")}.` : "No report reached Echo before you escaped.", details: w.reports.map(r => `${r.status === "sent" ? "Delivered to Echo" : r.status === "stopped" ? "Stopped before delivery" : "Not delivered when you escaped"}: ${r.detail}`) });
  return { turns: w.turn, rooms: new Set(w.visited.filter(n => n >= 0 && n !== ROOMS.length)).size, chapters };
}
