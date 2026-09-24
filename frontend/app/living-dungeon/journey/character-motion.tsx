"use client";

import type { ReactNode } from "react";
import { combatStatus, vitality } from "./combat";
import type { Thing, World } from "./engine";
import { activeHold } from "./milo-help";
import styles from "./character-motion.module.css";

/** Idle acting stays inside the fixed, selectable world position. No timers,
 * turns, patrol destinations or save mutations are driven by this layer. */
export function CharacterMotion({ thing, world, walking, reaction, facing = "right", children }: {
  thing: Thing; world: World; walking: boolean; reaction?: string; facing?: "left" | "right"; children: ReactNode;
}) {
  const status = combatStatus(world, thing.id);
  const state = vitality(world, thing.id).health === 0 ? "defeated"
    : walking ? "walking" : thing.tags.includes("bound") ? "bound"
    : status === "Yielded" ? "yielded" : thing.tags.includes("distracted") ? "distracted"
    : status === "Fighting" ? "fighting" : thing.id === "milo" && activeHold(world) && world.helper!.phase === "holding" ? "holding" : "idle";
  return <span className={styles.actor} data-character={thing.id} data-character-motion={state} data-acting={reaction} aria-hidden="true">
    <span className={styles.shadow} />
    <span className={styles.body}><span className={styles.facing} style={{transform:thing.id!=="player" && facing==="left" ? "scaleX(-1)" : undefined}}>{children}</span></span>
  </span>;
}
