import { campaignArrival } from "./campaign-arrival";
import { thudEscortDescription } from "./sword-custody";
import type { Proposal, Resolution, World } from './engine';
import type { JourneyMemory } from './journal-memory';
import { isNpcUnshackle } from "./npc-unshackle";
import { characterCapabilities, looseMaterial } from './world-rules';
import { journeyLost, opponents, vitality } from './combat';
import { liftReady, worksCrossing, worksPassable, worksPowered } from './deep-rules';
import { escapeRoutesOpen, forgeReady, foundryCooled, heartStopped, sealAuthority } from './heart-rules';
import { roomDefinition } from './rooms';
import { miloIsPresent } from './milo-wait';
import { openingPendingWarning, openingSavedGoal } from './opening-story';
import { loadingRampState } from './repair-description';
import { itemOwner } from './item-agreements';
import { hasLockedChain } from './restraint-description';

export type CampaignLine = { speaker?: string; text: string };
export type CampaignReaction = CampaignLine & { id: string };
export type CampaignGuidance = { observations: string[]; possibilities: string[] };
export type CampaignEnding = { status: 'won' | 'lost'; title: string; introduction: string; reaction: string | null; facts: string[] };
const enabled = (w: World) => w.campaign?.version === 1;
const thing = (w: World, id: string) => w.things.find(t => t.id === id);
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === 'party'));
const speakerHere = (w: World, id: string) => !!local(w, id) && characterCapabilities(w, id).canSpeak && (id !== 'milo' || !w.miloHome);
const miloHere = (w: World) => miloIsPresent(w) && speakerHere(w, 'milo');
const learned = (w: World, fact: string) => !!w.campaign?.knowledge.some(k => k.fact === fact);
const playing = (w: World) => enabled(w) && !w.won && !journeyLost(w);
const intactLocal = (w: World, id: string) => { const t = local(w, id); return !!t && !t.tags.some(tag => tag === 'broken' || tag === 'burning'); };
const delivered = (w: World) => w.reports.filter(r => r.status === 'sent');

