import type { World } from './engine';
import type { RoomBeat } from './room-events';
import type { JourneySoundCue } from './sound-palette';
import { here } from './engine';
import { worksPassable, worksPowered } from './deep-rules';

/** Translate confirmed presentation beats, never a proposal or imagined outcome. */
export function soundForBeat(beat: RoomBeat): JourneySoundCue[] {
  if (beat.route) return []; // Footfalls use the actual movement clock.
  const item = beat.item ?? beat.frame?.things.find(t => t.id === beat.target);
  const weapon = beat.weapon ? beat.frame?.things.find(t => t.id === beat.weapon) : undefined;
  const metalWeapon = beat.weapon === 'equipped-sword' || !!weapon?.tags.includes('metal') || !!beat.item && beat.item.id === beat.weapon && beat.item.tags.includes('metal');
  switch (beat.kind) {
    case 'sound': return [beat.target === 'bell' || item?.name.toLowerCase().includes('bell') ? 'bell' : 'handover'];
    case 'free': return /unlock|iron key/i.test(beat.text) ? ['key-lock', 'chain-fall'] : /chain|clasp/i.test(beat.text) ? ['chain-fall'] : ['handover'];
    case 'open': return [beat.target === 'heart-governor' ? 'machine-start' : 'door-open'];
    case 'closed': return [beat.target === 'heart-governor' ? 'machine-stop' : 'door-close'];
    case 'transfer': case 'craft': case 'bound': case 'disguised': return ['handover'];
    case 'quiet': return item?.kind === 'object' ? ['handover'] : [];
    case 'strike': return [metalWeapon ? 'sword-swing' : 'material-throw'];
    case 'damage': return beat.cause === 'melee' ? [metalWeapon ? 'sword-impact' : 'body-impact'] : beat.cause === 'throw' ? ['body-impact'] : [];
    case 'throw': return ['material-throw'];
    case 'wet': return ['splash'];
    case 'fire': return ['fire-ignite'];
    case 'dark': return ['fire-extinguish'];
    case 'broken': return [item?.tags.includes('wooden') ? 'wood-break' : 'sword-impact'];
    default: return [];
  }
}
export function roomAmbience(world: World): 'room' | 'fire' | 'water' | 'machine' | null {
  if (world.won) return null;
  const things = here(world);
  if (world.room === 11 && things.some(t => t.id === 'heart-governor' && t.tags.includes('open') && !t.tags.includes('broken'))) return 'machine';
  if (world.room === 6) {
    if (worksPowered(world)) return 'machine';
    if (!worksPassable(world)) return 'water';
  }
  if (things.some(t => t.tags.includes('burning') && !t.tags.includes('wet'))) return 'fire';
  return 'room';
}
