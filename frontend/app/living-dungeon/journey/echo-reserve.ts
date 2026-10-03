/** An explicit new-opening cohort. Report knowledge never creates resources. */
import type {Resolution,Thing,World} from './engine';
import type {RoomBeat} from './room-events';
import {itemOwner} from './item-agreements';
import {characterCapabilities,looseMaterial} from './world-rules';
import {journeyLost,opponents,subdued} from './combat';
import {approachForEffect,clearContact,type ContactMotion} from './physical-contact';
import {roomLayout,type Point} from './scene-layout';
import {floorDistance,floorPlace} from './navigation';

export const ECHO_WATER_ID='echo-water';
export const echoReserveKnown=(w:World)=>!!w.echoReserve&&(w.room===3||w.visited.includes(3));
export type EchoReserve={version:1;phase:'stored'|'warned'|'ready'|'spent';sourceReportId?:string;warnedAt?:number;preparedAt?:number;spentAt?:number;point?:Point;message:string};
export type ReserveQuench={before:World;after:World;text:string};
const copy=<T,>(v:T):T=>structuredClone(v);
const jug=(w:World)=>w.things.find(t=>t.id===ECHO_WATER_ID);
const echo=(w:World)=>w.things.find(t=>t.id==='echo'&&t.room===3);
const source=(w:World)=>w.echoReserve?.sourceReportId?w.reports.find(r=>r.id===w.echoReserve!.sourceReportId&&r.kind==='fire'&&r.status==='sent'):undefined;
export function seedEchoReserve(w:World):World {
 w.echoReserve={version:1,phase:'stored',message:'Echo’s one reserve water jug is stored in his room. No fire report has prompted him to prepare it.'};
 w.things.push({id:ECHO_WATER_ID,name:'Echo’s reserve water jug',kind:'object',room:3,place:'table',position:{left:30,top:65},tags:['metal','portable'],water:1,description:'Echo’s own reserve, kept in this room: one measure of water, no refill. The finite jug can be moved, poured, broken or reused when empty.'});
 return w;
}
/** Explicitly scoped ownership: the ID is not owned in unmarked worlds. */
export function reserveOwner(w:World,id:string):string|undefined {return w.echoReserve&&id===ECHO_WATER_ID&&jug(w)?'echo':undefined;}
const usable=(w:World,t:Thing|undefined)=>!!t&&t.room===3&&['entry','table','gate'].includes(t.place)&&(t.water??0)>0&&looseMaterial(w,t)&&!w.attachments.some(a=>a.target===t.id)&&!w.living?.links.some(a=>a.target===t.id)&&itemOwner(w,t.id)==='echo';
const capable=(w:World)=>!!echo(w)&&characterCapabilities(w,'echo').canMove&&!subdued(w,'echo')&&!echo(w)!.tags.includes('distracted');
export function reserveInReach(w:World):boolean {
 const t=jug(w);if(w.room!==3||!usable(w,t)||!capable(w))return false;
 const point=roomLayout(w).pointFor('echo');return floorDistance(point,roomLayout(w).pointFor(t!.id))<=11.1&&clearContact(w,'echo',t!.id,point,'object');
}
export function echoReserveView(w:World):{label:string;detail:string}|undefined {
 if(!w.echoReserve)return undefined;
 const s=w.echoReserve,t=jug(w),water=t?.water??0;
 const provenance=source(w)?'The Witness’s delivered fire report prompted this preparation.':'No delivered fire report has prompted preparation.';
 const resource=!t?'The original jug has been used up; it will not reappear.':t.tags.includes('broken')?'The jug is broken.':`${water} water ${water===1?'measure remains':'measures remain'} in the original jug; no refill.`;
 const available=source(w)&&s.phase==='ready'&&reserveInReach(w);
 // A carried preparation frame is visible motion, not an armed counter.
 const carrying=source(w)&&s.phase==='warned'&&t?.room===3&&t.place==='echo'&&water>0&&!t.tags.includes('broken')&&itemOwner(w,t.id)==='echo'&&capable(w);
 const label=carrying?'Echo carries his reserve':s.phase==='spent'?'Water reserve spent':!t||!usable(w,t)?'Water reserve unavailable':s.phase==='ready'?available?'Water reserve ready':'Water reserve out of reach':s.phase==='warned'?'Echo plans to fetch his jug':'Water reserve stored';
 const action=carrying?'Echo is carrying the jug to his post. The reserve is not ready until he sets it within reach.':s.phase==='warned'?s.message:s.phase==='ready'?(available?'Echo can spend its one measure to put out a burning hit. Impact still hurts.':'Echo must be able to act and reach the intact, loose jug before using it.'):'Smoke still provides cover. This reserve grants no blanket immunity.';
 return {label,detail:`${provenance} ${resource} ${action}`};
}
export function restoreEchoPosition(before:World,w:World) {
 if(w.echoReserve&&w.room===3&&before.room!==3&&w.echoReserve.point)w.actors={...w.actors,echo:copy(w.echoReserve.point)};
}
export function rememberEchoPosition(w:World) {
 if(w.echoReserve&&w.room===3&&!w.won)w.echoReserve.point=roomLayout(w).pointFor('echo');
}
/** Only an actual new burning hit can spend this reserve. No wet tag, healing,
 * invisible reach, automatic refill, or replacement object is introduced. */