/** Observable current situations, never a recipe or an unplayed remote scene. */
export function campaignRoomStory(w: World): string | null {
  if (!playing(w)) return null;
  switch (w.room) {
    case 0: {
      const milo = local(w, 'milo'), gary = local(w, 'gary');
      if (w.turn === 0 && miloHere(w) && milo?.tags.includes('bound')) return 'Milo whispers, “The inspector. Finally. Please look disappointed.” His chain is real. The role is yours to accept, refuse or replace with an idea of your own.';
      const prisoner = milo?.tags.includes('bound') ? 'Milo is still held by the iron chain.' : milo ? 'Milo is free of the chain.' : 'The place where Milo was held is empty.';
      return `${prisoner} ${gary && characterCapabilities(w, 'gary').canWatch ? w.garyPermission ? 'Gary has granted the passage you agreed on.' : 'Gary has not granted passage.' : 'The gate and the belongings remain as you left them.'}`;
    }
    case 1: {
      const ramp = loadingRampState(w);
      return ramp === 'broken' ? 'Kevin’s loading ramp has collapsed beyond the gate. His spares could get you through—but he has a workplace to put back together too.'
        : ramp === 'rope' ? 'Your secured line hangs across the broken ramp. It offers a way past the wreckage, with the line left behind.'
        : 'The repaired loading ramp crosses the gap. Part of what you brought is now holding Kevin’s workplace together.';
    }
    case 5: {
      const supplies = w.things.filter(t => t.room === 5 && t.kind === 'object' && t.tags.includes('portable') && looseMaterial(w, t));
      return supplies.length ? 'Loose materials lie in a quiet corner beyond Kevin’s stores. For a moment, there is nobody here to bargain with.' : 'The loose supplies are gone. The quiet corner leads back to Kevin’s stores.';
    }
    case 2: {
      const witness = local(w, 'witness');
      const observer = witness && characterCapabilities(w, 'witness').canWatch && !witness.tags.some(tag => ['bound', 'distracted', 'friendly'].includes(tag)) ? 'Miss Morgue watches the passage. The archive gives her somewhere to write down what she sees.' : 'The archive holds the traces of what happened here.';
      const record = intactLocal(w, 'archive-thud-record') ? !learned(w, 'thud-record') ? ' A dated intake record is here to examine.' : !learned(w, 'thud-clasp') ? ' A maintenance note on the intake record remains unread.' : '' : '';
      return observer + record + (w.courier && w.reports.some(r => r.status === 'pending') ? ` ${w.courier.message}` : ' The conduit connects this room to the Chairman’s threshold.');
    }
    case 3: {
      const knowledge = delivered(w);
      const record = knowledge.length ? `Delivered reports gave the Chairman an account of ${[...new Set(knowledge.map(r => r.kind))].join(', ')}.` : 'No report reached the Chairman. He has no reported account of your earlier tricks.';
      const gate = local(w, 'echo-door')?.tags.includes('open') ? 'The gate is already open. The surface and the passages below are different choices.' : 'A closed gate separates you from the paths beyond.';
      return `${record} ${gate}`;
    }
    case 6:
      return worksPowered(w) ? 'Water runs through the repaired pump and away through the open sluice. Beyond the drained passage, the lift has power.'
        : worksPassable(w) ? 'The passage is drained. The water drive is not running.'
        : worksCrossing(w) ? 'Your secured crossing spans the floodwater. Below it, the water drive remains still.'
        : 'Floodwater covers the onward passage. A pump and a heavy sluice connect channels that lead away into the dark.';
    case 7: {
      const thud = local(w, 'thud');
      if (w.thudHome) return 'Thud’s place in the pens is empty. This time, he left under his own power.';
      if (!thud) return 'The pens and the belongings left here remain. Thud is not in this room.';
      if (!characterCapabilities(w, 'thud').canSpeak) return 'Thud has been defeated. The pens are quiet.';
      return thud.tags.includes('bound') ? 'An iron clasp holds Thud in the pen. He wears a hauling harness, but there is a person here before there is anything useful to take.' : 'Thud is free of the clasp. The pen is still around him; the way home is still ahead.';
    }
    case 8: {
      const manual = !!local(w, 'lift-winch') && !local(w, 'lift-winch')!.tags.includes('broken');
      const power = worksPowered(w);
      const state = power && manual ? 'The water drive turns, and the repaired hand winch is ready too.' : power ? 'Water turns the lift drive. The hand winch is still damaged.' : manual ? 'The repaired hand winch gives the lift a working drive.' : 'The lift waits in its shaft. Neither the water drive nor the damaged hand winch can raise it yet.';
      return state + (intactLocal(w, 'lift-route-plan') && !learned(w, 'lift-plan') ? ' A routing plan is fixed beside the machinery.' : '') + (liftReady(w) ? ' The lift can take you home. The passages below can wait, if you want them to.' : '');
    }
    case 9:
      return forgeReady(w) ? 'The forge is repaired and cool enough to work. Something made here could leave the dungeon with you.' : foundryCooled(w) ? 'Cooling water reaches the forge, but its cracked fittings still need attention.' : 'Heat presses out from the forge. Beside it sits a cooling basin; beyond it, the route continues.';
    case 10: {
      const seal = local(w, 'control-seal');
      const fitted = w.attachments.some(a => a.material === 'control-seal' && a.target === 'office-register');
      return fitted ? sealAuthority(w) ? 'The control seal sits in the register. Its wire carries the order onward to the Heart.' : 'The seal sits in the register, but damage has left it unable to authorise the Heart.'
        : seal && ['player', 'milo'].includes(seal.place) ? 'The control seal travels with your party now. The wired register stands without it.'
        : speakerHere(w, 'overseer') ? 'The Overseer is here. His office is built around a wired register leading to the Heart.'
        : 'The office still holds its wired register. The route beyond leads to the Heart.';
    }
    case 11: {
      const routes = escapeRoutesOpen(w) ? 'The manifold stands open. Four emergency routes are available.' : 'The escape manifold is closed.';
      const governor = thing(w, 'heart-governor');
      const machinery = governor?.tags.includes('broken') ? 'The broken governor has silenced its machinery for good.' : heartStopped(w) ? 'The governor is still intact. Its machinery is silent, waiting to be restarted.' : 'The governor keeps its machinery turning.';
      return `${routes} ${machinery} The route home is already open.`;
    }
    default: return null;
  }
}

