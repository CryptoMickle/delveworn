"use client";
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

/** Painted material families preserve arbitrary player names and checked abilities. */
export function LoosePropArt({thing:t,world}:{thing:Thing;world?:World}) {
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
  return <svg viewBox={original?"100 110 1336 780":"0 0 120 100"} aria-hidden="true" data-prop-shape={shape} data-item-art={asset} data-machine-state={machine?.state} data-machine-active={machine?.active||undefined} data-prop-condition={t.tags.includes('broken')?'broken':t.tags.includes('open')?'open':'intact'}>
    <image href={`/living-dungeon/items/${asset}-v1.webp`} width={original?1536:120} height={original?1024:100} preserveAspectRatio="xMidYMax meet"/>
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
