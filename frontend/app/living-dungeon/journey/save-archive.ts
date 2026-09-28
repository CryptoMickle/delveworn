/** Lossless journal packing. This is a representation change, never a trusted
 * world snapshot: the engine still validates and replays every archived action. */
import type { Save, Proposal, Effect } from "./engine";
type Entry=Save["entries"][number];
export type JournalArchive={strings:string[];events:unknown[][]};
const exact=(v:unknown,n:number):v is unknown[]=>Array.isArray(v)&&v.length===n;
export function expandArchive(a:unknown):Entry[] {
 if(!a||typeof a!=="object"||Array.isArray(a)||Object.keys(a).sort().join()!=="events,strings")throw new Error("Invalid archive");
 const {strings,events}=a as JournalArchive;
 if(!Array.isArray(strings)||strings.length>50000||!strings.every(s=>typeof s==="string"&&s.length<=1000)||!Array.isArray(events)||events.length>10000)throw new Error("Invalid archive");
 const str=(n:unknown)=>{if(!Number.isInteger(n)||Number(n)<0||Number(n)>=strings.length)throw new Error("Invalid string reference");return strings[Number(n)];};
 const list=(v:unknown)=>{if(!Array.isArray(v)||v.length>6)throw new Error("Invalid list");return v.map(str);};
 return events.map(event=>{
  if(exact(event,3)&&event[0]==="w")return {walk:{left:event[1] as number,top:event[2] as number}};
  if(exact(event,6)&&event[0]==="f")return {walk:{left:event[1] as number,top:event[2] as number},company:{point:{left:event[3] as number,top:event[4] as number},blocked:event[5] as boolean}};
  if(!exact(event,4)||event[0]!=="a"||!exact(event[2],8))throw new Error("Invalid event");
  const p=event[2];if(!Array.isArray(p[7])||p[7].length>6)throw new Error("Invalid effects");
  const effects=p[7].map((v:unknown)=>{if(!exact(v,9)||typeof v[3]!=="boolean")throw new Error("Invalid effect");return {kind:str(v[0]),target:str(v[1]),tag:str(v[2]),enabled:v[3],place:str(v[4]),materials:list(v[5]),name:str(v[6]),traits:list(v[7]),text:str(v[8])} as Effect;});
  const proposal={status:str(p[0]),understanding:str(p[1]),assumption:str(p[2]),reason:str(p[3]),risk:str(p[4]),garyDecision:str(p[5]),agreements:list(p[6]),effects} as Proposal;
  if(event[3]===null)return {proposal,roll:event[1] as number};
  if(!Array.isArray(event[3])||event[3].length>6)throw new Error("Invalid positions");
  const pairs=event[3].map((v:unknown)=>{if(!exact(v,3))throw new Error("Invalid position");return [str(v[0]),{left:v[1],top:v[2]}] as const;});
  if(new Set(pairs.map(p=>p[0])).size!==pairs.length)throw new Error("Duplicate actor");
  return {proposal,roll:event[1] as number,scene:Object.fromEntries(pairs)} as Entry;
 });
}
export function compactSave(save:Save):Save {
 if(save.version<4||save.entries.length<=48)return save;
 const older=[...(save.archive?expandArchive(save.archive):[]),...save.entries.slice(0,-24)];
 const strings:string[]=[],map=new Map<string,number>();
 const ref=(s:string)=>{const found=map.get(s);if(found!==undefined)return found;const n=strings.length;strings.push(s);map.set(s,n);return n;};
 const events=older.map(e=>{
  if("walk" in e)return e.company ? ["f",e.walk.left,e.walk.top,e.company.point.left,e.company.point.top,e.company.blocked] : ["w",e.walk.left,e.walk.top];
  const p=e.proposal,packed=[ref(p.status),ref(p.understanding),ref(p.assumption),ref(p.reason),ref(p.risk),ref(p.garyDecision),p.agreements.map(ref),p.effects.map(x=>[ref(x.kind),ref(x.target),ref(x.tag),x.enabled,ref(x.place),x.materials.map(ref),ref(x.name),x.traits.map(ref),ref(x.text)])];
  return ["a",e.roll,packed,"scene" in e?Object.entries(e.scene??{}).map(([id,v])=>[ref(id),v.left,v.top]):null];
 });
 return {...save,archive:{strings,events},entries:save.entries.slice(-24)};
}
