import { useId } from "react";
import type { Facing } from "../../dungeon/movement";
import styles from "./mounted-avatar.module.css";

// Clip only the four legs below the body; the rider, seat and mount stay in one painting.
// Coordinates are in the native 678 × 800 cutout, with the hooves at the bottom.
const legs = [
  { name: "near-fore", pivot: "335px 543px", shape: "M301 537 Q333 544 370 537 L367 606 359 673 372 799 274 800 280 715 289 631Z", pair: 0 },
  { name: "far-fore", pivot: "254px 582px", shape: "M225 577 Q247 582 278 578 L278 679 273 765 180 768 181 726 218 679Z", pair: 1 },
  { name: "near-hind", pivot: "568px 495px", shape: "M535 488 Q561 500 592 488 L605 548 605 607 625 677 624 728 549 727 550 638 547 575Z", pair: 1 },
  { name: "far-hind", pivot: "486px 512px", shape: "M455 505 Q489 512 524 502 L547 533 538 581 511 622 505 713 481 739 402 739 403 689 452 636 475 564Z", pair: 0 },
];

export function MountedAvatar({ facing, moving }: { facing: Facing; moving: boolean }) {
  const id = useId();
  const paint = `#${id}-pair`;
  return <svg className={styles.sprite} viewBox="0 0 678 800" data-mounted-avatar data-mount-gait={moving ? "walk" : "rest"}
    style={{ transform: facing === "right" ? "scaleX(-1)" : undefined, overflow: "hidden" }} aria-hidden="true">
    <defs>
      <image id={paint.slice(1)} href="/living-dungeon/discovery/safari-wildebeest-ridden-v1.webp" width="678" height="800" />
      {moving && <>
        <mask id={`${id}-body`} maskUnits="userSpaceOnUse" x="0" y="0" width="678" height="800">
          <rect width="678" height="800" fill="white" />
          {legs.map(leg => <path key={leg.name} d={leg.shape} fill="black" />)}
        </mask>
        {legs.map(leg => <clipPath key={leg.name} id={`${id}-${leg.name}`}><path d={leg.shape} /></clipPath>)}
      </>}
    </defs>
    {moving && legs.map(leg => <g key={leg.name} className={styles.leg} data-stride-pair={leg.pair} style={{ transformOrigin: leg.pivot }}>
      <use href={paint} clipPath={`url(#${id}-${leg.name})`} />
    </g>)}
    <use href={paint} mask={moving ? `url(#${id}-body)` : undefined} />
  </svg>;
}
