'use client';
import {useId} from 'react';
import '../../dungeon/avatar-art.css';

const art={
 north:{box:'205 30 570 815',back:'M409 681 L484 687 L483 717 L466 746 L455 789 L415 807 L390 792 L395 756 Z',front:'M598 666 L675 661 L691 710 L685 758 L726 768 L761 792 L754 816 L710 835 L657 836 L625 818 L607 788 Z',backOrigin:'448px 691px',frontOrigin:'642px 674px'},
 south:{box:'920 15 540 845',back:'M1276 653 L1357 640 L1370 690 L1366 745 L1410 759 L1447 782 L1436 804 L1378 814 L1310 800 L1282 774 Z',front:'M1148 697 L1228 698 L1220 748 L1217 792 L1231 816 L1219 846 L1183 855 L1149 839 L1138 816 L1144 772 Z',backOrigin:'1314px 655px',frontOrigin:'1190px 706px'},
};
/** Painted stance variant; the original walking cadence and facing are retained. */
export function SheathedAvatar({walking=false,orientation='north',facing='right',unarmed=false}:{walking?:boolean;orientation?:'north'|'south';facing?:'left'|'right';unarmed?:boolean}){
 const source=unarmed?'/dungeon/adventurer-unarmed-v1.webp':'/dungeon/adventurer-sheathed-v1.webp';
 const id=useId(),rig=art[orientation];
 const picture=(clip?:string,mask?:string)=><image href={source} width="1774" height="887" clipPath={clip?`url(#${clip})`:undefined} mask={mask?`url(#${mask})`:undefined}/>;
 return <svg viewBox={rig.box} aria-hidden="true" data-sword-stance={unarmed?"unarmed":"sheathed"} data-avatar-facing={facing} data-avatar-orientation={orientation} data-avatar-walking={walking?'true':'false'} className={`dungeon-avatar-art${walking?' is-walking':''}`} style={{transform:facing==='left'?'scaleX(-1)':undefined,transformOrigin:'50% 50%',overflow:'hidden'}}>
  {walking?<><defs>
   <clipPath id={`${id}-back`}><path d={rig.back}/></clipPath><clipPath id={`${id}-front`}><path d={rig.front}/></clipPath>
   <mask id={`${id}-body`} maskUnits="userSpaceOnUse" x="0" y="0" width="1774" height="887"><rect width="1774" height="887" fill="white"/><path d={`${rig.back} ${rig.front}`} fill="black"/></mask>
  </defs>{picture(undefined,`${id}-body`)}
  <g className="dungeon-avatar-leg dungeon-avatar-leg-back dungeon-avatar-leg-secondary" data-avatar-part="back-leg" style={{transformOrigin:rig.backOrigin}}>{picture(`${id}-back`)}</g>
  <g className="dungeon-avatar-leg dungeon-avatar-leg-front dungeon-avatar-leg-primary" data-avatar-part="front-leg" style={{transformOrigin:rig.frontOrigin}}>{picture(`${id}-front`)}</g>
  </>:picture()}
 </svg>;
}
