"use client";
import { useId } from "react";
import { AtlasSprite } from "../mind/art";
import { WaterJugArtwork, HandTorchArtwork } from "../item-art";
import type { Thing, World } from "./engine";
import { displayPropShape } from "./prop-shape";
import {heartProp,HeartPropArt} from './heart-prop-art';
import { isWallTorch } from "./rooms";
import { burningPerson } from "./projectiles";
import {hasLockedChain} from './restraint-description';

/** Material-based silhouettes: no claim that an arbitrary AI name has bespoke artwork. */
export function LoosePropArt({ thing: t, world }: { thing: Thing; world?: Pick<World,"living"|"attachments"> }) {
  const id = useId(), functions = world?.living?.functions[t.id] ?? [], shape = displayPropShape(t, functions);
  if (isWallTorch(t.id)) return <HandTorchArtwork lit={t.tags.includes("burning")} fallen={!!t.position} />;
  if (t.water !== undefined) return <WaterJugArtwork />;
  if (t.id === "bell") return <AtlasSprite part="bell" />;
  if (t.id === "key") return <svg viewBox="0 0 120 100" aria-hidden="true" data-prop-shape="key" data-item-art="iron-key" data-prop-condition={t.tags.includes("broken")?"broken":"intact"}>
    <image href="/living-dungeon/items/iron-key-v1.webp" x="10" width="100" height="100" />
    <ConditionArt thing={t} covered={world?.attachments.some(a=>a.target===t.id&&a.mode==="smother")} />
  </svg>;
  if(heartProp(t))return <HeartPropArt thing={t} id={id}/>;
  if(functions.includes('heat-guard'))return <svg viewBox="0 0 120 100" aria-hidden="true" data-prop-shape="heat-guard"><path d="m22 75 10-53 28-10 27 11 11 52-39 16Z" fill="#5a6a5c" stroke="#222f25" strokeWidth="4"/><path d="M34 30q26 10 50 0L90 69q-30 12-60 0Z" fill="#a79062" stroke="#d3bb83" strokeWidth="3"/><path d="m43 35-4 29m23-24v28m13-31 6 27" stroke="#645536" strokeWidth="3"/></svg>;
  if(functions.includes('heavy-pry'))return <DeepPropArt thing={{...t,id:'pens-bar'}} id={id}/>;
  if (["works-pump","works-sluice","lift-winch","pens-harness","pens-bar","lift-salvage"].includes(t.id)) return <DeepPropArt thing={t} id={id} />;
  if(shape==='rope'||shape==='cloth')return <svg viewBox="100 110 1336 780" aria-hidden="true" data-prop-shape={shape} data-prop-condition={t.tags.includes('broken')?'broken':'intact'}>
    <image href={`/living-dungeon/items/${shape==='rope'?'cord-coil':'folded-fabric'}-v1.webp`} width="1536" height="1024"/>
    <svg x="100" y="110" width="1336" height="780" viewBox="0 0 100 100"><ConditionArt thing={t} covered={world?.attachments.some(a=>a.target===t.id&&a.mode==='smother')}/></svg>
  </svg>;
  const cloth = t.tags.includes("cloth") || functions.includes("screen");
  return <svg viewBox="0 0 120 100" aria-hidden="true" data-prop-shape={shape} data-prop-condition={t.tags.includes("broken") ? "broken" : "intact"}>
    <defs>
      <linearGradient id={`${id}-wood`} x2="0" y2="1"><stop stopColor="#c39456" /><stop offset=".3" stopColor="#846039" /><stop offset="1" stopColor="#382b1c" /></linearGradient>
      <linearGradient id={`${id}-cloth`} x2="1" y2="1"><stop stopColor="#a28b69" /><stop offset=".45" stopColor="#645b42" /><stop offset="1" stopColor="#302f24" /></linearGradient>
      <linearGradient id={`${id}-metal`} x2="1" y2=".6"><stop stopColor="#292d2c" /><stop offset=".42" stopColor="#b0b2a3" /><stop offset=".62" stopColor="#5e6862" /><stop offset="1" stopColor="#252b28" /></linearGradient>
    </defs>
    <ellipse cx="60" cy="90" rx="50" ry="7" fill="#090d0980" />
    <g opacity={t.tags.includes("broken") ? .65 : 1}>
    {shape === "lure" ? <>
      <svg x="12" y="2" width="78" height="86" style={{width:78,height:86}}><AtlasSprite part="bell" /></svg>
      <path d="M51 67q-4 24 25 21c43 0 41-21 25-20s-18 20-1 22" fill="none" stroke="#382616" strokeWidth="7" strokeLinecap="round" />
      <path d="M51 67q-4 24 25 21c43 0 41-21 25-20s-18 20-1 22" fill="none" stroke="#c4a36b" strokeWidth="4" strokeLinecap="round" />
      <path d="m50 65 5 7m8 13 2 6m20-4 2 5m17-11 4 1" fill="none" stroke="#72532f" strokeWidth="2" />
    </> : shape === "lever" ? <g transform="rotate(24 60 50)" strokeLinejoin="round">
      <path d="M52 24h13v59l-6 6-7-6Z" fill={`url(#${id}-wood)`} stroke="#342619" strokeWidth="3" />
      <path d="M51 39V20q0-12 14-13h18v10H68q-3 0-3 5v17Z" fill={`url(#${id}-metal)`} stroke="#252b27" strokeWidth="3" />
      <path d="m51 33 15 1m-15 7 15 1m-11 5v27" fill="none" stroke="#bd9b64" strokeWidth="3" />
    </g> : shape === "brace" ? <g strokeLinejoin="round">
      <path d="m23 86 26-65 10 4-25 65m51-4L63 24l-10 4 20 61M27 74l55-1M21 19l70-4 2 12-70 5Z" fill={`url(#${id}-wood)`} stroke="#382818" strokeWidth="4" />
      <path d="m34 78 36-44M45 31l28 40" stroke="#98703f" strokeWidth="5" />
      <circle cx="57" cy="27" r="3" fill="#252b27" />
    </g> : shape === "screen" ? <>
      <path d="m12 89 4-78 9 1 1 76M96 89l-3-76 9-1 6 79M18 23l82-7M17 79l85-4" fill="none" stroke={`url(#${id}-wood)`} strokeWidth="9" />
      <path d="M22 20 94 15 98 75 20 80Z" fill={`url(#${id}-${cloth ? "cloth" : "wood"})`} stroke="#302719" strokeWidth="2" />
      {[32,49,69,86].map(x => <path key={x} d={`M${x} 20q-5 30 0 56`} stroke={cloth ? "#b4a07866" : "#302719"} strokeWidth="2" fill="none" />)}
      {cloth && <path d="m25 22 4 5m-5 9 4 5m-5 9 4 5m-5 9 4 5m65-48-4 6m5 7-4 6m5 8-4 6m5 8-4 6" stroke="#d2bc84" strokeWidth="2" fill="none" />}
      <path d="m16 86-9 7m17-8 7 7m67-5-5 5m9-4 12 4" stroke="#765b35" strokeWidth="5" />
    </> : shape === "wood" ? <g fill={`url(#${id}-wood)`} stroke="#382818" strokeWidth="2"><path d="m9 42 96-16 6 18-96 16ZM11 66l89-17 11 13-91 24ZM19 28l85-5 4 12-85 6Z" /><path d="m23 48 73-13M31 70l61-12M33 30l57-4" stroke="#d0ac6c66" strokeWidth="1.5" /></g>
    : shape === "key" ? <g transform="rotate(-28 60 50)" fill={`url(#${id}-metal)`} stroke="#242825" strokeWidth="2"><circle cx="39" cy="37" r="17" /><circle cx="39" cy="37" r="8" fill="#15221a" /><path d="M37 52h9v29h16v-8h10v17H37Z" /></g>
    : shape === "tool" ? <><path d="m49 32 12 2-4 57-10-1Z" fill={`url(#${id}-wood)`} stroke="#382818" strokeWidth="2" /><path d="m24 22 57-4 10 6-2 19-60 3-6-8Z" fill={`url(#${id}-metal)`} stroke="#252c27" strokeWidth="3" /></>
    : shape === "chalk" ? <path d="m34 29 12-7 43 50-13 10-9-5Z" fill="#cdc5a7" stroke="#817a66" strokeWidth="3" />
    : shape === "food" ? <><path d="m18 74 7-34 56-15 23 47-33 17Z" fill={`url(#${id}-cloth)`} stroke="#3b3124" strokeWidth="3" /><path d="m31 55 15-32 44 22-3 22Z" fill="#c1a451" stroke="#70552c" strokeWidth="2" /><path d="m35 49 49 13" stroke="#dfc677" strokeWidth="3" /><circle cx="65" cy="46" r="4" fill="#896c36" /></>
    : <><path d="M34 23q25 10 53-1l-9 21q33 32 14 43-35 13-66-2-14-12 16-42Z" fill={`url(#${id}-cloth)`} stroke="#3b3124" strokeWidth="3" /><path d="m39 41 41 2m-36 9-10 27m39-25 8 23" stroke="#ac8c57" strokeWidth="4" /></>}
    </g>
    <ConditionArt thing={t} covered={world?.attachments.some(a=>a.target===t.id&&a.mode==="smother")} />
  </svg>;
}

