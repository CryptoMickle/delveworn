"use client";
import { useEffect, useState, type CSSProperties } from "react";
import type { World } from "./engine";
import { roomLayout } from "./scene-layout";
import type { CampaignArrival } from "./campaign-arrival";
import styles from "./campaign-arrival.module.css";
/** A skippable first exchange; it spends no turn and makes no choice for you. */
export function CampaignArrivalView({ arrival, world, onDismiss }: { arrival: CampaignArrival; world: World; onDismiss: () => void }) {
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (line !== 0) return;
    const timer = setTimeout(() => setLine(1), 4200);
    return () => clearTimeout(timer);
  }, [line]);
  const current = arrival.lines[line];
  const point = roomLayout(world).pointFor(current.speaker);
  const anchor = { "--arrival-x": `${point.left}%`, "--arrival-y": `${Math.max(5, Math.min(25, point.top - 54))}%` } as CSSProperties;
  return <section style={anchor} data-arrival-speaker={current.speaker} className={styles.arrival} aria-label="Your arrival" onClick={event => event.stopPropagation()}>
    <button className={styles.close} aria-label="Dismiss arrival" onClick={onDismiss}>×</button>
    <div role="status"><b>{current.speaker === "milo" ? "Milo whispers" : "Gary"}</b><p>“{current.text}”</p></div>
    <button className={styles.next} onClick={() => setLine(line === 0 ? 1 : 0)}>{line === 0 ? "Gary’s reply" : "What did Milo say?"}</button>
  </section>;
}
