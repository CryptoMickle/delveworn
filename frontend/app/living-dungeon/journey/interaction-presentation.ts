import type { CharacterActing } from './character-motion';
import type { Thing, World } from './engine';
import type { RoomBeat } from './room-events';
import { CHARACTER_ART_SCALE, PROP_SCALE, visibleActorHeight, type SceneCharacter } from '../scene-scale';
import { floorScale, type Point } from './navigation';
import { isMountedTorch } from './rooms';
import { displayPropSize } from './prop-shape';
import { discoveryProp, discoveryWallMount } from './discovery-scene';

/** Presentation anchors use the same perspective as the painted actors. */
export function interactionHand(feet: Point, actor: string, toward: Point): Point {
  const size = CHARACTER_ART_SCALE[actor as SceneCharacter];
  if (!size) return feet;
  const height = visibleActorHeight(size.height * floorScale(feet), feet.top) / 6.67;
  const direction = toward.left < feet.left ? -1 : 1;
  return { left: feet.left + direction * height * size.aspect * .16 * .667, top: feet.top - height * .43 };
}
export function interactionTarget(feet: Point, thing?: Thing, world?: World): Point {
  if (!thing || thing.kind === 'person') return feet;
  const mount = world && discoveryWallMount(world, thing.id);
  if (mount) return { left: mount.left, top: mount.top - discoveryProp(thing, world)!.height / 6.67 * .45 };
  const height = isMountedTorch(thing) ? 94 : /(?:door|gate|hatch|return)/.test(thing.id) ? 130 : 42;
  return { left: feet.left, top: feet.top - height / 6.67 * .45 };
}
export function characterInteraction(beat: RoomBeat | null, actor: string): CharacterActing | undefined {
  if (beat?.source === actor && (beat.kind === 'strike' || beat.kind === 'damage' && beat.cause === 'melee' && actor !== 'player')) return 'swinging';
  const action = beat?.interaction;
  if (!action) return undefined;
  if (action.kind === 'conversation') {
    if (action.actor === actor) return 'speaking';
    if (action.partner === actor || action.target === actor) return 'listening';
    return undefined;
  }
  if (action.kind === 'handover' || action.kind === 'place') {
    if (action.gesture === 'fall') return undefined;
    if (action.gesture === 'take') return action.partner === actor ? 'reaching' : undefined;
    if (action.actor === actor) return action.gesture === 'pickup' ? 'reaching' : 'offering';
    if (action.partner === actor || action.target === actor) return 'receiving';
    return undefined;
  }
  if (action.kind === 'contact') {
    return action.actor === actor || action.partner === actor || action.target === actor ? 'contact' : undefined;
  }
  if (action.kind === 'repair' && action.partner === actor) return 'working';
  if (action.actor !== actor) return undefined;
  if (action.kind === 'pour') return 'pouring';
  if (action.kind === 'craft' || action.kind === 'repair') return 'working';
  if (action.kind === 'read') return 'reading';
  return 'reaching';
}
export function interactionReaction(beat: RoomBeat | null, actor: string): string | undefined {
  // Tilly speaks through her own portrait, not the adventurer's painted body.
  if (beat?.kind === 'speech' && beat.name === 'Tilly') return undefined;
  if (beat?.target === actor) return beat.kind;
  if (beat?.kind === 'transfer' && beat.interaction?.gesture === 'take' && beat.interaction.actor === actor) return undefined;
  if (beat?.kind === 'transfer' && beat.interaction?.kind === 'handover' &&
      [beat.interaction.actor, beat.interaction.partner, beat.interaction.target].includes(actor)) return 'handover';
  return undefined;
}
export function interactionMaterialWidth(thing: Thing): number {
  if (thing.id === 'equipped-sword') return 7;
  if (thing.water !== undefined) return 4.5;
  if (thing.tags.includes('cloth')) return 7;
  if (thing.tags.includes('wooden')) return 8;
  return 5;
}
/** A floor landing replaces the static prop without a size or position jump. */
export function interactionLandingSize(thing: Thing, world: World) {
  const size = thing.water !== undefined ? PROP_SCALE.jug : thing.id === 'bell' ? PROP_SCALE.bell : displayPropSize(thing, world.living?.functions[thing.id]);
  return { width: size.height * size.aspect / 10, aspect: size.aspect };
}
export function interactionAnchors(beat: RoomBeat, world: World) {
  const action = beat.interaction!;
  const fromFeet = action.from ?? beat.from ?? beat.point;
  const toFeet = action.to ?? beat.point;
  const target = world.things.find(thing => thing.id === action.target);
  const fromPerson = world.things.find(thing => thing.id === action.actor)?.kind === 'person';
  const receiver = action.gesture === 'pickup' ? action.actor : action.partner ?? (action.kind === 'handover' ? action.materials?.[0]?.place : undefined);
  const receiverThing = receiver ? world.things.find(thing => thing.id === receiver && thing.kind === 'person') : undefined;
  const toPerson = target?.kind === 'person' ? target : receiverThing;
  if (action.kind === "craft" || action.kind === "consume") {
    const hand = interactionHand(fromFeet, action.actor, toFeet);
    return { from: hand, to: action.kind === 'consume' ? { ...hand, top: hand.top - 2 } : hand };
  }
  return {
    from: action.gesture === 'pickup' ? interactionTarget(fromFeet, action.materials?.[0], world) : fromPerson ? interactionHand(fromFeet, action.actor, toFeet) : interactionTarget(fromFeet, world.things.find(thing => thing.id === action.actor), world),
    to: action.kind === 'place' ? toFeet : toPerson ? interactionHand(toFeet, toPerson.id, fromFeet) : interactionTarget(toFeet, target, world),
  };
}
