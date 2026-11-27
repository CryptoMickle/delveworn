"use client";
import { useRef } from "react";
import { useAnimationPhase } from "./use-animation-phase";
import machineStyles from "./machine-motion.module.css";
import { AtlasSprite } from "../mind/art";
import { WaterJugArtwork, HandTorchArtwork } from "../item-art";
import type { Thing, World } from "./engine";
import { displayPropShape } from "./prop-shape";
import { paintedMaterial } from "./painted-material";
import { machineArtState } from "./machine-art-state";
import { isWallTorch } from "./rooms";
import { burningPerson } from "./projectiles";
import { hasLockedChain } from "./restraint-description";
import { discoveryProp, discoveryImageGeometry } from "./discovery-scene";

// Keep the shaft and the lower gearing fixed while the two weighted arms rotate.
function GovernorArt({ src }: { src: string }) {
  const slice = (x: number, y: number, width: number, height: number) =>
    <svg x={x} y={y} width={width} height={height} viewBox={`${x} ${y} ${width} ${height}`} overflow="hidden">
      <image href={src} width="427" height="640" />
    </svg>;
  return <svg width="120" height="100" viewBox="0 0 427 640" preserveAspectRatio="xMidYMax meet">
    {slice(0, 272, 427, 368)}{slice(188, 0, 52, 272)}
    <g className={machineStyles.flyweights} data-machine-motion="governor">
      {slice(0, 0, 188, 272)}{slice(240, 0, 187, 272)}
    </g>
  </svg>;
}

function RunningMachineArt({ asset, src, speed }: { asset: string; src: string; speed: number }) {
  const moving = useRef<SVGGElement>(null);
  useAnimationPhase(moving, speed, asset);
  return <g ref={moving}>{asset === "heart-governor" ? <GovernorArt src={src} /> : <>
    <image href={src} width="120" height="100" preserveAspectRatio="xMidYMax meet" />
    <path data-machine-motion="outflow" className={machineStyles.outflow}
      d="M17.4 71 Q10.8 79 9.6 88 T7.4 98 M15.2 73 Q9.3 83 8.4 93" fill="none" stroke="#b1eddf" strokeWidth="1.1" strokeLinecap="round" strokeDasharray="1.8 4.5" />
  </>}</g>;
}

/** Painted material families preserve arbitrary player names and checked abilities. */
export function LoosePropArt({thing:t,world,speed=1}:{thing:Thing;world?:World;speed?:number}) {
  const discovery = discoveryProp(t, world);
  const geometry=discovery ? discoveryImageGeometry(discovery.asset) : null;
  if (discovery && geometry) return <svg viewBox={geometry.viewBox} aria-hidden="true" data-discovery-art={t.id} data-prop-condition={t.tags.includes("open") ? "open" : "intact"}><image href={discovery.asset} width={geometry.width} height={geometry.height} /></svg>;
  if(t.id==="equipped-sword")return <svg viewBox="0 0 1024 1024" aria-hidden="true" data-item-art="adventurer-sword"><image href="/living-dungeon/items/adventurer-sword-v1.webp" width="1024" height="1024"/></svg>;
  if(isWallTorch(t.id))return <HandTorchArtwork lit={t.tags.includes("burning")} fallen={!!t.position}/>;
  if(t.water!==undefined)return <WaterJugArtwork/>;
  if(t.id==="bell")return <AtlasSprite part="bell"/>;
  const functions=world?.living?.functions[t.id]??[], machine=machineArtState(t,world);
  const asset=machine?.asset??paintedMaterial(t,functions), original=['cord-coil','folded-fabric'].includes(asset);
  const shape=machine||['foundry-patch','foundry-metal','foundry-tongs','control-seal','pens-harness','pens-bar','lift-salvage'].includes(t.id)?t.id:functions.includes('heat-guard')?'heat-guard':functions.includes('heavy-pry')?'pens-bar':displayPropShape(t,functions);
  const src = `/living-dungeon/items/${asset}-v1.webp`;
  return <svg viewBox={original?"100 110 1336 780":"0 0 120 100"} aria-hidden="true" data-prop-shape={shape} data-item-art={asset} data-machine-state={machine?.state} data-machine-active={machine?.active||undefined} data-prop-condition={t.tags.includes('broken')?'broken':t.tags.includes('open')?'open':'intact'}>
    {machine?.active && (asset === "heart-governor" || asset === "works-pump-powered")
      ? <RunningMachineArt asset={asset} src={src} speed={speed} />
      : <image href={src} width={original?1536:120} height={original?1024:100} preserveAspectRatio="xMidYMax meet"/>}
    <svg x={original?100:0} y={original?110:0} width={original?1336:120} height={original?780:100} viewBox="0 0 100 100">
      <ConditionArt thing={machine?{...t,tags:t.tags.filter(tag=>(tag!=='broken'||!asset.endsWith('-broken'))&&tag!=='wet')}:t} covered={world?.attachments.some(a=>a.target===t.id&&a.mode==='smother')}/>
    </svg>
  </svg>;
}

export function ConditionArt({ thing: t, world, covered = false }: { thing: Thing; world?: Pick<World, "living" | "combat">; covered?: boolean }) {
  const chained = hasLockedChain(world ?? {}, t);
  return <svg viewBox="0 0 100 100" className="condition-art" aria-hidden="true" data-restraint-art={t.tags.includes("bound") ? chained ? "locked-chain" : "rope" : undefined} data-condition-art={t.tags.filter(tag => ["bound", "wet", "quiet", "broken", "disguised", "distracted", "friendly"].includes(tag)).join(" ")}>
    {world && burningPerson(world,t.id) && <g data-burning-person={t.id} className="person-flames">{[15,38,60].map((x,i)=><svg key={x} x={x} y={31+i%2*13} width="30" height="53" viewBox="345 30 320 520"><image href="/living-dungeon/items/wall-torch-lit-v1.webp" width="1024" height="1536"/></svg>)}</g>}
    {chained ? <image href="/living-dungeon/items/locked-chain-v1.webp" x="20" y="58" width="62" height="28"/> : t.tags.includes("bound") && <image href="/living-dungeon/items/rope-restraint-v1.webp" x="20" y="58" width="62" height="24"/>}
    {(t.kind === "object" && t.tags.includes("quiet") || covered) && <image href="/living-dungeon/items/muffling-cloth-v1.webp" x="8" y="42" width="84" height="48"/>}
    {t.kind !== "person" && t.tags.includes("wet") && <g fill="#a8d6dd" stroke="#437986" strokeWidth="1">{[20,48,77].map((x,i)=><path key={x} d={`M${x} ${35+i*12}q-10 16 0 16t0-16Z`} />)}</g>}
    {t.tags.includes("broken") && <g><rect x="23" y="79" width="54" height="18" rx="4" fill="#261c17e6"/><text x="50" y="92" textAnchor="middle" fill="#efc29e" fontSize="11">Broken</text></g>}
  </svg>;
}
