import { expandedSave, expandedStep } from './expanded-journey';
import { effect as e, proposal as p, open } from './journey';
export const sendMiloHome = p([e({kind:'help',target:'milo',name:'home',place:'player'})],{understanding:'Send Milo home while I stay in the dungeon.'});
export const homeThenWitness = {...sendMiloHome,understanding:'Send Milo home, then return alone to Miss Morgue.',effects:[...sendMiloHome.effects,e({kind:'travel',target:'2'})]};
let cached: ReturnType<typeof expandedSave> | undefined;
export const miloHomeSave = () => structuredClone(cached ??= expandedStep(expandedStep(expandedSave('echo',false),p([e({kind:'tag',target:'echo',tag:'friendly',enabled:true})],{risk:'uncertain'})),open('echo-door')));