/** Fixed chapter-two machines and their actual finite parts. Their state is visible on the room art. */
function DeepPropArt({thing:t,id}:{thing:Thing;id:string}) {
  const broken=t.tags.includes("broken"),open=t.tags.includes("open");
  return <svg viewBox="0 0 120 100" aria-hidden="true" data-prop-shape={t.id} data-prop-condition={broken?"broken":open?"open":"intact"}>
    <defs>
      <linearGradient id={`${id}-iron`} x2="1" y2="1"><stop stopColor="#b6a487"/><stop offset=".3" stopColor="#565d59"/><stop offset=".7" stopColor="#263230"/><stop offset="1" stopColor="#85918a"/></linearGradient>
      <linearGradient id={`${id}-bronze`} x2="1" y2="1"><stop stopColor="#dfc48a"/><stop offset=".45" stopColor="#8a6740"/><stop offset="1" stopColor="#3c3026"/></linearGradient>
      <linearGradient id={`${id}-leather`} x2="1" y2="1"><stop stopColor="#c6a06c"/><stop offset=".5" stopColor="#68432c"/><stop offset="1" stopColor="#2b241e"/></linearGradient>
    </defs>
    <ellipse cx="60" cy="92" rx="52" ry="6" fill="#091713a0"/>
    {t.id==="works-pump"&&<g stroke="#282a25" strokeLinejoin="round"><path d="M10 79h26V32q0-13 11-13h23v13H53q-4 0-4 5v39h60v11H10Z" fill={`url(#${id}-iron)`} strokeWidth="3"/><path d="M48 42h38v31H48Z" fill={`url(#${id}-bronze)`} strokeWidth="3"/><circle cx="67" cy="57" r="10" fill="#2d3936" stroke="#b29766" strokeWidth="3"/><path d="M60 54h13m-8-5v17" stroke="#c5b495" strokeWidth="2"/>{broken?<path d="m80 43-9 11 7 8-10 11" stroke="#171b18" strokeWidth="5" fill="none"/>:<path d="M48 70h38" stroke="#b6d0b9" strokeWidth="3"/>}</g>}
    {t.id==="works-sluice"&&<g strokeLinejoin="round"><path d="M15 82h90v8H15Z" fill={`url(#${id}-iron)`} stroke="#262b29" strokeWidth="3"/><path d="M37 77V38h46v39" fill="#344444" stroke="#b3a27d" strokeWidth="5"/><path d={open?"M39 55h42v17H39Z":"M39 36h42v40H39Z"} fill={`url(#${id}-iron)`} stroke="#2d302a" strokeWidth="3"/><circle cx="61" cy="31" r="20" fill="#26302d" stroke={`url(#${id}-bronze)`} strokeWidth="7"/><circle cx="61" cy="31" r="5" fill="#d4c399"/>{[0,45,90,135].map(angle=><path key={angle} d="M42 31h38" transform={`rotate(${angle} 61 31)`} stroke="#c0a779" strokeWidth="3"/>)}<path d="M20 81q17-7 34 0 16-7 30 0 13-6 22 0" fill="none" stroke="#6ba6a2" strokeWidth="3" opacity={open ? 0.5 : 0.9}/></g>}
    {t.id==="lift-winch"&&<g stroke="#252b28" strokeLinejoin="round"><path d="M12 80h96v9H12Z" fill={`url(#${id}-iron)`} strokeWidth="3"/><path d="m28 79 7-50h51l8 50" fill="none" stroke={`url(#${id}-bronze)`} strokeWidth="10"/><path d="M36 43q24-9 49 0v23q-25 10-49 0Z" fill={`url(#${id}-iron)`} strokeWidth="4"/><path d="M40 47q23 10 42 0m-42 8q23 10 42 0m-42 8q23 10 42 0" fill="none" stroke="#ba9b6e" strokeWidth="3"/><circle cx="89" cy="38" r="11" fill="#42504c" stroke="#b89e74" strokeWidth="5"/><path d={broken?"m88 39 15-18":"m89 37 17-15"} stroke={broken?"#793e36":"#bdad85"} strokeWidth="6"/></g>}
    {t.id==="pens-harness"&&<g fill="none" strokeLinejoin="round"><path d="M30 19 20 78l18 7 17-39 23 40 18-9-23-58" stroke={`url(#${id}-leather)`} strokeWidth="12"/><path d="M29 27q31 14 61 1M20 66q43 13 74 0" stroke="#b28a55" strokeWidth="8"/><path d="m18 65 16 5m43-1 17-5" stroke="#d4c399" strokeWidth="3"/><circle cx="57" cy="44" r="9" fill="#373c35" stroke="#d2b576" strokeWidth="5"/></g>}
    {t.id==="pens-bar"&&<g transform="rotate(-24 60 50)" strokeLinejoin="round"><path d="M52 13h13v72H52Z" fill={`url(#${id}-iron)`} stroke="#242b29" strokeWidth="3"/><path d="M49 13Q45 5 56 5h23v9H64q-3 0-3 7" fill={`url(#${id}-iron)`} stroke="#242b29" strokeWidth="3"/><path d="m51 80 15 4-5 10-11-4Z" fill="#a1a99c" stroke="#242b29" strokeWidth="2"/></g>}
    {t.id==="lift-salvage"&&<g stroke="#242b28"><circle cx="42" cy="55" r="25" fill={`url(#${id}-iron)`} strokeWidth="4"/><circle cx="42" cy="55" r="10" fill="#25312f" stroke="#b9a77e" strokeWidth="4"/><path d="M22 36 11 25l8-8 12 10m30 4 14-12 8 10-12 13m-49 31L10 85l10 7 11-13m27-4 13 14 10-9-12-14" fill={`url(#${id}-bronze)`} strokeWidth="2"/><path d="m70 55 31 18-7 12-35-12Z" fill={`url(#${id}-iron)`} strokeWidth="3"/></g>}
  </svg>;
}