export function quenchEchoReserve(w:World,changes:string[]):ReserveQuench|undefined {
 const s=w.echoReserve,t=jug(w);
 if(!s||s.phase!=='ready'||!source(w)||!w.combat?.burns?.echo||!reserveInReach(w))return undefined;
 const before=copy(w);t!.water!--;delete w.combat.burns.echo;s.phase='spent';s.spentAt=w.turn;
 const text='Echo spends the reserve jug’s last measure to put out the flames on himself. The impact still hurts; the jug is empty.';
 s.message=text;changes.push(text);
 return {before,after:copy(w),text};
}
/** One whole in-room request is the response window. No offroom action and no
 * advice, walk, preview mutation or internal sequence step advances this. */
export function finishEchoReserveRequest(before:World,result:Resolution):Resolution {
 if(!before.echoReserve||result.world.turn<=before.turn)return result;
 const w=copy(result.world),s=w.echoReserve!,start=result.changes.length,changes=[...result.changes],beats:RoomBeat[]=[];
 let snapshot:World|undefined;
 const notice=(text:string)=>{snapshot??=copy(w);s.message=text;changes.push(text);beats.push({kind:'notice',target:w.room===3?'echo':'player',name:'Echo',text,point:roomLayout(w).pointFor(w.room===3?'echo':'player'),frame:copy(w)});};
 if(!s.sourceReportId){const delivered=w.reports.find(r=>r.kind==='fire'&&r.status==='sent');if(delivered){snapshot??=copy(w);s.sourceReportId=delivered.id;s.message='A fire report reached Echo. His finite water reserve has not been prepared.';}}
 if(w.room===3&&!w.won&&!journeyLost(w)&&source(w)) {
  if(s.phase==='stored'&&capable(w)&&!echo(before)?.tags.includes('distracted')) {
   snapshot??=copy(w);s.phase='warned';s.warnedAt=w.turn;
   notice(usable(w,jug(w))?'Echo warns: “The Witness reported fire. After your next attempt, I’m bringing that one measure beside the gate.” You can act before he prepares it.':'Echo warns: “The Witness reported fire, but my reserve jug is unavailable. If I can recover it, I will prepare it after your next attempt.” You can act before he prepares it.');
  } else if(s.phase==='warned'&&before.room===3&&before.echoReserve.phase==='warned') {
   const t=jug(w),blocked=!usable(w,t)?'Echo cannot prepare the reserve: his original jug is unavailable, empty or occupied.':!capable(w)||echo(before)?.tags.includes('distracted')||opponents(w).some(n=>n.id==='echo')?'Echo cannot prepare the jug while distracted, restrained, defeated or fighting.':undefined;
   if(blocked){if(s.message!==blocked)notice(blocked);}
   else {
    const trial=copy(w),item=jug(trial)!,motions:ContactMotion[]=[];
    try {
     const original=copy(trial);
     approachForEffect(trial,'echo',item.id,'object',motions);
     const pickup=roomLayout(trial).pointFor(item.id),atJug=copy(trial);
     item.place='echo';delete item.position;
     const carrying=copy(trial),second:ContactMotion[]=[];
     approachForEffect(trial,'echo','echo-door','object',second);
     // The small jug is set beside the checked feet, never through a wall or remotely.
     const feet=roomLayout(trial).pointFor('echo');item.position={left:Math.max(6,feet.left-6),top:Math.min(87,feet.top+3)};item.place=floorPlace(item.position);
     if(!reserveInReach(trial))throw new Error('No clear spot within reach beside the gate.');
     trial.echoReserve!.phase='ready';trial.echoReserve!.preparedAt=w.turn;trial.echoReserve!.point=feet;
     trial.echoReserve!.message='Echo brings his original one-measure water jug beside the gate after the delivered fire report. It remains a movable, finite object.';
     snapshot??=copy(w);
     for(const m of motions)beats.push({kind:'approach',target:'echo',name:'Echo',text:'Echo approaches his reserve water jug.',point:m.route.at(-1)!,from:m.route[0],route:m.route,frame:original});
     beats.push({kind:'transfer',target:item.id,name:item.name,text:'Echo picks up his reserve jug.',from:pickup,point:roomLayout(atJug).pointFor('echo'),item:copy(jug(carrying)!),frame:carrying});
     for(const m of second)beats.push({kind:'approach',target:'echo',name:'Echo',text:'Echo carries the single measure back to his post.',point:m.route.at(-1)!,from:m.route[0],route:m.route,frame:carrying});
     beats.push({kind:'transfer',target:item.id,name:item.name,text:trial.echoReserve!.message,from:feet,point:item.position,item:copy(item),frame:copy(trial)});
     Object.assign(w,trial);changes.push(trial.echoReserve!.message);
    }catch {const text='Echo cannot reach the jug and a clear position by the gate. The reserve remains unprepared.';if(s.message!==text)notice(text);}
   }
  }
 }
 rememberEchoPosition(w);
 if(changes.length>start&&w.memories.length)w.memories[w.memories.length-1]+=' '+changes.slice(start).join(' ');
 return {...result,world:w,changes,...(snapshot?{reserveBefore:snapshot,reserveBeats:beats}:{})};
}
export const ECHO_RESERVE_INSTRUCTIONS=`
Only when world.echoReserve exists, its finite physical water reserve REPLACES the old fire-report counters: a fire report no longer removes smoke cover, lowers lit-throw hit chance, or grants permanent ignition immunity. Only a delivered fire report prompts Echo's preparation. His original one-measure echo-water jug exists from the start; reports never spawn or refill it. Arrival/delivery announces his intention; after the next whole in-room request the engine may show his checked approach, pickup and placement. Do not add that automatic preparation as player effects. Pending/stopped reports grant no preparation. Read actual source, phase, item, remaining water and reach. Once prepared, capable undistracted Echo already within reach can spend one measure to extinguish a successful burning hit; impact injury remains and he is not permanently wet. Missing, moved, emptied, broken, occupied or given-away reserve cannot protect him. No remote use or refill. Other independently delivered report counters still apply. The player can distract Echo away, obtain/move/break the jug, use its water through ordinary pour, negotiate ownership, or reuse the empty metal container. Do not invent permission or rule out those ordinary material actions. Do not claim other NPCs learned this report.
`;
