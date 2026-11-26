import type { Place, World } from "./engine";
import { roomLayout, BENCH_POSITION, type Point } from "./scene-layout";
import { sideTrip } from "./side-trip";
import { roomDefinition } from "./rooms";
import { discoveryFloorObstacles, hasWorkbench } from "./discovery-scene";

export type { Point } from "./scene-layout";
// Foot positions inside the painted walls, not a box that must fit the entire sprite.
export const FLOOR_BOUNDS = { left: 6, right: 94, top: 20, bottom: 89 } as const;
export const floorPlace = (p: Point): Place => p.left >= 73 ? "gate" : p.top >= 69 ? "entry" : "table";
export const validPoint = (p: unknown): p is Point => !!p && typeof p === "object" && !Array.isArray(p)
  && Object.keys(p).sort().join() === "left,top" && ["left", "top"].every(key => typeof (p as Record<string, unknown>)[key] === "number" && Number.isFinite((p as Record<string, number>)[key]))
  && (p as Point).left >= FLOOR_BOUNDS.left && (p as Point).left <= FLOOR_BOUNDS.right && (p as Point).top >= FLOOR_BOUNDS.top && (p as Point).top <= FLOOR_BOUNDS.bottom;

/** Modest perspective at the far wall keeps the full character inside the room. */
export const floorScale = (p: Point) => Math.min(1, .6 + .4 * Math.max(0, p.top - FLOOR_BOUNDS.top) / 15);

export const floorDistance = (a: Point, b: Point) => Math.hypot(a.left - b.left, (a.top - b.top) * .667);
const distance = floorDistance;
export type Obstacle = { id: string; left: number; right: number; top: number; bottom: number };
const contains = (b: Obstacle, p: Point) => p.left > b.left && p.left < b.right && p.top > b.top && p.top < b.bottom;

export function floorObstacles(world: World, actor = "player"): Obstacle[] {
  const layout = roomLayout(world);
  return [...(hasWorkbench(world) ? [{ id: "workbench", left: BENCH_POSITION.left - 18, right: BENCH_POSITION.left + 18, top: BENCH_POSITION.top - ((world.living?.rules ?? 0) >= 6 ? 13 : 15), bottom: BENCH_POSITION.top + 3 }] : []), ...discoveryFloorObstacles(world),
    ...layout.people.filter(t => t.id !== actor).map(t => {
      const p = layout.pointFor(t.id), radius = t.id === "echo" ? 8 : 5;
      return { id: t.id, left: p.left - radius, right: p.left + radius, top: p.top - 3, bottom: p.top + 3 };
    }), ...[roomDefinition(world.room).door, ...(sideTrip(world)&&world.room===1?["supply-hatch"]:[]), ...(world.room === 2 ? ["conduit"] : []), ...layout.navigationFloor.map(t => t.id)].map(id => {
      const p = layout.pointFor(id), item=world.things.find(t=>t.id===id), radius=item?.position && item.tags.includes("barrier") ? 6 : 4; return { id, left: p.left - radius, right: p.left + radius, top: p.top - 3, bottom: p.top + 2 };
    })];
}

/** Footprints on the floor, not the tall paintings above them. No visible grid. */
export function walkRoute(world: World, target: Point, from?: Point, actor = "player"): Point[] | null {
  if (actor === "player" && world.discovery?.riding) return null;
  if (!validPoint(target) || world.won || world.things.find(t => t.id === actor)?.tags.includes("bound")) return null;
  if (from && !validPoint(from)) return null;
  const layout = roomLayout(world), start = from ?? layout.pointFor(actor);
  if (distance(start, target) < 1) return null;
  const obstacles = floorObstacles(world, actor);
  if (obstacles.some(b => contains(b, target))) return null;
  // An existing authored position can touch a footprint: allow walking out of it.
  const blocks = obstacles.filter(b => !contains(b, start));
  const visible = (a: Point, b: Point) => {
    const steps = Math.ceil(distance(a, b) * 4);
    for (let i = 0; i <= steps; i++) {
      const p = { left: a.left + (b.left - a.left) * i / steps, top: a.top + (b.top - a.top) * i / steps };
      if (blocks.some(box => contains(box, p))) return false;
    }
    return true;
  };
  if (visible(start, target)) return [start, target];
  // Visibility graph around padded corners; routes stay smooth and off furniture.
  const nodes = [start, target, ...blocks.flatMap(b => [
    { left: b.left - .4, top: b.top - .4 }, { left: b.right + .4, top: b.top - .4 },
    { left: b.left - .4, top: b.bottom + .4 }, { left: b.right + .4, top: b.bottom + .4 },
  ]).filter(p => validPoint(p) && !blocks.some(b => contains(b, p)))];
  const costs = nodes.map(() => Infinity), previous = nodes.map(() => -1), visited = new Set<number>(); costs[0] = 0;
  while (visited.size < nodes.length) {
    let at = -1;
    nodes.forEach((_, i) => { if (!visited.has(i) && (at < 0 || costs[i] < costs[at])) at = i; });
    if (at < 0 || !Number.isFinite(costs[at])) return null;
    if (at === 1) {
      const route: Point[] = [];
      for (let i = at; i >= 0; i = previous[i]) route.unshift(nodes[i]);
      return route;
    }
    visited.add(at);
    nodes.forEach((p, i) => {
      const next = costs[at] + distance(nodes[at], p);
      if (!visited.has(i) && next < costs[i] && visible(nodes[at], p)) { costs[i] = next; previous[i] = at; }
    });
  }
  return null;
}

export const walkDuration = (route: Point[]) => Math.min(1320, Math.max(160, route.slice(1).reduce((length, p, i) => length + distance(route[i], p), 0) * 17));