export function campaignRoomGoal(w: World): string | null {
  if (!playing(w)) return null;
  const own = openingSavedGoal(w);
  if (own) return own;
  if (opponents(w).length) return 'Guard, strike or break away before moving on.';
  const captive = local(w, 'milo');
  const watchGoal = captive?.tags.includes('bound')
    ? local(w, 'key')?.place === 'gary' ? 'Free Milo from the chain. Gary carries the Iron key.' : 'Free Milo from the chain with the Iron key or a suitable tool.'
    : local(w, 'door')?.tags.includes('open') ? 'The gate is open. Head to Kevin’s stores when ready.' : 'Open the gate to continue to Kevin’s stores.';
  const goals: Record<number, string> = {
    0: watchGoal,
    1: loadingRampState(w) === 'broken'
      ? 'Cross the collapsed ramp to reach the Archive. Repair it with boards and a tool, or secure a line.'
      : 'The ramp is passable. Head to the Listening Archive or explore the stores.',
    2: local(w, 'archive-door')?.tags.includes('open')
      ? 'The gate is open. Leave for Echo’s Threshold or examine the record.'
      : 'Get past Miss Morgue. Close the conduit if you want to stop pending reports from reaching Echo.',
    3: local(w, 'echo-door')?.tags.includes('open')
      ? 'The gate is open. Take the surface exit or explore the lower floors.'
      : 'Get Echo to open the gate or find your own way through.',
    5: 'Gather a spare if you need one. The inside latch leads back to Kevin.',
    6: worksCrossing(w) || worksPassable(w)
      ? 'Find a lasting crossing, then head to the Old Lift. Repair the pump if you want water power.'
      : 'Turn the sluice or secure a safety line to get past the floodwater.',
    7: w.thudHome ? 'Thud has reached the surface. Use the onward passage to reach the Old Lift.'
      : local(w, 'thud')?.tags.includes('bound') ? 'Free Thud with a tool, or keep moving toward the Old Lift.'
      : 'Ask Thud about his harness or head to the Old Lift.',
    8: liftReady(w) ? 'The lift is a working way home. Ride to the surface or descend farther.'
      : 'Power the lift from the Works or fix its hand winch.',
    9: forgeReady(w) ? 'The forge works. Shape a tool for the Heart or take the onward passage.'
      : 'Cool and repair the forge to make a tool, or continue without one.',
    10: 'Ask the Overseer about the control seal, or take the onward passage to the Heart.',
    11: 'Use the Heart’s controls if you can, or take the open route to the surface.',
  };
  return goals[w.room] ?? null;
}