export function ConditionArt({ thing: t, world, covered = false }: { thing: Thing; world?: Pick<World, "living" | "combat">; covered?: boolean }) {
  const chained = hasLockedChain(world ?? {}, t);
  return <svg viewBox="0 0 100 100" className="condition-art" aria-hidden="true" data-restraint-art={t.tags.includes("bound") ? chained ? "locked-chain" : "rope" : undefined} data-condition-art={t.tags.filter(tag => ["bound", "wet", "quiet", "broken", "disguised", "distracted", "friendly"].includes(tag)).join(" ")}>
    {world && burningPerson(world,t.id) && <g data-burning-person={t.id} className="person-flames">{[15,38,60].map((x,i)=><svg key={x} x={x} y={31+i%2*13} width="30" height="53" viewBox="345 30 320 520"><image href="/living-dungeon/items/wall-torch-lit-v1.webp" width="1024" height="1536"/></svg>)}</g>}
    {chained ? <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M26 57q24 20 49 0" fill="none" stroke="#171d1b" strokeWidth="7" />
      {[{x:29,y:59,a:26},{x:39,y:64,a:14},{x:50,y:67,a:0},{x:61,y:64,a:-14},{x:71,y:59,a:-26}].map(({x,y,a}) =>
        <g key={x} transform={`rotate(${a} ${x} ${y})`} fill="none">
          <ellipse cx={x} cy={y} rx="7" ry="3.5" stroke="#303935" strokeWidth="4" />
          <ellipse cx={x} cy={y-0.5} rx="7" ry="3.5" stroke="#b2b4a2" strokeWidth="1.8" />
        </g>)}
      <path d="M44 70v-6a6 6 0 0 1 12 0v6" fill="none" stroke="#18201b" strokeWidth="6" />
      <path d="M44 70v-6a6 6 0 0 1 12 0v6" fill="none" stroke="#c4c3a8" strokeWidth="3" />
      <rect x="40" y="68" width="20" height="17" rx="3" fill="#6b705d" stroke="#1c2620" strokeWidth="2.5" />
      <path d="M43 71h14" stroke="#d2cba4" strokeWidth="2" />
      <circle cx="50" cy="76" r="2.5" fill="#152019" /><path d="M50 77v4" stroke="#152019" strokeWidth="2.5" />
    </g> : t.tags.includes("bound") && <image href="/living-dungeon/items/rope-restraint-v1.webp" x="20" y="58" width="62" height="24"/>}
    {(t.kind === "object" && t.tags.includes("quiet") || covered) && <path d="M16 48q33 14 68 0l6 34q-35 16-79 0Z" fill="#665d42dc" stroke="#ac9970" strokeWidth="2" />}
    {t.tags.includes("disguised") && <path d="M25 30q25-25 50 0l4 15-57 1Z" fill="#524632" stroke="#b49b6f" strokeWidth="2" />}
    {t.tags.includes("wet") && <g fill="#a8d6dd" stroke="#437986" strokeWidth="1">{[20,48,77].map((x,i)=><path key={x} d={`M${x} ${35+i*12}q-10 16 0 16t0-16Z`} />)}</g>}
    {t.tags.includes("broken") && <path d="m40 19 16 22-13 10 20 12-16 25" stroke="#17221c" strokeWidth="7" fill="none" />}
    {t.tags.includes("distracted") && <text x="70" y="22" fill="#f1d799" stroke="#1a2119" strokeWidth="3" paintOrder="stroke" fontSize="26" fontWeight="bold">?</text>}
    {t.tags.includes("friendly") && <path d="m73 16 5 5 10-11" fill="none" stroke="#bade9f" strokeWidth="4" />}
  </svg>;
}
