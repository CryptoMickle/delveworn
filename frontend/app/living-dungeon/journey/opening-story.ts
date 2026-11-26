import type { Resolution, World } from './engine';
import type { JourneyMemory } from './journal-memory';
import { characterCapabilities, looseMaterial } from './world-rules';
import { suggestMiloHold } from './milo-help';
import { miloIsPresent } from './milo-wait';
import { worksPowered } from './deep-rules';
import { journeyLost, opponents } from './combat';
import { roomDefinition } from './rooms';
import { hasLockedChain } from './restraint-description';

const localSpeaker = (world: World, id: string) => world.things.some(thing => thing.id === id && (thing.room === world.room || thing.room === 'party')) && characterCapabilities(world, id).canSpeak;
const availableMilo = (world: World) => !world.miloHome && miloIsPresent(world) && localSpeaker(world, 'milo');

/** Presentation only. These facts never create an item, permission or NPC action. */
export function firstOpeningScene(world: World): boolean {
  return Boolean(world.opening) && world.room === 0 && world.turn === 0 && world.visited.length === 1 && !world.won && !journeyLost(world) && availableMilo(world);
}

export function openingRoomStory(world: World): string | null {
  if (!world.opening || world.won || journeyLost(world)) return null;
  if (firstOpeningScene(world)) return 'Milo whispers, “The inspector. Finally. Please look disappointed.” Play along, refuse the role, or try something else.';
  if (world.room === 0) {
    if (!availableMilo(world)) return 'The Watch Room remembers what you changed. You decide what to do here next.';
    return world.things.find(thing => thing.id === 'milo')?.tags.includes('bound')
      ? 'Milo is still restrained. The shackle, the people and the exit can each be approached in your own way.'
      : 'Milo is free of his restraints. The people, belongings and exit remain as your choices left them.';
  }
  if (world.room === 1) return world.things.find(thing => thing.id === 'stores-door')?.tags.includes('broken')
    ? 'The loading ramp has collapsed. Kevin’s spare stock is finite; how you use it is your decision.'
    : 'The loading ramp has a crossing. Any materials you used still have their own place and purpose.';
  return null;
}

export function openingInspection(world: World, id: string): string[] {
  if (!world.opening || world.won || journeyLost(world)) return [];
  if (id === 'milo' && world.room <= 1 && availableMilo(world)) return [
    'Milo wants to keep his map. Its mistakes are annotated; he is not offering it as payment.',
    'Milo knows the old lift below can run on water power. He does not know whether its supply is working now.',
  ];
  if (id === 'kevin' && world.room === 1 && localSpeaker(world, 'kevin')) return [
    'Kevin knows from maintenance work that the old lift has a water-powered drive. Its present condition still needs checking.',
  ];
  if (id === 'stores-boards' && world.room === 1) return [openingMaterialChoice(world)].filter(Boolean);
  return [];
}

export function openingMaterialChoice(world: World): string {
  if (!world.opening || world.room !== 1) return '';
  const boards = world.things.find(thing => thing.id === 'stores-boards');
  if (!boards) return 'The spare ramp boards are no longer a separate supply. Check what you used or made; revisiting does not replace them.';
  const fitted = world.attachments.find(link => link.material === boards.id);
  if (fitted) return `The spare boards are fitted to ${world.things.find(thing => thing.id === fitted.target)?.name ?? 'a structure'}. The same boards cannot support something else at the same time.`;
  if (!looseMaterial(world, boards)) return 'The spare boards are not available as loose, intact stock. Inspect their condition and anything attached to them.';
  return 'The same finite boards could support the ramp or become part of a screen. Ask for what you need; you can also find another material or another way across.';
}