/** Optional help separates observations from invitations; nothing is sent or spent. */
export function campaignGuidance(w: World): CampaignGuidance | null {
  if (!playing(w)) return null;
  const observations: string[] = [], possibilities: string[] = [];
  const story = campaignRoomStory(w); if (story) observations.push(story);
  const invitations: Record<number, string[]> = {
    0: ['Ask what matters to Gary, examine the chain, or think about what could draw his attention elsewhere.'],
    1: ['Consider what you want to carry onward and what you are willing to leave doing a job here.', 'A construction made before Miss Morgue sees you is not automatically a witnessed construction. Its later use can still be seen.'],
    2: ['Read what is actually available, ask Miss Morgue about her record, or consider who can see your next action.'],
    3: ['A concrete offer, changed circumstances or an unexpected physical approach can matter. No single payment is required.'],
    5: ['Inspect a material’s properties. You can try a construction here, take a useful piece, or leave without collecting anything.'],
    6: ['Consider a crossing and a working water drive separately. Ask what your proposed support would keep doing after you leave.'],
    7: ['Ask Thud what he wants. Taking his harness, freeing him and offering a checked way home are different actions.'],
    8: ['You can examine the machinery, revisit someone, take a working route home or investigate below.'],
    9: ['Describe the purpose of the thing you want to make. Its actual materials and construction determine what it can do.'],
    10: ['Ask what the Overseer would agree to, or inspect the source of his authority. Carrying the seal is not owning it; fitting it leaves it in the register. A loan is not a gift.'],
    11: ['Inspect a control to learn its scope. Opening routes, stopping machinery and breaking a governor are separate decisions.'],
  };
  possibilities.push(...(invitations[w.room] ?? []));
  if (miloHere(w) && characterCapabilities(w, 'milo').canMove && !opponents(w).length) possibilities.push('You can ask Milo to help with a concrete task, stay close or wait here. His presence does not complete a task by itself.');
  if (w.room === 8 && learned(w, 'lift-plan')) observations.push('The routing plan identifies four emergency passages controlled at the Heart. Learning that is not opening them.');
  if (w.room === 9 && worksPowered(w) && learned(w, 'lift-plan')) observations.push('The waterworks already supply cooling. Your goal may not require making another tool.');
  return { observations, possibilities };
}

