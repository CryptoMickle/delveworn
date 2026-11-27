"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { combatStatus, vitality } from "./combat";
import type { Thing, World } from "./engine";
import { activeHold } from "./milo-help";
import styles from "./character-motion.module.css";
import { useAnimationPhase } from "./use-animation-phase";

export type CharacterActing = "swinging" | "throwing" | "speaking" | "listening" | "offering" | "receiving" | "reaching" | "working" | "pouring" | "contact" | "reading";

/** Acting stays inside the fixed, selectable world position. The scene owns
 * movement and playback timing; these poses never advance turns or saves. */
export function CharacterMotion({ thing, world, walking, reaction, acting, paused = false, speed = 1, duration = 1800, facing = "right", children }: {
  thing: Thing; world: World; walking: boolean; reaction?: string; acting?: CharacterActing;
  paused?: boolean; speed?: number; duration?: number; facing?: "left" | "right"; children: ReactNode;
}) {
  const status = combatStatus(world, thing.id);
  const state = vitality(world, thing.id).health === 0 ? "defeated"
    : walking ? "walking" : thing.tags.includes("bound") ? "bound"
    : status === "Yielded" ? "yielded" : thing.tags.includes("distracted") ? "distracted"
    : status === "Fighting" ? "fighting" : thing.id === "milo" && activeHold(world) && world.helper!.phase === "holding" ? "holding" : "idle";
  const fallback = reaction === "speech" ? "speaking" : reaction === "handover" ? "offering" : reaction === "free" ? "relief" : undefined;
  const pose = acting ?? fallback;
  const actionMotion = !pose || state === "defeated" || state === "walking" ? "none"
    : state === "bound" ? "restrained"
    : state === "holding" ? ["speaking", "listening", "receiving", "contact", "reading"].includes(pose) ? "restrained" : "none"
    : "full";
  const rate = Number.isFinite(speed) ? Math.max(.5, Math.min(2, speed)) : 1;
  const durationMs = Number.isFinite(duration) ? Math.max(1, Math.min(1800, duration)) : 1800;
  const motionStyle = {
    "--character-direction": facing === "left" ? -1 : 1,
    "--character-action-duration": `${durationMs / 1000 / rate}s`,
    "--character-step-duration": `${.38 / rate}s`,
    "--character-gait-duration": `${.56 / rate}s`,
    "--character-hit-duration": `${.55 / rate}s`,
  } as CSSProperties;
  const actor = useRef<HTMLSpanElement>(null);
  useAnimationPhase(actor, rate, [durationMs, state, pose, reaction].join(":"));
  return <span ref={actor} className={styles.actor} style={motionStyle} data-character={thing.id} data-character-motion={state}
    data-character-wet={thing.tags.includes("wet") || undefined} data-character-facing={facing} data-acting={pose} data-reaction={reaction} data-action-motion={actionMotion}
    data-motion-paused={paused ? "true" : undefined} aria-hidden="true">
    <span className={styles.shadow} />
    <span className={styles.body}><span className={styles.facing} style={{transform:(thing.id === "safari-wildebeest" ? facing === "right" : thing.id !== "player" && facing === "left") ? "scaleX(-1)" : undefined}}>{children}</span></span>
  </span>;
}