export function openingHelp(world: World): { observations: string[]; possibilities: string[] } | null {
  if (!world.opening || world.room > 1 || world.won || journeyLost(world)) return null;
  const observations: string[] = [], possibilities: string[] = [];
  if (world.room === 0) {
    const milo = world.things.find(thing => thing.id === 'milo');
    if (availableMilo(world) && milo?.tags.includes('bound')) observations.push('Milo’s locked shackle and the exit are separate obstacles. Inspect them and the things you carry without spending a turn.');
    if (localSpeaker(world, 'gary')) possibilities.push('Ask Gary what he wants, bargain over a specific thing, or give him a reason to look elsewhere. What he agrees to matters.');
    possibilities.push('Look for useful material properties: something rigid, flexible, noisy or able to work a lock. Tell Tilly how you want to use them.');
  } else {
    observations.push(openingMaterialChoice(world));
    if (localSpeaker(world, 'kevin')) possibilities.push('Ask Kevin about the ramp, a particular supply, or the machinery he maintains. A friendly conversation does not give away all his belongings.');
    possibilities.push('A repair, a safety line or another construction can change the crossing. Check the available materials and the risk before choosing.');
  }
  if (availableMilo(world) && characterCapabilities(world, 'milo').canMove && !opponents(world).length) possibilities.push('Milo can fetch an available loose item or help hold a gate with a suitable support. Inspect an item to see which help is possible; you can ask him to stop.');
  return { observations, possibilities };
}

export function miloGateOffer(world: World): string {
  if (!world.campaign || world.room !== 0 || world.won || journeyLost(world) || !availableMilo(world)) return '';
  const support = world.things.find(item => item.id === 'planks' && suggestMiloHold(world, item));
  return support ? ' Give me those planks and I can hold the gate for you.' : '';
}

/** Only committed changes trigger a remark; a claim in dialogue is not evidence. */
export function openingReaction(before: World, result: Resolution): string | null {
  const after = result.world;
  if (!before.opening || !after.opening || after.turn === before.turn || after.won || journeyLost(after)) return null;
  if (!worksPowered(before) && worksPowered(after)) return 'Water power now reaches the old lift. That old connection still works.';
  if (before.room > 1 || after.room > 1) return null;
  const oldMilo = before.things.find(thing => thing.id === 'milo'), milo = after.things.find(thing => thing.id === 'milo');
  if (oldMilo?.tags.includes('bound') && milo && !milo.tags.includes('bound') && availableMilo(after)) return hasLockedChain(before, oldMilo) ? 'One gnome, unchained. What now?' : 'One gnome, unbound. What now?';
  if (after.things.find(thing => thing.id === 'key')?.place === 'gary' && after.agreements.some(agreement => agreement.condition === 'return-key' && agreement.status === 'kept' && before.agreements.some(prior => prior.id === agreement.id && prior.status === 'active'))) return 'Returned, as promised.';
  if (after.agreements.some(agreement => agreement.status === 'broken' && before.agreements.some(prior => prior.id === agreement.id && prior.status === 'active')) || after.living?.debts.some(debt => debt.status === 'broken' && before.living?.debts.some(prior => prior.id === debt.id && prior.status === 'active'))) return 'That promise is broken now. The next choice is still yours.';
  const made = after.things.find(thing => thing.kind === 'object' && thing.id.startsWith('made-') && !before.things.some(prior => prior.id === thing.id));
  if (made) return `Your ${made.name}. Those parts have a new job now.`;
  if (after.things.some(thing => thing.id === 'stores-door' && thing.tags.includes('open') && !thing.tags.includes('broken')) && after.attachments.some(link => link.material === 'stores-boards' && link.target === 'stores-door') && !before.attachments.some(link => link.material === 'stores-boards' && link.target === 'stores-door')) return 'A way across. The boards will have to stay here.';
  return null;
}

export function openingGoalNote(world: World) {
  return world.opening ? world.living?.notes.findLast(note => /^My goal:\s*\S/i.test(note.text)) : undefined;
}
export function openingSavedGoal(world: World): string | null {
  return openingGoalNote(world)?.text.replace(/^My goal:\s*/i, '') ?? null;
}

export function openingPendingWarning(world: World): string | null {
  if (!world.opening || world.won || journeyLost(world)) return null;
  if (world.opening.gary.state === 'warned' && localSpeaker(world, 'gary')) return 'Gary will inspect the workbench after your next attempt unless you change the situation.';
  if (world.opening.kevin.state === 'warned' && localSpeaker(world, 'kevin')) return 'Kevin will guard the unused hammer and boards after your next attempt unless you change the situation.';
  return null;
}

export function openingResume(world: World, memory: JourneyMemory) {
  return {
    place: roomDefinition(world.room).name,
    event: memory.events.findLast(event => event.important && event.kind !== 'attempt')?.text ?? 'No major outcome is recorded yet.',
    goal: openingSavedGoal(world),
  };
}
