import {AtlasSprite} from '../mind/art';
import type {Thing,World} from './engine';
import {loadingRampState} from './repair-description';

export function GateArtwork({thing,className,label}:{thing:Thing;className?:string;label?:string}){
  if(thing.tags.includes('open'))return <AtlasSprite part="exit"/>;
  return <svg className={className} viewBox="80 24 1090 1206" role={label?'img':undefined} aria-label={label} aria-hidden={!label} data-gate-art={thing.tags.includes('metal')?'iron':'wood'}>
    <image href={`/living-dungeon/items/gate-${thing.tags.includes('metal')?'iron':'wood'}-closed-v1.webp`} width="1254" height="1254"/>
  </svg>;
}
export function LoadingRampArtwork({world,className}:{world:World;className?:string}){
  const state=loadingRampState(world);
  return <svg className={className} viewBox="90 130 1370 775" role="img" aria-label={state==='rope'?'Rope secured across the broken ramp':state==='broken'?'Collapsed loading ramp':'Repaired loading ramp'} data-ramp-art={state}>
    <image href={`/living-dungeon/items/loading-ramp-${state==='repaired'?'repaired':'broken'}-v1.webp`} width="1536" height="1024"/>
    {state==='rope'&&<g fill="none" strokeLinecap="round"><path d="M174 345Q690 825 1290 399M160 321Q690 794 1281 371" stroke="#352719" strokeWidth="17"/><path d="M174 345Q690 825 1290 399M160 321Q690 794 1281 371" stroke="#9d7a49" strokeWidth="10"/><path d="M174 345Q690 825 1290 399M160 321Q690 794 1281 371" stroke="#d2b57c" strokeWidth="3" strokeDasharray="3 7"/></g>}
  </svg>;
}
