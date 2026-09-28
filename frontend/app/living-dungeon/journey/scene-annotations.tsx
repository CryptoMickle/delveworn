"use client";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { combatStatus, vitality } from "./combat";
import { here, type World } from "./engine";
import { characterLabels, roomLayout, shortName, type Point } from "./scene-layout";
import { LoosePropArt } from "./prop-art";
import { roomMaterials } from "./scene-details";
import styles from "./journey.module.css";

/** Read displayed feet, including paused/retargeted WAAPI motion. Updating these
 * decorative anchors never changes a route, a turn, or the persisted world. */
export function SceneAnnotations({ world, painting, figures, moving, focus, selected, onSelect, descriptionPrefix }: {
  world: World; painting: RefObject<HTMLDivElement | null>; figures: RefObject<Map<string, HTMLButtonElement>>;
  moving: boolean; focus: string | null; selected: string | null; onSelect: (id: string) => void;
  descriptionPrefix: string;
}) {
  const labels = useRef(new Map<string, HTMLSpanElement>());
  const lines = useRef(new Map<string, SVGPathElement>());
  const leaders = useRef(new Map<string, SVGPathElement>());
  const ends = useRef(new Map<string, HTMLButtonElement>());
  const layout = roomLayout(world), initialLabels = characterLabels(world, focus);
  const things = here(world);
  const tethers = (world.living?.links ?? []).filter(l => l.kind === "tether" && things.some(t => t.id === l.target));
  useLayoutEffect(() => {
    let frame = 0;
    const update = () => {
      const room = painting.current;
      if (!room) return;
      const bounds = room.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const visible = new Map<string, Point & { height: number }>();
      // Read all geometry before writing styles to avoid repeated layout passes.
      for (const [id, node] of figures.current) {
        const box = node.getBoundingClientRect();
        visible.set(id, { left: (box.x + box.width / 2 - bounds.x) / bounds.width * 100,
          top: (box.bottom - bounds.y) / bounds.height * 100, height: box.height / bounds.height * 100 });
      }
      const positions = characterLabels(world, focus, visible);
      for (const [id, point] of positions) {
        const label = labels.current.get(id), feet = visible.get(id), leader = leaders.current.get(id);
        if (label) { label.style.left = `${point.left}%`; label.style.top = `${point.top}%`; }
        // A displaced caption has a small leader so crowded figures stay unambiguous.
        if (leader && feet) leader.setAttribute("d", Math.abs(point.left - feet.left) > 5
          ? `M${point.left} ${point.top + 2} L${feet.left} ${feet.top - feet.height + 1}` : "");
      }
      for (const link of world.living?.links ?? []) {
        if (link.kind !== "tether") continue;
        const target = world.things.find(t => t.id === link.target);
        const spot = visible.get(link.target) ?? visible.get(target?.place ?? "");
        const feet = spot ?? roomLayout(world).pointFor(link.target);
        const anchor = { left: feet.left, top: feet.top - (spot?.height ?? 6) * .35 };
        const end = { left: Math.max(7, Math.min(93, anchor.left + (anchor.left > 55 ? -11 : 11))), top: Math.min(86, feet.top + 8) };
        const path = lines.current.get(link.material), button = ends.current.get(link.material);
        if (path) path.setAttribute("d", `M${anchor.left} ${anchor.top} Q${anchor.left} ${end.top + 3} ${end.left} ${end.top}`);
        if (button) { button.style.left = `${end.left}%`; button.style.top = `${end.top}%`; }
      }
    };
    const tick = () => { update(); if (moving) frame = requestAnimationFrame(tick); };
    // Run after the actor's layout effect has installed its animation.
    frame = requestAnimationFrame(tick);
    const resize = new ResizeObserver(update);
    if (painting.current) resize.observe(painting.current);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); };
  }, [world, focus, moving, painting, figures]);
  return <>
    <svg className={styles.labelLeaders} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {layout.people.map(t => <path key={t.id} ref={node => { if (node) leaders.current.set(t.id, node); else leaders.current.delete(t.id); }} vectorEffect="non-scaling-stroke" />)}
    </svg>
    {layout.people.map(t => { const spot = initialLabels.get(t.id)!; return <span key={t.id} ref={node => { if (node) labels.current.set(t.id, node); else labels.current.delete(t.id); }} className={styles.actorLabel} data-label-for={t.id} aria-hidden="true" data-selected={selected === t.id || undefined} style={{ left: `${spot.left}%`, top: `${spot.top}%` }}>
      {shortName(t)}{combatStatus(world, t.id) ? <small>{combatStatus(world, t.id)} · {vitality(world, t.id).health}/{vitality(world, t.id).max}</small> : t.tags.includes("bound") ? <small>Bound</small> : null}
    </span>; })}
    <svg className={styles.materialLines} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {tethers.map(link => <path key={link.material} ref={node => { if (node) lines.current.set(link.material, node); else lines.current.delete(link.material); }} data-link-material={link.material} data-link-target={link.target} vectorEffect="non-scaling-stroke" />)}
    </svg>
    {tethers.map(link => { const material = things.find(t => t.id === link.material); if (!material) return null; return <button key={link.material} ref={node => { if (node) ends.current.set(link.material, node); else ends.current.delete(link.material); }} className={styles.tetherEnd} onClick={() => onSelect(material.id)} aria-label={`Inspect ${material.name}`} aria-describedby={`${descriptionPrefix}-${material.id}`} aria-pressed={selected === material.id}>
      <LoosePropArt thing={material} world={world} /><small>Tied to {things.find(t => t.id === link.target)?.name}</small>
    </button>; })}
  </>;
}

export function RoomMaterials({ world, onSelect }: { world: World; onSelect: (id: string) => void }) {
  const { overflow } = roomMaterials(world);
  const details = useRef<HTMLDetailsElement>(null);
  if (!overflow.length) return null;
  return <details key={`${world.room}-${world.turn}`} ref={details} className={styles.roomMaterials} onKeyDown={event => {
    if (event.key === "Escape" && details.current?.open) { event.stopPropagation(); details.current.open = false; details.current.querySelector("summary")?.focus(); }
  }}>
    <summary>Materials · {overflow.length}</summary>
    <div role="group" aria-label="More materials in this room">{overflow.map(t => <button key={t.id} onClick={() => { if (details.current) details.current.open = false; onSelect(t.id); }}>
      <LoosePropArt thing={t} world={world} /><span>{t.name}<small>{t.place === "entry" ? "By the entrance" : t.place === "gate" ? "By the exit" : "By the worktable"}</small></span>
    </button>)}</div>
  </details>;
}
