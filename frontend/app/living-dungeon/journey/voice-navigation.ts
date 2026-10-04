import { swordCustodyItem } from './sword-custody';
import { characterName } from '../character-identity';
import { here, type Thing, type World } from './engine';
import { roomLayout } from './scene-layout';
import { walkRoute, FLOOR_BOUNDS, type Point } from './navigation';
const normalized = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/^(?:the|my|a) /, '').trim();
export function voiceTargets(world: World, name: string): Thing[] {
  const wanted = normalized(name);
  return [...here(world),...[swordCustodyItem(world)].filter((t): t is Thing=>!!t&&(t.room===world.room||t.room==='party'))].filter(thing => {
    const names = [thing.id.replaceAll('-', ' '), thing.name, characterName(thing)].map(normalized);
    return names.some(value => value === wanted || value.split(' ')[0] === wanted || value.split(' ').at(-1) === wanted) || wanted === 'door' && (/(?:door|hatch|gate)$/.test(thing.id));
  });
}
export function voiceWalkTarget(world: World, thing: Thing, from: Point): Point | null {
  const target = roomLayout(world).pointFor(thing.id);
  const candidates = [[-7,3],[7,3],[0,7],[-9,0],[9,0],[0,-7]].map(([x,y])=>({left:target.left+x,top:target.top+y}));
  return candidates.filter(point=>point.left>=FLOOR_BOUNDS.left&&point.left<=FLOOR_BOUNDS.right&&point.top>=FLOOR_BOUNDS.top&&point.top<=FLOOR_BOUNDS.bottom)
    .sort((a,b)=>Math.hypot(a.left-from.left,a.top-from.top)-Math.hypot(b.left-from.left,b.top-from.top)).find(point=>walkRoute(world,point,from)) ?? null;
}
export function readingPages(text: string): string[] {
  const parts: string[] = []; let remaining = text.trim();
  while (remaining.length > 580) {
    const sample = remaining.slice(0,580); let at = Math.max(sample.lastIndexOf('. '),sample.lastIndexOf('? '),sample.lastIndexOf('! '));
    if (at < 180) at = sample.lastIndexOf(' '); else at++;
    if (at < 1) at=580;
    parts.push(remaining.slice(0,at).trim()); remaining=remaining.slice(at).trim();
  }
  if (remaining) parts.push(remaining); return parts;
}