/** Core calls this only for a real edge and stores the returned line once. */
export function campaignEventText(id: string, before: World, after: World, proposal?: Proposal): CampaignLine | null {
  if (!enabled(before) || !enabled(after)) return null;
  const speak = (speaker: string, text: string): CampaignLine | null => speakerHere(after, speaker) ? { speaker, text } : null;
  switch (id) {
    case 'milo-freed': {
      const captive = thing(before, 'milo');
      if (!captive?.tags.includes('bound') || thing(after, 'milo')?.tags.includes('bound')) return null;
      if (!hasLockedChain(before, captive)) return speak('milo', 'My wrists are free. I would like to keep them that way.');
      const release = proposal?.effects.find(e => e.target === 'milo' && (isNpcUnshackle(e) || e.kind === 'unshackle' || e.kind === 'tag' && e.tag === 'bound' && !e.enabled));
      const tool = release && (isNpcUnshackle(release) || release.kind === 'unshackle') ? release.materials[0] : undefined;
      const text = tool === 'key' ? 'A lock. A key. I was making that much more complicated.'
        : tool === 'equipped-sword' ? 'I thought swords were for making prisoners. That is a much better use.'
        : tool === 'planks' ? 'Wood against iron. I am glad you did not ask my opinion first.'
        : tool ? 'I like that tool much better from this side of the chain.'
        : 'I had a plan for the chain. Yours worked first.';
      return speak('milo', text);
    }
    case 'milo-promise': return after.room === 1 && miloHere(after) && !thing(after, 'milo')?.tags.includes('bound') && !opponents(after).length ? speak('milo', 'I told Thud I would find a way out. They caught me checking exits. He was in the Beast Pens when I last saw him. Now I keep thinking about home.') : null;
    case 'kevin-repaired': return thing(before, 'stores-door')?.tags.includes('broken') && !thing(after, 'stores-door')?.tags.includes('broken') ? speak('kevin', 'A loading ramp again. I can use my stores now.') ?? { text: 'The loading ramp works again. The part you fitted stays with it.' } : null;
    case 'thud-met': {
      if (after.room !== 7 || before.visited.includes(7) || thing(before, 'thud')?.tags.includes('bound') && !thing(after, 'thud')?.tags.includes('bound')) return null;
      return speak('thud', learned(after, 'milo-promise') && miloHere(after) && !opponents(after).length
        ? 'Milo. You came back. Tell me you found more than another corridor.'
        : thing(after, 'thud')?.tags.includes('bound') ? 'They call this a beast pen. I would rather it was an empty one.' : 'I decide what I carry, and where I go.');
    }
    case 'thud-freed': {
      if (!thing(before, 'thud')?.tags.includes('bound') || thing(after, 'thud')?.tags.includes('bound')) return null;
      if (learned(after, 'milo-promise') && miloHere(after) && speakerHere(after, 'thud') && !opponents(after).length) return speak('milo', 'One clasp down, Thud. I have not forgotten what I promised.');
      return speak('thud', 'That is the clasp dealt with. I would like a way out, not another job.');
    }
    case 'lift-ready': return after.room === 8 && liftReady(after) ? { text: worksPowered(after) ? 'The lift has water power. The way home is now something you can use.' : 'Your repaired hand winch can raise the lift. The way home is now something you can use.' } : null;
    case 'milo-home': return !before.miloHome && after.miloHome ? { text: 'Milo takes the checked route home. He is no longer travelling at your side.' } : null;
    case 'thud-home': return !before.thudHome && after.thudHome ? { text: `Thud leaves by ${after.thudHome.route === 'emergency' ? 'the emergency passage' : after.thudHome.liftPower === 'manual' ? 'the repaired hand lift' : 'the water-powered lift'}. He reaches the surface; his fitted or borrowed equipment stays where it belongs.` } : null;
    case 'manifold-opened': return !escapeRoutesOpen(before) && escapeRoutesOpen(after) ? { text: 'Emergency passages open from the Works, Pens, Foundry and Office. A route is available; anyone still held must still be freed and choose to leave.' } : null;
    case 'surface-reached': return !before.won && after.won ? { text: 'Daylight. The route you chose brought you out.' } : null;
    case 'water-power': return !worksPowered(before) && worksPowered(after) && after.room === 6 ? { text: 'Water runs through the repaired pump. A working drive, not just a drained passage, is what you leave behind.' } : null;
    case 'report-delivered': return delivered(after).length > delivered(before).length ? { text: 'A report reached the Chairman. The part of your story it carries is no longer private.' } : null;
    case 'hammer-gift': return itemOwner(before, 'hammer') !== 'player' && itemOwner(after, 'hammer') === 'player' && after.living?.gifts?.hammer?.reason === 'ramp-and-return' ? speak('kevin', 'You fixed the ramp and brought my hammer back. Keep the spare. This time, it is yours.') : null;
    case 'seal-authority': return !sealAuthority(before) && sealAuthority(after) ? { text: 'The actual seal now supplies authority at the Heart. Custody, ownership and any promises remain separate.' } : null;
    case 'forged-tool': {
      const made = after.things.find(t => !before.things.some(old => old.id === t.id) && after.living?.functions[t.id]?.some(f => f === 'heat-guard' || f === 'heavy-pry'));
      if (!made) return null;
      const use = after.living!.functions[made.id].includes('heat-guard') ? 'protect your hands at the Heart’s hot controls' : 'support a risky attempt to break the Heart’s governor';
      return { text: `${made.name} can ${use}. The name is yours; the function comes from the work and materials.` };
    }
    default: return null;
  }
}

const eventPriority: Record<string, number> = { 'surface-reached': 100, 'thud-home': 95, 'milo-home': 95, 'milo-promise': 90, 'thud-record-read': 90, 'thud-clasp-read': 91, 'lift-plan-read': 90, 'report-delivered': 85, 'manifold-opened': 80, 'hammer-gift': 75, 'forged-tool': 70, 'seal-authority': 70 };
/** Select an already journalled new event; speech claims alone never qualify. */
export function campaignReaction(before: World, result: Resolution): CampaignReaction | null {
  const after = result.world;
  if (!enabled(before) || !enabled(after) || journeyLost(after)) return null;
  const old = new Set(before.campaign!.events.map(e => e.id));
  const events = after.campaign!.events.filter(e => !old.has(e.id) && (!e.speaker || speakerHere(after, e.speaker)));
  const event = events.sort((a, b) => (eventPriority[b.id] ?? 50) - (eventPriority[a.id] ?? 50) || b.turn - a.turn)[0];
  return event ? { id: event.id, text: event.text, ...(event.speaker ? { speaker: event.speaker } : {}) } : null;
}

