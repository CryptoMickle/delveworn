"use client";
import Image from "next/image";
import { useSceneSound, type JourneySoundBridge } from "./use-journey-sound";
import { swordCustodyItem, swordHeldByPlayer } from './sword-custody';
import { MountedAvatar } from "./mounted-avatar";
import { SheathedAvatar } from "./sheathed-avatar";
import { miloIsPresent, waitingMessage } from "./milo-wait";
import { characterName } from "../character-identity";
import { isMountedTorch, isWallTorch } from "./rooms";
import { Fragment, useEffect, useImperativeHandle, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { getEnemyArt } from "../../dungeon/scene";
import { movementFacing, movementOrientation, type Facing, type Orientation } from "../../dungeon/movement";
import { AtlasSprite, CastSprite, MILO_PORTRAIT, WITNESS_ART, WITNESS_FACE, RookSprite } from "../mind/art";
import { kevinThankYouOffer } from "./item-agreements";
import { vitality } from "./combat";
import { activeCompany, following } from "./milo-company";
import { here, itemCondition, roomConditions, type Thing, type World, type WalkMotion } from "./engine";
import { campaignRoomGoal } from './campaign-story';
import { currentGoal } from "./presentation";
import { roomDefinition } from "./rooms";
import {heartJourney} from "./heart-rooms";
import {forgeReady,foundryCooled,escapeRoutesOpen,heartStopped,sealAuthority} from "./heart-rules";
import { deeperJourney } from "./side-trip";
import { liftReady, worksCrossing, worksPassable, worksPowered } from "./deep-rules";
import { CHARACTER_SCALE, CHARACTER_ART_SCALE, MOUNTED_ART_SCALE, visibleActorHeight, sceneSize, type SceneCharacter } from "../scene-scale";
import { WaterJugArtwork, WallTorchArtwork, WORKBENCH_WIDTH, WORKBENCH_ASPECT } from "../item-art";
import { WallChanges, FurnitureOcclusion } from "./architecture-art";
import { openingState, paintedBox, roomPainting } from "./room-architecture";
import {loadingRampState} from "./repair-description";
import { CrossingArt, EchoPreparations, DiscoveryStatus, RiverSupportArt } from "./world-art";
import { roomLayout, sceneLocation, BENCH_POSITION } from "./scene-layout";
import { roomMaterials } from "./scene-details";
import { SceneAnnotations, RoomMaterials } from "./scene-annotations";
import styles from "./journey.module.css";
import stage from "./scene-stage.module.css";
import { floorScale, walkDuration, type Point } from "./navigation";
import { CharacterMotion } from "./character-motion";
import { LoosePropArt, ConditionArt } from "./prop-art";
import { machineArtState } from "./machine-art-state";
import { beatDuration, type RoomTurn } from "./room-events";
import { characterInteraction, interactionReaction, paintedPropSize } from "./interaction-presentation";
import { activeHelper, activeHold, holdingGate, helperStatus } from "./milo-help";
import { MiloHoldArt } from "./milo-hold-art";
import { CarriedReport, ReportCourierArt } from "./report-courier-art";
import { ReportStatus } from "./report-status";
import { emergencyExitFeedback } from "./travel-feedback";
import { useRoomPlayback, RoomMoment, RoomMomentControls } from "./room-moments";
import { useActorMotion } from "./use-actor-motion";
import {sceneInspectionTargets} from './scene-inspection';
import {SceneInspectionChoice} from './scene-inspection-choice';
import { discoveryProp, discoveryWallMount, discoveryPortal, discoveryPropLabel, discoveryTerrain, discoveryRoom, hasWorkbench, RIVER_BRIDGE_ASSET, RIVER_BRIDGE_IMAGE } from "./discovery-scene";
import { riverSupports } from "./discovery-rules";
import {tiedOpenMaterial} from './tied-support';
export type SceneControl = { walkTo(point: Point): void; stop(): void; position(): Point };
export function JourneyScene({ arrivalHint, arrival, sound, sceneControlRef, world: resolvedWorld, walkingFeetRef, selected, onSelect, onWalk, walkingDisabled = false, compact = false, initialPlaybackSpeed = 1, moment = null, narrationHold = null, onPlaybackComplete, beforeRoomInfo, children, onHelperAction, onEmergencyEscape, helperDisabled = false }: { arrivalHint?: string; arrival?: ReactNode; sound?: JourneySoundBridge; sceneControlRef?: RefObject<SceneControl | null>; onPlaybackComplete?: (id:string)=>void; beforeRoomInfo?: ReactNode; walkingFeetRef?: RefObject<(() => {player:Point;milo:Point} | null) | null>; onHelperAction?: (action: "cancel" | "wait" | "follow" | "stay") => void; onEmergencyEscape?: () => void; helperDisabled?: boolean; children?: ReactNode; moment?: RoomTurn | null; narrationHold?: string | null; compact?: boolean; initialPlaybackSpeed?: 1 | 1.5 | 2; world: World; selected: string | null; onSelect: (id: string) => void; onWalk?: (point: Point, from?: Point, miloFrom?: Point) => WalkMotion | null; walkingDisabled?: boolean }) {
  const visibleMoment = moment?.room === resolvedWorld.room ? moment : null;
  const playback = useRoomPlayback(visibleMoment, !!visibleMoment && narrationHold === visibleMoment.id, initialPlaybackSpeed);
  useEffect(()=>{if(moment&&!playback.beat)onPlaybackComplete?.(moment.id);},[moment,playback.beat,onPlaybackComplete]);
  const world = playback.beat?.frame ?? resolvedWorld;
  const [soundWalk, setSoundWalk] = useState<{key:number;duration:number;pan:number;room:number;turn:number}|null>(null);
  useSceneSound(sound, world, playback.beat, playback.key, playback.paused, playback.speed, !walkingDisabled && soundWalk?.room === world.room && soundWalk.turn === world.turn ? soundWalk : null);
  const figures = useRef(new Map<string,HTMLButtonElement>());
  const descriptionPrefix = useId();
  // Playback may show a historical frame; only the resolved world can authorise
  // departure, and the current room action must finish before this shortcut runs.
  const emergencyExit = emergencyExitFeedback(resolvedWorld);
  const painting = useRef<HTMLDivElement>(null);
  const acting = useActorMotion(playback.beat,playback.key,playback.paused,figures,playback.speed);
  const [companionWalk,setCompanionWalk] = useState<{room:number;turn:number;key:number;beat:NonNullable<RoomTurn["beats"][number]> | null} | null>(null);
  const companionSerial = useRef(0);
  const companionBeat = !visibleMoment && companionWalk?.room === resolvedWorld.room && companionWalk.turn === resolvedWorld.turn ? companionWalk.beat : null;
  const companionMotion = useActorMotion(companionBeat,`walk:${companionWalk?.key ?? 0}`,false,figures);
  const player = useRef<HTMLButtonElement>(null), animation = useRef<Animation | null>(null);
  const directionFrame = useRef<number | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const inspectionSerial=useRef(0);
  const [inspectionChoice,setInspectionChoice]=useState<{world:World;ids:string[];trigger:HTMLButtonElement;key:number}|null>(null);
  const choice=inspectionChoice?.world===world && !playback.beat ? inspectionChoice : null;
  useEffect(()=>{
    if(!choice)return;
    const dismissOutside=(event:PointerEvent)=>{
      if(event.target instanceof Node && !painting.current?.contains(event.target))setInspectionChoice(null);
    };
    document.addEventListener('pointerdown',dismissOutside,true);
    return ()=>document.removeEventListener('pointerdown',dismissOutside,true);
  },[choice]);
  function dismissInspectionChoice(){
    const trigger=choice?.trigger;
    setInspectionChoice(null);
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  const [heading, setHeading] = useState<{ facing: Facing; orientation: Orientation }>({ facing: "right", orientation: "north" });
  const [destination, setDestination] = useState<Point | null>(null), [walkHint, setWalkHint] = useState("");
  useEffect(() => () => {
    sound?.stopEffects();
    animation.current?.cancel(); animation.current = null;
    if (directionFrame.current !== null) cancelAnimationFrame(directionFrame.current);
    directionFrame.current = null;
  }, [world.room, world.turn, walkingDisabled, sound]);
  const conditions = roomConditions(world), room = roomDefinition(world.room), things = here(world);
  const swordView=swordCustodyItem(world);
  const playerHasSword = swordHeldByPlayer(world);
  const selectable=swordView && (swordView.room===world.room||swordView.room==="party")?[...things,swordView]:things;
  const layout = useMemo(() => roomLayout(world), [world]);
  const materials = roomMaterials(world, layout);
  function currentPosition(actor = "player"): Point {
    const node = figures.current.get(actor);
    if (node) {
      // CSS left/top remain in layout pixels when room-view camera zoom scales
      // the painting. Its visual bounding box must not be used as the divisor.
      const parent = node.parentElement!, style = getComputedStyle(node);
      if (parent.clientWidth && parent.clientHeight) return { left: parseFloat(style.left) / parent.clientWidth * 100, top: parseFloat(style.top) / parent.clientHeight * 100 };
    }
    return layout.pointFor(actor);
  }
  useImperativeHandle(walkingFeetRef, () => () => {
      const moving = ["player","milo"].some(id=>figures.current.get(id)?.getAnimations().some(a=>a.playState === "running" || a.playState === "paused"));
      return !visibleMoment && moving ? {player:currentPosition(),milo:currentPosition("milo")} : null;
  });
  function go(point: Point) {
    if (!onWalk || walkingDisabled) return;
    if (world.room !== resolvedWorld.room) { playback.skip(); return; }
    const target = { left: Math.round(point.left * 100) / 100, top: Math.round(point.top * 100) / 100 };
    const startingWidth = player.current ? `${parseFloat(getComputedStyle(player.current).width) / player.current.parentElement!.clientWidth * 100}%` : undefined;
    const motionPlan = onWalk(target, currentPosition(), currentPosition("milo"));
    if (!motionPlan) { setWalkHint(world.discovery?.riding ? "Dismount before choosing another spot on the bank." : animation.current ? "That spot is blocked. Still walking to your last destination." : "Choose a clear spot on the floor."); return; }
    const {route,companionRoute} = motionPlan;
    setCompanionWalk({room:resolvedWorld.room,turn:resolvedWorld.turn,key:++companionSerial.current,beat:companionRoute.length > 1 ? {kind:"approach",target:"milo",name:"Milo",text:"Milo follows you.",from:companionRoute[0],point:companionRoute.at(-1)!,route:companionRoute} : null});
    // Replace the old movement only after the new route is accepted. Detach its
    // callbacks so a queued cancellation cannot stop the replacement animation.
    const old = animation.current;
    if (old) { old.onfinish = null; old.oncancel = null; old.cancel(); animation.current = null; }
    if (directionFrame.current !== null) cancelAnimationFrame(directionFrame.current);
    directionFrame.current = null;
    // Face each leg of the actual route, including detours and horizontal walks.
    // Reuse Delveworn's direction rules: a stationary axis keeps its last facing.
    let previous = visibleMoment ? acting.headingFor("player", currentPosition()) : heading;
    const headings = route.slice(1).map((p, i) => {
      const from = { x: route[i].left, y: route[i].top }, to = { x: p.left, y: p.top };
      previous = { facing: movementFacing(from, to, previous.facing), orientation: movementOrientation(from, to, previous.orientation) };
      return previous;
    });
    setHeading(headings[0]);
    setDestination(target); setWalkHint("Walking · tap elsewhere to change direction.");
    const finish = () => {
      if (directionFrame.current !== null) cancelAnimationFrame(directionFrame.current);
      directionFrame.current = null; animation.current = null;
      setSoundWalk(null); setDestination(null); setWalkHint("You moved. Walking is free; actions still take a turn.");
    };
    if (!player.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setHeading(headings.at(-1)!); finish(); return; }
    const lengths = [0];
    route.slice(1).forEach((p, i) => lengths.push(lengths[i] + Math.hypot(p.left - route[i].left, (p.top - route[i].top) * .667)));
    const offsets = lengths.map(length => length / lengths.at(-1)!), duration = walkDuration(route);
    const motion = player.current.animate(route.map((p, i) => ({ left: `${p.left}%`, top: `${p.top}%`, width: i === 0 && startingWidth ? startingWidth : sceneSize({ ...CHARACTER_SCALE.player, height: visibleActorHeight(CHARACTER_SCALE.player.height * floorScale(p),p.top) }).width, zIndex: String(Math.round(p.top * 10)), offset: offsets[i] })), { duration, easing: "linear" });
    animation.current = motion;
    setSoundWalk({key:sound?.nextWalkId() ?? 0,room:world.room,turn:world.turn,duration,pan:Math.max(-.7,Math.min(.7,(target.left-50)/70))});
    let segment = 0;
    const faceMovement = () => {
      if (animation.current !== motion) return;
      // Read the movement clock so pauses, background tabs and dropped frames
      // cannot leave the artwork facing an earlier leg of the route.
      const progress = Number(motion.currentTime ?? 0) / duration;
      let next = 0;
      while (next < headings.length - 1 && progress >= offsets[next + 1]) next++;
      if (next !== segment) { segment = next; setHeading(headings[next]); }
      directionFrame.current = requestAnimationFrame(faceMovement);
    };
    directionFrame.current = requestAnimationFrame(faceMovement);
    motion.onfinish = () => { setHeading(headings.at(-1)!); finish(); }; motion.oncancel = finish;
  }
  useImperativeHandle(sceneControlRef, () => ({
    walkTo: go,
    position: () => currentPosition(),
    stop: () => {
      // Action playback shows an already committed turn. Reveal its resolved
      // world on interruption; historical feet must never become a new walk.
      if (playback.beat) { playback.skip(); return; }
      if (!animation.current) return;
      const at = currentPosition();
      // The persisted destination may still be ahead of the visible feet.
      onWalk?.(at, undefined, currentPosition('milo'));
      animation.current.onfinish = null; animation.current.oncancel = null;
      animation.current.cancel(); animation.current = null;
      if (directionFrame.current !== null) cancelAnimationFrame(directionFrame.current);
      directionFrame.current = null; setSoundWalk(null); sound?.stopEffects(); setDestination(null); setWalkHint('Stopped here. No turn spent.');
    },
  }));
  const remaining = Math.min(...things.filter(t => conditions.fires.includes(t.id)).map(t => Math.max(0, (t.litAt ?? world.turn) + 2 - world.turn)));
  const plate = roomPainting(world.room);
  const renderProp = (t: Thing, benchIndex?: number) => {
    const bench = benchIndex !== undefined, torch = isMountedTorch(t), door = t.id === room.door || t.id === "supply-hatch" || discoveryPortal(world, t.id);
    const wallMount = discoveryWallMount(world, t.id);
    const opening = plate?.portals[t.id];
    const installedSupports = t.id === "safari-river" ? riverSupports(world) : [];
    const riverSpans = installedSupports.length > 0;
    const spot = riverSpans ? { left: 54, top: 78 } : wallMount ?? (bench ? { left: [26, 60, 86][benchIndex], top: 24 + benchIndex * 5 } : t.id === "equipped-sword" && t.position ? t.position : layout.pointFor(t.id));
    const machine = machineArtState(t,world), discovery = discoveryProp(t, world), discoveryLabel = discoveryPropLabel(t, world), terrain = discoveryTerrain(world, t.id);
    const size = paintedPropSize(t, world);
    const footprint = riverSpans ? { width: "40%", aspectRatio: `${RIVER_BRIDGE_IMAGE.width} / ${RIVER_BRIDGE_IMAGE.height}` } : sceneSize(size, bench ? WORKBENCH_WIDTH : 1000);
    const propName = characterName(t);
    const captionId = `${descriptionPrefix}-caption-${t.id}`;
    const actionId = `${descriptionPrefix}-inspect-${t.id}`;
    const caption = discoveryLabel ?? (torch ? t.tags.includes("burning") ? "WALL TORCH" : "UNLIT" : door ? t.id === "supply-hatch" ? <>ALCOVE<br/>{t.tags.includes("open")?"OPEN":"LOCKED"}</> : t.id === "alcove-return" ? <>TO KEVIN<br/>{t.tags.includes("open")?"OPEN":"LATCH CLOSED"}</> : t.id === "stores-door" && world.living ? <>{t.tags.includes("open")?"OPEN":"CLOSED"}<br/>{loadingRampState(world)==="rope"?"LINE SECURED":loadingRampState(world)==="broken"?"RAMP BROKEN":"RAMP REPAIRED"}</> : holdingGate(world) ? "MILO HOLDS" : conditions.braced ? tiedOpenMaterial(world,t.id) ? "TIED OPEN" : "BRACED OPEN" : t.tags.includes("open") ? "OPEN" : "CLOSED" : t.id === "conduit" ? <>CONDUIT<br />{t.tags.includes("open") && !t.tags.includes("broken") ? "OPEN" : "STOPPED"}</> : t.id === "bell" ? t.tags.includes("quiet") ? "MUFFLED" : "BELL" : t.water !== undefined ? t.id === "echo-water" ? t.water > 0 ? `RESERVE ${t.water}` : "EMPTY RESERVE" : `WATER ${t.water}` : machine ? <>{propName}<br /><span data-machine-label={t.id}>{machine.label}</span></> : propName);
    const captionDescribesState = !riverSpans && (typeof caption !== "string" || caption.toLowerCase() !== propName.toLowerCase());
    return <Fragment key={t.id}><button data-scene-target={t.id} data-stage-target={t.id === room.door ? t.tags.includes("open") ? "exit-open" : "exit-closed" : undefined} data-wall-mounted={wallMount ? true : undefined} data-discovery-terrain={terrain ? t.id : undefined} data-river-construction={discovery?.asset === RIVER_BRIDGE_ASSET || undefined} data-wall-opening={opening ? openingState(world,t) : undefined} data-machine={machine ? true : undefined} data-source={t.id === "lift-route-plan" || undefined} data-in-transit={playback.beat?.kind === "transfer" && playback.beat.target === t.id && playback.beat.interaction?.kind === "place" || undefined} ref={node => { if (node) figures.current.set(t.id, node); else figures.current.delete(t.id); }} className={`${styles.roomProp} ${door ? styles.exitProp : ""}`} style={{ ...(opening ? paintedBox(opening.hit ?? opening.box) : { ...footprint, left: `${spot.left}%`, top: `${spot.top}%` }), zIndex: riverSpans ? 690 : bench ? selected === t.id ? 2 : 1 : Math.round(spot.top * 10) }} onClick={() => onSelect(t.id)} aria-labelledby={riverSpans ? `${actionId} ${captionId}` : actionId} aria-describedby={captionDescribesState ? `${captionId} ${descriptionPrefix}-${t.id}` : `${descriptionPrefix}-${t.id}`} aria-pressed={selected === t.id} data-reaction={playback.beat?.target === t.id ? playback.beat.kind : playback.beat?.kind === "transfer" && (playback.beat.item?.place === t.id || t.id === "player") ? "handover" : undefined} data-object-condition={t.tags.join(" ")} data-loose-material={!wallMount && !torch && !door && t.id !== "conduit" && t.id !== "bell" && t.id !== "lift-route-plan" && t.id !== "archive-thud-record" && t.water === undefined || undefined}>
      {opening ? null : riverSpans ? <RiverSupportArt supports={installedSupports} /> : terrain ? <span className={styles.terrainTarget} aria-hidden="true" /> : discovery ? <LoosePropArt thing={t} world={world} speed={playback.speed} /> : t.water !== undefined ? <WaterJugArtwork /> : torch ? <WallTorchArtwork lit={t.tags.includes("burning")} /> : t.id === "conduit" ? <AtlasSprite part="relay" /> : <LoosePropArt thing={t} world={world} speed={playback.speed} />}

      {(t.water !== undefined || torch || door || t.id === "conduit" || t.id === "bell") && <ConditionArt thing={t.id==="stores-door"?{...t,tags:t.tags.filter(tag=>tag!=="broken")}:t} covered={world.attachments.some(a => a.target === t.id && a.mode === "smother")} />}
      {door && t.id !== "stores-door" && t.id === room.door && conditions.braced && !holdingGate(world) && !tiedOpenMaterial(world,t.id) && <span className={styles.doorBrace} role="img" aria-label="The gate is held open by a support" />}
      <small id={captionId} data-object-label={t.id}>{caption}</small>
    </button><span id={actionId} hidden>Inspect {propName}</span></Fragment>;
  };
  const lastSoundThing = world.lastSound && things.find(t => t.id === world.lastSound!.source);
  const soundPoint = layout.soundPoint;
  return <div id="journey-room" className={styles.room} role="region" aria-label="The room as it is now">
    <div className={styles.roomCanvas} data-room-canvas>
    <div className={stage.header}>
      <strong className={stage.name}>{room.name}</strong>
      <div className={stage.status}>
        <span>Turn {world.turn} · Suspicion {world.alert}/5</span>
        <span className={stage.pips} aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <i key={i} data-filled={i < world.alert || undefined} />)}</span>
      </div>
    </div>
    <div ref={painting} data-room-painting className={`${styles.painting} ${stage.painting} ${onWalk ? styles.walkable : ""} ${conditions.dark ? styles.darkRoom : ""} ${conditions.smoke ? styles.smokyRoom : ""}`} style={{ backgroundImage: "none", "--item-play-state": playback.paused ? "paused" : "running", "--room-reveal-duration": `${1000/playback.speed}ms` } as CSSProperties} data-discovery-room={discoveryRoom(world) ? world.room : undefined} data-river-side={world.room === 13 ? world.discovery?.riverSide : undefined} data-light={conditions.dark ? "dark" : "lit"} data-walking={!!destination || undefined}
      role={onWalk ? "group" : undefined} aria-label={onWalk ? "Room floor. Tap clear floor to walk. Use arrow keys or WASD when focused." : undefined} tabIndex={onWalk ? 0 : undefined}
      onPointerDown={event => { pointer.current = { x: event.clientX, y: event.clientY }; }} onPointerCancel={() => { pointer.current = null; }}
      onClickCapture={event=>{
        const target=(event.target as Element).closest<HTMLButtonElement>('button[data-scene-target]');
        if(!target)return;
        const start=pointer.current;pointer.current=null;
        setInspectionChoice(null);
        // Keyboard and assistive activation already identify an exact button.
        if(event.detail===0 || playback.beat)return;
        if(start && Math.hypot(event.clientX-start.x,event.clientY-start.y)>8){
          event.preventDefault();event.stopPropagation();return;
        }
        const ids=sceneInspectionTargets(event.currentTarget,event.clientX,event.clientY).filter(id=>selectable.some(t=>t.id===id));
        if(ids.length<2)return;
        event.preventDefault();event.stopPropagation();
        setInspectionChoice({world,ids,trigger:target,key:++inspectionSerial.current});
      }}
      onClick={event => {
        if ((event.target as Element).closest("button, a, input, select, details") || !pointer.current) return;
        const start = pointer.current; pointer.current = null;
        setInspectionChoice(null);
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        go({ left: (event.clientX - bounds.left) / bounds.width * 100, top: (event.clientY - bounds.top) / bounds.height * 100 });
      }}
      onKeyDown={event => {
        if (event.target !== event.currentTarget || event.repeat) return;
        const delta: Record<string, [number, number]> = { ArrowLeft: [-6, 0], a: [-6, 0], ArrowRight: [6, 0], d: [6, 0], ArrowUp: [0, -6], w: [0, -6], ArrowDown: [0, 6], s: [0, 6] };
        const step = delta[event.key]; if (!step) return;
        event.preventDefault(); const position = currentPosition(); go({ left: position.left + step[0], top: position.top + step[1] });
      }}>
      <Image
        key={room.art}
        unoptimized
        src={plate ? `/living-dungeon/${plate.background}` : room.art}
        alt=""
        fill
        loading="eager"
        fetchPriority="high"
        sizes="(max-width: 700px) 100vw, (max-width: 1180px) 80vw, 1020px"
        className={stage.backdrop}
      />
      <WallChanges world={world} things={things} />
      <div className={stage.light} data-sunlight={world.room === 13 || undefined} aria-hidden="true" />
      <div className={styles.atmosphere} aria-hidden="true" />
      {deeperJourney(world) && world.room===6 && <svg className={styles.worksWater} viewBox="0 0 1000 667" role="img" aria-label={worksPassable(world)?"The water has drained from the passage":"Floodwater covers the passage to the old lift"} data-water-state={worksPassable(world)?"drained":"flooded"}>
        <defs><linearGradient id="works-water-fade" x1="0" x2="1"><stop stopColor="#2c7684" stopOpacity="0"/><stop offset=".6" stopColor="#2c7684" stopOpacity=".2"/><stop offset="1" stopColor="#2c7684" stopOpacity=".62"/></linearGradient></defs>
        <path d={worksPassable(world)?"M780 230Q900 210 1000 232V574Q865 562 735 550Z":"M680 209Q862 177 1000 210V591Q838 579 657 532Z"} fill="url(#works-water-fade)"/>
        <path d={worksPassable(world)?"M860 267Q930 258 1000 266":"M765 247Q882 235 1000 250"} fill="none" stroke="#b6d6d0" strokeWidth="3" opacity={worksPassable(world)?".25":".55"}/>
      </svg>}
      {world.room === 15 && plate?.furniture && <span className={styles.paintedThrone} data-discovery-scenery="throne" aria-hidden="true" style={paintedBox(plate.furniture.box)}>
        <FurnitureOcclusion background={plate.background} {...plate.furniture} />
      </span>}
      <CrossingArt world={world} onSelect={onSelect} /><EchoPreparations world={world} />
      {hasWorkbench(world) && <div className={styles.workspace} style={{ left: `${BENCH_POSITION.left}%`, top: `${BENCH_POSITION.top}%`, width: `${WORKBENCH_WIDTH / 10}%`, aspectRatio: String(WORKBENCH_ASPECT), zIndex: Math.round(BENCH_POSITION.top * 10) }} role="group" aria-label="Worktable">
        {plate?.furniture && <FurnitureOcclusion background={plate.background} {...plate.furniture} />}{layout.bench.map((t, i) => materials.bench.includes(t) ? renderProp(t, i) : null)}
        <span data-room-landmark="workspace" className={styles.zoneTable}>WORKSPACE</span>
      </div>}
      {layout.people.map(t => {
        const riding = world.room === 13 && !!world.discovery?.riding;
        const mounted = riding && t.id === "player";
        const mountTarget = riding && t.id === "safari-wildebeest";
        const animal = layout.pointFor("safari-wildebeest");
        const spot = mounted ? animal : layout.pointFor(t.id);
        const size = mounted ? MOUNTED_ART_SCALE : CHARACTER_ART_SCALE[t.id as SceneCharacter];
        const walking = mounted ? acting.moving === "safari-wildebeest" : t.id === "player" && !!destination || acting.moving === t.id || companionMotion.moving === t.id;
        const pose = characterInteraction(playback.beat, t.id);
        const reaction = interactionReaction(playback.beat, t.id);
        const usesHands = pose && ["offering", "receiving", "reaching", "working", "pouring", "reading", "throwing"].includes(pose);
        const action = playback.beat?.interaction;
        const swordShownInAction = action?.materials?.some(material => material.id === "equipped-sword");
        let direction = t.id === "gary" && arrival && !playback.beat ? { facing: layout.pointFor("player").left < spot.left ? "left" as const : "right" as const, orientation: "north" as const }
          : t.id === "player" && (!visibleMoment || destination) ? heading
          : t.id === "milo" && companionBeat ? companionMotion.headingFor(t.id, spot) : acting.headingFor(t.id, spot);
        if (mounted) direction = acting.headingFor("safari-wildebeest", animal);
        else if (pose && !walking && action?.from && action.to) {
          const focus = action.gesture === "pickup" ? action.from : action.actor === t.id || action.kind === "repair" ? action.to : action.from;
          const from = { x: spot.left, y: spot.top }, to = { x: focus.left, y: focus.top };
          direction = { facing: movementFacing(from, to, direction.facing), orientation: movementOrientation(from, to, direction.orientation) };
        }
        return <button key={t.id} data-scene-target={t.id} data-stage-target={t.id === "player" ? "player" : "actor"} ref={node => { if (node) figures.current.set(t.id, node); else figures.current.delete(t.id); if (t.id === "player") player.current = node; }}
          data-person-id={t.id} data-mount-target={mountTarget || undefined} data-mounted={mounted || undefined} data-walking={walking || undefined} data-defeated={vitality(world, t.id).health === 0 || undefined}
          data-back-wall={spot.top < 35 || undefined} data-interaction-role={pose} className={styles.figure}
          style={{ ...sceneSize({ ...size, height: visibleActorHeight(size.height * floorScale(spot), spot.top) }), margin: 0, left: `${spot.left}%`, top: `${spot.top}%`, zIndex: Math.round(spot.top * 10) + (mountTarget ? 1 : 0) }}
          onClick={() => onSelect(t.id)} aria-label={`Inspect ${characterName(t)}`} aria-describedby={`${descriptionPrefix}-${t.id}`} aria-pressed={selected === t.id} data-reaction={reaction}>
          {!mountTarget && <CharacterMotion key={pose || reaction ? playback.key : t.id} thing={t} world={world} walking={walking} facing={direction.facing}
            reaction={reaction} acting={pose} paused={playback.paused} speed={playback.speed} duration={playback.beat ? beatDuration(playback.beat) : undefined}>
            {mounted ? <MountedAvatar facing={direction.facing} moving={walking} /> : t.id === "player" && (world.swordSheathed || !playerHasSword || usesHands) ? <SheathedAvatar unarmed={!playerHasSword || swordShownInAction} orientation={direction.orientation} facing={direction.facing} walking={walking} />
              : <CastSprite character={t.id as SceneCharacter} spriteSrc={t.id === "milo" ? "/characters/milo-wrongturn-scene-v1.webp" : undefined} orientation={t.id === "player" ? direction.orientation : "north"} facing={t.id === "player" ? direction.facing : "right"} walking={walking} />}
            <ConditionArt thing={t} world={world} />
          </CharacterMotion>}
          {t.id === "witness" && <CarriedReport world={world} />}
          {vitality(world, t.id).health < vitality(world, t.id).max && <span className={styles.figureHealth} role="img" aria-label={`${characterName(t)}: ${vitality(world, t.id).health}/${vitality(world, t.id).max} health`}><i style={{ width: `${vitality(world, t.id).health / vitality(world, t.id).max * 100}%` }} /></span>}
          {t.id === "player" && <svg className={styles.companion} viewBox="0 0 1254 1254" aria-hidden="true"><RookSprite x={0} y={0} size={1254} src="/characters/rook-fairy-scene-v1.webp" /></svg>}
        </button>;
      })}
      <MiloHoldArt world={world} />
      <ReportCourierArt world={world} />
      <SceneAnnotations world={world} layout={layout} painting={painting} figures={figures} moving={!!destination || !!companionMotion.moving || !!acting.moving} focus={playback.beat?.target ?? selected} selected={selected} onSelect={onSelect} descriptionPrefix={descriptionPrefix} />
      <span data-room-landmark="entrance" className={styles.zoneEntry}>ENTRANCE</span>
      {destination && <span className={styles.walkMarker} style={{ left: `${destination.left}%`, top: `${destination.top}%` }} aria-hidden="true" />}
      {things.filter(t => isMountedTorch(t) || t.id === room.door || t.id === "supply-hatch" || t.id === "conduit").map(t => renderProp(t))}
      {materials.floor.map(t => renderProp(t))}
      {world.swordCustody?.holder === "floor" && world.swordCustody.room === world.room && renderProp(swordCustodyItem(world)!)}
      {arrival}
      {soundPoint && <div className={styles.soundMark} style={{ left: `${soundPoint.left}%`, top: `${soundPoint.top - 4}%`, zIndex: 1000 }} role="img" aria-label={`Last sound: ${lastSoundThing?.name ?? "a moved or used-up object"}`}>◎</div>}
      {conditions.fires.filter(id=>!isWallTorch(id)).map(id => { const t = things.find(t => t.id === id)!; const spot = layout.pointFor(t.id); return <div key={id} className={styles.fireMark} style={{ left: `${spot.left}%`, top: `${spot.top - 4}%`, zIndex: 1000 }} role="img" aria-label={`${characterName(t)}: burning`}><span />{characterName(t)}</div>; })}
      {playback.beat && <RoomMoment key={playback.key} beat={playback.beat} world={world} speed={playback.speed} paused={playback.paused} preparing={playback.preparing} />}
      {choice && <SceneInspectionChoice key={choice.key} things={choice.ids.flatMap(id=>selectable.find(t=>t.id===id)??[])} onDismiss={dismissInspectionChoice} onSelect={id=>{setInspectionChoice(null);onSelect(id);}} />}
    </div>
    </div>
    <div className={styles.sceneInfo} data-room-information>
    {beforeRoomInfo}
    {visibleMoment && <RoomMomentControls moment={visibleMoment} playback={playback} />}
    {kevinThankYouOffer(world) && kevinThankYouOffer(resolvedWorld) && <div className={styles.npcOffer} aria-label="Kevin’s thank-you offer"><span>Kevin has a thank-you for you.</span><button onClick={() => {
      onSelect("kevin");
      if (!compact) requestAnimationFrame(() => {const card=document.getElementById("journey-npc-motive");card?.focus({preventScroll:true});card?.scrollIntoView({block:"center",behavior:"instant"});});
    }}>See his offer</button></div>}
    {deeperJourney(world) && world.room===6 && <p className={styles.deepStatus} role="status">{worksPassable(world)?"The water has lowered":worksCrossing(world)?"A safety line crosses the flood":"Floodwater blocks the passage"} · {worksPowered(world)?"Water power reaches the Old Lift":"The Old Lift has no water power"}</p>}
    {heartJourney(world) && world.room===9 && <p className={styles.deepStatus} role="status">Forge: {forgeReady(world)?"ready to shape equipment":foundryCooled(world)?"cooled · needs a patch":"hot · needs cooling and repair"}</p>}
    {heartJourney(world) && world.room===10 && <p className={styles.deepStatus} role="status">Heart authority: {sealAuthority(world)?"actual seal or wired order":"no seal or registered order"}</p>}
    {heartJourney(world) && world.room===11 && <p className={styles.deepStatus} role="status">Escape routes: {escapeRoutesOpen(world)?"open":"closed"} · Machinery: {heartStopped(world)?"stopped":"running"}</p>}
    {deeperJourney(world) && world.room===8 && <p className={styles.deepStatus} role="status">Old Lift: {liftReady(world)?"ready to rise":"needs water power or a repaired winch"}</p>}
    {emergencyExit && onEmergencyEscape && <section className={styles.emergencyExit} aria-label="Emergency exit">
      <div><b>Emergency route open</b><span id={`${descriptionPrefix}-escape-summary`}>Opened from the Heart. Leaving finishes this journey.</span></div>
      <div id={`${descriptionPrefix}-escape-note`} className={styles.escapeNote}>
        {emergencyExit.blocked && <p>{emergencyExit.blocked}</p>}
        {emergencyExit.brokenPromises.length > 0 && <><p>Leaving now breaks {emergencyExit.brokenPromises.length === 1 ? "this promise" : "these promises"}:</p><ul>{emergencyExit.brokenPromises.map(promise => <li key={promise}>{promise}</li>)}</ul></>}
      </div>
      <button onClick={onEmergencyEscape} disabled={helperDisabled || !!playback.beat || !!emergencyExit.blocked} aria-describedby={`${descriptionPrefix}-escape-summary${emergencyExit.blocked || emergencyExit.brokenPromises.length ? ` ${descriptionPrefix}-escape-note` : ""}`}>Leave via emergency route</button>
    </section>}
    <DiscoveryStatus world={world} />
    <ReportStatus world={world} onSelect={onSelect} onWait={onHelperAction?()=>onHelperAction("wait"):undefined} disabled={helperDisabled} />
    {activeHelper(world) && <section className={styles.helperStatus} aria-label={activeHold(world) ? "Milo’s support" : "Milo's errand"}>
      <p role="status"><b>Milo:</b> {helperStatus(world)}</p>
      {onHelperAction && activeHelper(resolvedWorld) && <div><button disabled={helperDisabled} onClick={() => onHelperAction("cancel")}>Stop Milo</button><button disabled={helperDisabled} title="Take a turn while Milo continues his errand" onClick={() => onHelperAction("wait")}>{activeHold(world) && world.helper!.phase === "holding" ? "Wait a turn" : "Wait for Milo"}</button></div>}
    </section>}
    {activeCompany(world) && <div className={styles.companyStatus} aria-label="Milo's company"><span role="status">{world.miloWaiting ? waitingMessage(world) : world.company!.status === "waiting" ? "Milo waits here. Call him before leaving." : world.company!.status === "blocked" ? "Milo’s path is blocked. Come closer or clear the way." : "Milo is following you."}</span>{onHelperAction && miloIsPresent(resolvedWorld) && activeCompany(resolvedWorld) && <button disabled={helperDisabled} aria-label={following(resolvedWorld) ? "Milo, wait here" : "Milo, follow me"} onClick={()=>onHelperAction(following(resolvedWorld) ? "stay" : "follow")}>{following(resolvedWorld) ? "Wait here" : "Follow me"}</button>}</div>}
    <div className={styles.roomTools}>
    {onWalk && !visibleMoment && <div className={styles.walkStatus} aria-live="polite">{walkingDisabled ? world.won ? "Your journey is complete." : "Walking is unavailable right now." : walkHint || (arrivalHint ? `Tilly: ${arrivalHint}` : "Tap clear floor to walk · no turn spent.")}</div>}
      <RoomMaterials world={world} onSelect={onSelect} />
    </div>
    {things.map(t => <span key={t.id} id={`${descriptionPrefix}-${t.id}`} className={styles.sceneDescription}>{itemCondition(world, t)}</span>)}
    <div className={styles.conditions} aria-label="Room conditions"><b>{conditions.dark ? "Dark" : "Lit"}{conditions.smoke ? " · Smoke" : ""}{holdingGate(world) ? " · Milo holds gate" : conditions.braced ? tiedOpenMaterial(world,room.door) ? " · Gate tied open" : " · Gate braced" : ""}</b><span>{campaignRoomGoal(world) ?? currentGoal(world)}</span>{conditions.smoke && <span>A loose fire burns out after {remaining} more {remaining === 1 ? "attempt" : "attempts"}.</span>}</div>
    {!compact && <label className={styles.scenePicker}>Find a person or object
      <select value={selected && things.some(t => t.id === selected) ? selected : ""} onChange={event => { if (event.target.value) onSelect(event.target.value); }}>
        <option value="">Choose something to inspect</option>
        {things.map(t => <option key={t.id} value={t.id}>{characterName(t)} — {sceneLocation(world, t)}</option>)}
      </select>
    </label>}
    {!compact && <div className={styles.roomBottom}>Looking costs nothing. Carried belongings are also in the list.{materials.overflow.length > 0 && " Open Materials in the room to see the remaining loose items."}</div>}
    {children}
    </div>
  </div>;
}

