"use client";
import { useId } from "react";
import { AtlasSprite } from "../mind/art";
import { WaterJugArtwork } from "../item-art";
import type { Thing } from "./engine";
import { propShape } from "./prop-shape";

/** Material-based silhouettes: no claim that an arbitrary AI name has bespoke artwork. */
export function LoosePropArt({ thing: t }: { thing: Thing }) {
  const id = useId(), shape = propShape(t);
  if (t.water !== undefined) return <WaterJugArtwork />;
  if (t.id === "bell") return <AtlasSprite part="bell" />;
  return <svg viewBox="0 0 120 100" aria-hidden="true" data-prop-shape={shape}>
    <defs>
      <linearGradient id={`${id}-wood`} x2="0" y2="1"><stop stopColor="#c39456" /><stop offset=".3" stopColor="#846039" /><stop offset="1" stopColor="#382b1c" /></linearGradient>
      <linearGradient id={`${id}-cloth`} x2="1" y2="1"><stop stopColor="#a28b69" /><stop offset=".45" stopColor="#645b42" /><stop offset="1" stopColor="#302f24" /></linearGradient>
      <linearGradient id={`${id}-metal`} x2="1" y2=".6"><stop stopColor="#292d2c" /><stop offset=".42" stopColor="#b0b2a3" /><stop offset=".62" stopColor="#5e6862" /><stop offset="1" stopColor="#252b28" /></linearGradient>
    </defs>
    <ellipse cx="60" cy="90" rx="50" ry="7" fill="#090d0980" />
    {shape === "screen" ? <>
      <path d="m12 89 4-78 9 1 1 76M96 89l-3-76 9-1 6 79M18 23l82-7M17 79l85-4" fill="none" stroke={`url(#${id}-wood)`} strokeWidth="9" />
      <path d="M22 20 94 15 98 75 20 80Z" fill={`url(#${id}-${t.tags.includes("cloth") ? "cloth" : "wood"})`} stroke="#302719" strokeWidth="2" />
      {[32,49,69,86].map(x => <path key={x} d={`M${x} 20q-5 30 0 56`} stroke={t.tags.includes("cloth") ? "#b4a07866" : "#302719"} strokeWidth="2" fill="none" />)}
      <path d="m16 86-9 7m17-8 7 7m67-5-5 5m9-4 12 4" stroke="#765b35" strokeWidth="5" />
    </> : shape === "wood" ? <g fill={`url(#${id}-wood)`} stroke="#382818" strokeWidth="2"><path d="m9 42 96-16 6 18-96 16ZM11 66l89-17 11 13-91 24ZM19 28l85-5 4 12-85 6Z" /><path d="m23 48 73-13M31 70l61-12M33 30l57-4" stroke="#d0ac6c66" strokeWidth="1.5" /></g>
    : shape === "cloth" ? <><path d="M21 18q24-14 44 2l30-2 16 56-48 13-50-9 16-29Z" fill={`url(#${id}-cloth)`} stroke="#4c4130" strokeWidth="2" /><path d="m45 23-5 49m24-41 9 45m9-51 13 38M27 70l33 9" fill="none" stroke="#b19a7566" strokeWidth="3" /><path d="M31 19q15 13 31 1" fill="none" stroke="#c5a878" strokeWidth="2" /></>
    : shape === "rope" ? <g fill="none" stroke="#45301c" strokeWidth="10"><ellipse cx="58" cy="57" rx="42" ry="22" /><ellipse cx="58" cy="53" rx="29" ry="15" /><path d="M24 62q-8 19 1 23l66 5" /><g stroke="#b49360" strokeWidth="6"><ellipse cx="58" cy="55" rx="42" ry="22" /><ellipse cx="58" cy="51" rx="29" ry="15" /><path d="M24 60q-8 19 1 23l66 5" /></g></g>
    : shape === "key" ? <g transform="rotate(-28 60 50)" fill={`url(#${id}-metal)`} stroke="#242825" strokeWidth="2"><circle cx="39" cy="37" r="17" /><circle cx="39" cy="37" r="8" fill="#15221a" /><path d="M37 52h9v29h16v-8h10v17H37Z" /></g>
    : shape === "tool" ? <><path d="m49 32 12 2-4 57-10-1Z" fill={`url(#${id}-wood)`} stroke="#382818" strokeWidth="2" /><path d="m24 22 57-4 10 6-2 19-60 3-6-8Z" fill={`url(#${id}-metal)`} stroke="#252c27" strokeWidth="3" /></>
    : shape === "chalk" ? <path d="m34 29 12-7 43 50-13 10-9-5Z" fill="#cdc5a7" stroke="#817a66" strokeWidth="3" />
    : shape === "food" ? <><path d="m18 74 7-34 56-15 23 47-33 17Z" fill={`url(#${id}-cloth)`} stroke="#3b3124" strokeWidth="3" /><path d="m31 55 15-32 44 22-3 22Z" fill="#c1a451" stroke="#70552c" strokeWidth="2" /><path d="m35 49 49 13" stroke="#dfc677" strokeWidth="3" /><circle cx="65" cy="46" r="4" fill="#896c36" /></>
    : <><path d="M34 23q25 10 53-1l-9 21q33 32 14 43-35 13-66-2-14-12 16-42Z" fill={`url(#${id}-cloth)`} stroke="#3b3124" strokeWidth="3" /><path d="m39 41 41 2m-36 9-10 27m39-25 8 23" stroke="#ac8c57" strokeWidth="4" /></>}
  </svg>;
}

export function ConditionArt({ thing: t, covered = false }: { thing: Thing; covered?: boolean }) {
  return <svg viewBox="0 0 100 100" className="condition-art" aria-hidden="true" data-condition-art={t.tags.filter(tag => ["bound", "wet", "quiet", "broken", "disguised", "distracted", "friendly"].includes(tag)).join(" ")}>
    {t.tags.includes("bound") && <g fill="none" stroke="#baa476" strokeWidth="3"><path d="M20 59q30 20 60 0M19 64q31 20 62 0M22 70q29 20 56 0" /><path d="m47 63 10 13-10 8-7-12Z" /></g>}
    {(t.kind === "object" && t.tags.includes("quiet") || covered) && <path d="M16 48q33 14 68 0l6 34q-35 16-79 0Z" fill="#665d42dc" stroke="#ac9970" strokeWidth="2" />}
    {t.tags.includes("disguised") && <path d="M25 30q25-25 50 0l4 15-57 1Z" fill="#524632" stroke="#b49b6f" strokeWidth="2" />}
    {t.tags.includes("wet") && <g fill="#a8d6dd" stroke="#437986" strokeWidth="1">{[20,48,77].map((x,i)=><path key={x} d={`M${x} ${35+i*12}q-10 16 0 16t0-16Z`} />)}</g>}
    {t.tags.includes("broken") && <path d="m40 19 16 22-13 10 20 12-16 25" stroke="#17221c" strokeWidth="7" fill="none" />}
    {t.tags.includes("distracted") && <text x="70" y="22" fill="#f1d799" stroke="#1a2119" strokeWidth="3" paintOrder="stroke" fontSize="26" fontWeight="bold">?</text>}
    {t.tags.includes("friendly") && <path d="m73 16 5 5 10-11" fill="none" stroke="#bade9f" strokeWidth="4" />}
  </svg>;
}
