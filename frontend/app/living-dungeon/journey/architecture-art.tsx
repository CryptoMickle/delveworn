import Image from "next/image";
import { useId } from "react";
import type { Thing, World } from "./engine";
import { roomPainting, openingState, paintedBox, type PaintedBox } from "./room-architecture";
import styles from "./architecture-art.module.css";

/** State patches replace only the interior of their own recess, under the room's light. */
export function WallChanges({ world, things }: { world: World; things: Thing[] }) {
  const painting = roomPainting(world.room);
  return <div className={styles.walls} aria-hidden="true">{things.map(thing => {
    const opening = painting?.portals[thing.id];
    if (!opening) return null;
    const file = opening.states[openingState(world,thing)];
    return file ? <Image key={thing.id} unoptimized src={`/living-dungeon/architecture/${file}`} alt=""
      width={opening.box[2]*2} height={opening.box[3]*2} style={paintedBox(opening.box)} data-wall-insert={thing.id} /> : null;
  })}</div>;
}

/** The furniture is in the backdrop. Restore those exact pixels in front of a
 * person passing behind it; the cutout mask leaves the floor and actors visible. */
export function FurnitureOcclusion({ background, mask, box }: {background:string; mask:string; box:PaintedBox}) {
  const id=useId(), [x,y,w,h]=box;
  return <svg className={styles.occlusion} viewBox={box.join(" ")} preserveAspectRatio="none" aria-hidden="true">
    <defs><mask id={id} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h} style={{maskType:"alpha"}}>
      <image href={`/living-dungeon/${mask}`} x={x} y={y} width={w} height={h} preserveAspectRatio="none"/>
    </mask></defs>
    <image href={`/living-dungeon/${background}`} width="768" height="512" mask={`url(#${id})`}/>
  </svg>;
}