export function campaignResume(w: World, memory: JourneyMemory): { place: string; event: string; goal: string | null; warnings: string[]; agreements: string[] } | null {
  if (!enabled(w)) return null;
  const last = w.campaign!.events.at(-1);
  const warning = openingPendingWarning(w);
  const latestOutcome = memory.events.findLast(e => e.important && e.kind !== 'attempt');
  const latest = latestOutcome && (!last || latestOutcome.turn > last.turn) ? latestOutcome.text : last?.text ?? latestOutcome?.text;
  const warnings = warning ? [warning] : [];
  if (w.room === 3 && w.echoReserve?.phase === 'warned') warnings.push(w.echoReserve.message);
  if (w.reports.some(r => r.status === 'pending') && w.courier) warnings.push(w.courier.message);
  const agreements: string[] = w.agreements.filter(a => a.status === 'active').map(a => a.condition === 'return-key' ? 'Return Gary’s key intact before leaving the Watch Room.' : a.condition === 'no-fire' ? 'Start no new fires until the expedition ends.' : 'Do not bind Gary during this expedition.');
  for (const debt of w.living?.debts.filter(d => d.status === 'active') ?? []) {
    const person = thing(w, debt.person)?.name ?? debt.person;
    const item = debt.item ? thing(w, debt.item)?.name ?? debt.item : '';
    agreements.push(debt.condition === 'return-item' ? `Return ${item || 'the borrowed item'} to ${person} before escape.` : debt.condition === 'bring-item' ? `Bring ${item || 'the agreed item'} to ${person} before escape.` : debt.condition === 'no-fire' ? `Your no-fire promise to ${person} still applies.` : `Your promise not to attack ${person} still applies.`);
  }
  return { place: w.won ? 'The surface' : roomDefinition(w.room).name, event: latest ?? 'No major change has been recorded yet.', goal: openingSavedGoal(w), warnings, agreements: [...new Set(agreements)] };
}

/** A short ending uses current people and actual results, without assigning morality. */
export function campaignEnding(w: World): CampaignEnding | null {
  if (!enabled(w) || !w.won && !journeyLost(w)) return null;
  if (journeyLost(w)) return { status: 'lost', title: vitality(w, 'player').health === 0 ? 'Your journey ends here.' : 'Milo has fallen.', introduction: vitality(w, 'player').health === 0 ? 'Your wounds stop you before the surface. The changes you made remain in this journey’s record.' : 'Milo cannot continue. This journey has ended; what happened is kept in your journal.', reaction: null, facts: ['Read this journey’s journal before starting another approach.'] };
  const facts: string[] = [];
  const withMilo = !w.miloHome && !w.miloWaiting && miloHere(w);
  const introduction = withMilo ? 'In daylight, Milo unfolds his map. This time, the line back to the surface is one you actually followed.' : w.miloHome ? 'You step into daylight. Milo made it home before you.' : 'You step into daylight on your own.';
  if (w.miloWaiting) facts.push(`Milo is still waiting in ${roomDefinition(w.miloWaiting.room).name}.`);
  else if (!withMilo && !w.miloHome && thing(w, 'milo')) facts.push('Milo did not accompany you to the surface.');
  if (thudEscortDescription(w)) facts.push(thudEscortDescription(w)!);
  else if (w.thudHome) facts.push(`Thud reached the surface through ${w.thudHome.route === 'emergency' ? 'the emergency passage you opened' : w.thudHome.liftPower === 'manual' ? 'the repaired manual lift' : 'the water-powered lift'}.`);
  else if (w.visited.includes(7)) facts.push(vitality(w, 'thud').health === 0 ? 'Thud was defeated in the pens.' : thing(w, 'thud')?.tags.includes('bound') ? 'Thud remains held in the pens.' : 'Thud is free of his clasp and remains in the pens.');
  else if (learned(w, 'thud-record') || learned(w, 'milo-promise')) facts.push('You did not visit Thud. The account you learned did not establish his current condition.');
  const toll = Object.entries(w.living?.gifts ?? {}).find(([, deed]) => deed.to === 'echo' && deed.gateService === 'echo-door');
  if (toll) facts.push(`You paid ${thing(w, toll[0])?.name ?? 'your agreed item'} for the Chairman’s actual gate opening.`);
  else if (w.agreements.some(a => a.condition === 'return-key' && a.status === 'kept')) facts.push('Gary’s key was returned under your agreement.');
  if (w.room === 8) facts.push(worksPowered(w) ? 'The water-powered lift carried you out.' : 'The repaired manual lift carried you out.');
  if (w.visited.includes(11)) {
    facts.push(escapeRoutesOpen(w) ? 'The four emergency routes remain open.' : 'The emergency routes are closed.');
    facts.push(thing(w, 'heart-governor')?.tags.includes('broken') ? 'The governor remains broken and its machinery permanently stopped.' : heartStopped(w) ? 'The machinery is stopped. Its intact governor can still be restarted.' : 'The machinery is still running.');
  }
  const reaction = withMilo ? 'Milo: “I am marking this route in ink.”' : null;
  return { status: 'won', title: 'You found your way.', introduction, reaction, facts };
}