export function JourneyPortrait({ person }: { person: Thing }) {
  const art = person.id === "gary" ? getEnemyArt(1,1) : person.id === "echo" ? getEnemyArt(3,31) : person.id === "witness" ? WITNESS_ART : person.id === "thud" ? getEnemyArt(2,1) : person.id === "overseer" ? getEnemyArt(3,21) : person.id === "rune-keeper" ? getEnemyArt(2,21) : person.id === "court-king" ? getEnemyArt(3,31) : person.id === "court-queen" ? getEnemyArt(0,31) : null;
  if (person.id === "safari-crocodile" || person.id === "safari-wildebeest") return <svg className={styles.portrait} viewBox={person.id === "safari-crocodile" ? "65 15 1470 973" : "0 20 1208 1267"} role="img" aria-label={`Portrait of ${person.name}`}><image href={`/living-dungeon/discovery/${person.id}-v1.webp`} width={person.id === "safari-crocodile" ? 1536 : 1222} height={person.id === "safari-crocodile" ? 1024 : 1287} /></svg>;
  const src = art?.src ?? (person.id === "kevin" ? "/characters/merchant-quartermaster-kevin.webp" : person.id === "milo" ? MILO_PORTRAIT : "/dungeon/adventurer-south.webp");
  const box = person.id === "gary" ? "205 25 330 330" : person.id === "echo" ? "650 45 400 400" : person.id === "kevin" ? "585 85 280 280" : person.id === "witness" ? WITNESS_FACE : person.id === "thud" ? "675 135 350 350" : person.id === "overseer" ? "620 40 360 360" : person.id === "milo" ? "0 0 1254 1254" : person.id === "rune-keeper" ? "645 135 410 410" : person.id === "court-king" ? "650 45 400 400" : person.id === "court-queen" ? "705 35 320 320" : "155 15 195 195";
  return <svg className={styles.portrait} viewBox={box} role="img" aria-label={`Portrait of ${characterName(person)}`}><image href={src} width={art?.width ?? (person.id === "kevin" ? 1672 : person.id === "player" ? 480 : 1254)} height={art?.height ?? (person.id === "kevin" ? 941 : person.id === "player" ? 499 : 1254)} /></svg>;
}
