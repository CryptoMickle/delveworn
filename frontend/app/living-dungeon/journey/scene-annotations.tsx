"use client";
import { characterIdentity } from "../character-identity";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { combatStatus, vitality } from "./combat";
import { here, type World } from "./engine";
import { characterLabels, roomLayout, shortName, type Point, type Box } from "./scene-layout";
import { LoosePropArt } from "./prop-art";
import { roomMaterials } from "./scene-details";
import {tiedOpenSupports} from "./tied-support";
import {swordCustodyItem, swordCustodyDescription} from "./sword-custody";
import {restraintLabel} from "./restraint-description";
import styles from "./journey.module.css";

const CHARACTER_CONDITIONS = [["disguised", "Disguised"], ["wet", "Wet"], ["distracted", "Distracted"], ["friendly", "Friendly"]] as const;

/** Read displayed feet, including paused/retargeted WAAPI motion. Updating these
 * decorative anchors never changes a route, a turn, or the persisted world. */
export function SceneAnnotations({ world, layout, painting, figures, moving, focus, selected, onSelect, descriptionPrefix }: {
  world: World; layout: ReturnType<typeof roomLayout>; painting: RefObject<HTMLDivElement | null>; figures: RefObject<Map<string, HTMLButtonElement>>;
  moving: boolean; focus: string | null; selected: string | null; onSelect: (id: string) => void;
  descriptionPrefix: string;
}) {
  const labels = useRef(new Map<string, HTMLSpanElement>());
  const objectOffsets = useRef(new WeakMap<HTMLElement, Point>());
  const lines = useRef(new Map<string, SVGPathElement>());
  const leaders = useRef(new Map<string, SVGPathElement>());
  const ends = useRef(new Map<string, HTMLButtonElement>());
  const initialLabels = characterLabels(world, focus, undefined, undefined, layout);
  const things = useMemo(() => here(world), [world]);
  const sword=swordCustodyItem(world), localSword=sword && (sword.room===world.room || sword.room==='party') ? sword : null;
  const tethers = useMemo(() => [
    ...(world.living?.links ?? []).filter(link => link.kind === "tether"),
    ...tiedOpenSupports(world),
  ].filter(link => things.some(thing => thing.id === link.target)), [world, things]);
  useLayoutEffect(() => {
    let frame = 0;
    let lastCaptionUpdate = -Infinity;
    const update = () => {
      const room = painting.current;
      if (!room) return;
      const bounds = room.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      // Caption density follows the actual painting width, including landscape.
      const compact = String(bounds.width <= 460);
      if (room.dataset.compactLabels !== compact) room.dataset.compactLabels = compact;
      const visible = new Map<string, Point & { height: number }>();
      const sizes = new Map<string, {width:number; height:number}>();
      const obstacles: Box[] = [];
      const objects = new Map<string, Point & {width:number; height:number}>();
      const objectNodes = new Map<string, HTMLElement>();
      const rectangle = (box:DOMRect):Box => ({left:(box.left-bounds.left)/bounds.width*100,right:(box.right-bounds.left)/bounds.width*100,
        top:(box.top-bounds.top)/bounds.height*100,bottom:(box.bottom-bounds.top)/bounds.height*100});
      for (const [id,node] of labels.current) {
        const box=node.getBoundingClientRect();sizes.set(id,{width:box.width/bounds.width*100,height:box.height/bounds.height*100});
      }
      for (const node of room.querySelectorAll<HTMLElement>("[data-object-label], [data-room-landmark]")) {
        const box=node.getBoundingClientRect();
        if(!box.width || !box.height || getComputedStyle(node).visibility === "hidden") continue;
        const id=node.dataset.objectLabel;
        if(id) {
          const previous=objectOffsets.current.get(node)??{left:0,top:0};
          objects.set(id,{left:(box.x+box.width/2-bounds.x-previous.left)/bounds.width*100,
            top:(box.y+box.height/2-bounds.y-previous.top)/bounds.height*100,width:box.width/bounds.width*100,height:box.height/bounds.height*100});
          objectNodes.set(id,node);
        } else obstacles.push(rectangle(box));
      }
      // Read all geometry before writing styles to avoid repeated layout passes.
      for (const [id, node] of figures.current) {
        const box = node.getBoundingClientRect();
        if(node.dataset.personId)obstacles.push(rectangle(box));
        visible.set(id, { left: (box.x + box.width / 2 - bounds.x) / bounds.width * 100,
          top: (box.bottom - bounds.y) / bounds.height * 100, height: box.height / bounds.height * 100 });
      }
      const positions = characterLabels(world, focus, visible, {sizes, obstacles, objects}, layout);
      for (const [id,leader] of leaders.current) if(!positions.has(id))leader.setAttribute("d", "");
      for (const [id, point] of positions) {
        const label = labels.current.get(id), feet = visible.get(id), leader = leaders.current.get(id);
        if (label) { label.style.left = `${point.left}%`; label.style.top = `${point.top}%`; }
        const object=objects.get(id), objectNode=objectNodes.get(id);
        if(object && objectNode) {
          const offset={left:(point.left-object.left)*bounds.width/100,top:(point.top-object.top)*bounds.height/100};
          objectNode.style.transform=`translate(calc(-50% + ${offset.left}px), ${offset.top}px)`;
          objectOffsets.current.set(objectNode,offset);
        }
        // Leaders identify displaced names AND object states without moving a sprite.
        const preferred=object??(feet?{left:feet.left,top:feet.top-feet.height-6}:null);
        if(leader && feet && preferred)leader.setAttribute("d",Math.hypot(point.left-preferred.left,point.top-preferred.top)>5
          ? `M${point.left} ${point.top+2} L${feet.left} ${feet.top-feet.height*(object ? .5 : 1)+1}`:"");
      }
      for (const link of tethers) {
        const target = world.things.find(t => t.id === link.target);
        const spot = visible.get(link.target) ?? visible.get(target?.place ?? "");
        const feet = spot ?? layout.pointFor(link.target);
        const anchor = { left: feet.left, top: feet.top - (spot?.height ?? 6) * .35 };
        const end = { left: Math.max(7, Math.min(93, anchor.left + (anchor.left > 55 ? -11 : 11))), top: Math.min(86, feet.top + 8) };
        const path = lines.current.get(link.material), button = ends.current.get(link.material);
        if (path) path.setAttribute("d", `M${anchor.left} ${anchor.top} Q${anchor.left} ${end.top + 3} ${end.left} ${end.top}`);
        if (button) { button.style.left = `${end.left}%`; button.style.top = `${end.top}%`; }
      }
    };
    const tick = (now: number) => {
      // Captions and rope anchors follow the animation without re-running their
      // collision solver at the display refresh rate.
      if (now - lastCaptionUpdate >= 32) {
        lastCaptionUpdate = now;
        update();
      }
      if (moving) frame = requestAnimationFrame(tick);
    };
    // Run after the actor's layout effect has installed its animation.
    frame = requestAnimationFrame(tick);
    const resize = new ResizeObserver(update);
    if (painting.current) {
      resize.observe(painting.current);
      for (const label of labels.current.values()) resize.observe(label);
      for (const node of painting.current.querySelectorAll("[data-object-label], [data-room-landmark]")) resize.observe(node);
    }
    return () => { cancelAnimationFrame(frame); resize.disconnect(); };
  }, [world, layout, tethers, focus, selected, moving, painting, figures]);
  return <>
    {localSword && <span id={`${descriptionPrefix}-${localSword.id}`} className={styles.sceneDescription}>{swordCustodyDescription(world)}</span>}
    <svg className={styles.labelLeaders} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {things.map(t => <path key={t.id} data-label-leader={t.id} ref={node => { if (node) leaders.current.set(t.id, node); else leaders.current.delete(t.id); }} vectorEffect="non-scaling-stroke" />)}
    </svg>
    {layout.people.map(t => { const spot = initialLabels.get(t.id)!, identity=characterIdentity(t.id); return <span key={t.id} ref={node => { if (node) labels.current.set(t.id, node); else labels.current.delete(t.id); }} className={styles.actorLabel} data-label-for={t.id} aria-hidden="true" data-selected={selected === t.id || undefined} style={{ left: `${spot.left}%`, top: `${spot.top}%` }}>
      {identity ? <>{identity.name}<small>({identity.role})</small></> : shortName(t)}{combatStatus(world, t.id) ? <small>{combatStatus(world, t.id)} · {vitality(world, t.id).health}/{vitality(world, t.id).max}</small> : t.tags.includes("bound") ? <small>{restraintLabel(world, t)}</small> : null}
      {CHARACTER_CONDITIONS.some(([tag]) => t.tags.includes(tag)) && <small data-character-conditions>{CHARACTER_CONDITIONS.filter(([tag]) => t.tags.includes(tag)).map(([, label]) => label).join(" · ")}</small>}
      {world.swordCustody?.holder===t.id && t.id!=="player" && <small>{world.swordCustody.owner==="player" ? "Holding your sword" : "Holding gifted sword"}</small>}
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