export function campaignStoryContext(w: World) {
  if (!enabled(w)) return undefined;
  return { ...(campaignArrival(w) ? { arrival: campaignArrival(w) } : {}), situation: campaignRoomStory(w), suggestedGoal: campaignRoomGoal(w), playerGoal: openingSavedGoal(w), knownAccounts: w.campaign!.knowledge, guidance: campaignGuidance(w), ending: campaignEnding(w) };
}

export const CAMPAIGN_STORY_INSTRUCTIONS = `
This is the opt-in campaign. When world.campaignStory.arrival is present, its exact speaker lines have introduced the scene: Milo offered an inspector bluff and Gary asked what the visitor is here to inspect. Interpret an immediate short reply such as "the locks" as an answer to Gary, not an unexplained new task. The player can reject the role ("I am not an inspector"), play along, or ignore it and attempt something physical. Never force an inspector role, credentials, password or opening script. These authored lines are scene context, not player words, consent, an accepted goal or a saved event; the latest actual conversation takes precedence over the arrival. Use campaign knowledge as attributed accounts, not remote current knowledge. Milo's promise belongs to Milo; learning it never creates the player's debt or a required rescue. Do not reveal it before the campaign records its local source. The dated intake entry and its maintenance note establish only what their learned accounts say was recorded then; the note is not known until explicitly read. They never establish Thud’s current condition or guarantee that a proposed tool works now. Learning a routing plan does not open routes. Nobody absent, home or defeated speaks here. Respect original identities: Miss Morgue (Witness) and The Chairman Below (Echo).
When recounting established campaign history, keep each source separate: an NPC may paraphrase only what their recorded account establishes as firsthand, and must attribute details learned from a document to that document. Do not add temporal order, causal links or observed conditions that those accounts do not state, including implied earlier states; preserve such gaps as unknown instead of connecting them into new history.
Keep unsolicited descriptions short and observable. Questions about a situation get observations; questions for ideas get possibilities; a request for exact steps may get a direct explanation. Never turn optional guidance into an action or an accepted promise. Player goals and corrections can guide suggestions without changing historical facts. A good shortcut may skip a scene, spare everyone or end the journey early. Do not add a new obstacle, fee or guilt to recover a skipped scene.
The surface is a complete ending. The lift can get Thud home without the Heart. Opening emergency routes does not free restraints or teleport anyone. The governor affects its own machinery, not water power, the lift or cooling. Seal authority is physical and is not technically limited by the wording of a promise. Distinguish custody, ownership and accepted terms. No generic praise after each action and no extra response just to repeat a stored campaign reaction.
`;
