import type { Proposal, Report, World } from "./engine";
import type { RoomBeat } from "./room-events";
import { subdued, opponents } from "./combat";
import { contactRoute, clearContact } from "./physical-contact";
import { floorDistance, floorPlace, type Point } from "./navigation";
import { roomLayout } from "./scene-layout";

export type ReportCourier = { point: Point; phase: "queued" | "walking" | "ready" | "blocked" | "distracted" | "fighting" | "stopped" | "delivered" | "returning" | "watching"; message: string };
export const soundResponseRules=(w:World)=>(w.living?.rules??0)>=10;
export const reportRules=(w:World)=>(w.living?.rules??0)>=9;
export const carriedReports=(w:World)=>w.reports.filter(r=>r.physical && r.status==="pending");
const copy=<T,>(v:T):T=>structuredClone(v);
const witness=(w:World)=>w.things.find(t=>t.id==="witness")!;
export const reportIntroduction="The Witness carries reports to the conduit. Distract them or block the route to buy time. Close the conduit to stop undelivered reports. Echo learns only after delivery.";
export function reportDescription(w:World,id:string) {
  if(!reportRules(w))return undefined;
  const transit=w.reports.some(r=>!r.physical&&r.status==="pending")?" An earlier report is already in transit; its countdown is in the journal. Closing the conduit can still stop it.":"";
  if(id==="witness")return "An exacting watcher who carries observed tricks to the report conduit. They must reach it, then spend another turn delivering. Distract them or block the route to delay them; cooperation, restraint or closing the conduit stops undelivered reports."+transit;
  if(id==="conduit")return "The Witness must bring a report here before it can be delivered. Close the shutter or break it to stop undelivered reports. Delivery has a separate turn after arrival. Reports already delivered cannot be recalled."+transit;
}
/** Away from the archive, only people and objects actually left there obstruct
 * its route. The party's new room must not appear in the courier's path. */
function archive(w:World):World {
  return {...w,room:2,won:false,navigation:undefined,
    things:w.room===2?w.things:w.things.filter(t=>t.room!=="party"),
    actors:{...(w.room===2?w.actors:{}),...(w.courier?{witness:w.courier.point}:{})}};
}
export function prepareCourier(before:World,next:World,p:Proposal,success:boolean) {
  if(!reportRules(next) || !next.courier && !carriedReports(next).length)return;
  let point=next.courier?.point;
  if(before.room===2 && next.room===2) {
    const sound=success && p.effects.some(e=>e.kind==="sound"||e.kind==="trigger") && witness(next).tags.includes("distracted");
    point=sound?roomLayout(before).pointFor("witness"):roomLayout(next).pointFor("witness");
  } else if(before.room===2)point=roomLayout(before).pointFor("witness");
  point??=roomLayout(archive(next)).pointFor("witness");
  next.courier={...(next.courier??{phase:"queued",message:"The Witness has recorded a report."}),point};
  if(next.room===2)next.actors={...next.actors,witness:point};
}
export function courierCanCloseGate(w:World) {
  if(!reportRules(w)||!w.courier)return true;
  const view=archive(w),point=w.courier.point;
  return floorDistance(point,roomLayout(view).pointFor("archive-door"))<=11.1 && clearContact(view,"witness","archive-door",point,"object");
}
export function courierRoute(w:World):Point[]|null {
  if(w.room!==2||!carriedReports(w).length||!w.courier||!["queued","walking","blocked"].includes(w.courier.phase))return null;
  return contactRoute(archive(w),"witness","conduit","object");
}
/** A report is first recorded, then carried in bounded steps, then delivered
 * on a later turn at the conduit. Preview/replay/walking never advance it. */
export function advanceReports(before:World,w:World,changes:string[],placedSound?:string):RoomBeat[] {
  if(!reportRules(w)||!w.courier)return [];
  const courier=w.courier, guard=witness(w), pending=carriedReports(w), beats:RoomBeat[]=[];
  const emit=(text:string,kind:RoomBeat["kind"]="notice")=>beats.push({kind,target:w.room===2?kind==="report"?"conduit":"witness":"player",name:w.room===2?"The Witness":"The archive",text,point:w.room===2?courier.point:roomLayout(w).pointFor("player"),frame:copy(w)});
  const state=(phase:ReportCourier["phase"],message:string,force=false)=>{const changed=courier.phase!==phase||courier.message!==message;courier.phase=phase;courier.message=message;if(changed||force){changes.push(message);emit(message);}};
  const move=(route:Point[],text:string)=>{
    const portion=[route[0]];let left=18;
    for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],gap=floorDistance(a,b);if(gap<=left){portion.push(b);left-=gap;}else{portion.push({left:a.left+(b.left-a.left)*left/gap,top:a.top+(b.top-a.top)*left/gap});break;}}
    const end=portion.at(-1)!;
    if(w.room===2)beats.push({kind:"approach",target:"witness",name:"The Witness",text,point:end,from:portion[0],route:portion,face:{witness:route.at(-1)!},frame:copy(w)});
    courier.point=end;guard.place=floorPlace(end);if(w.room===2)w.actors={...w.actors,witness:end};
    return floorDistance(end,route.at(-1)!)<.1;
  };
  const conduit=w.things.find(t=>t.id==="conduit")!;
  const unable=subdued(w,"witness")||guard.tags.some(t=>t==="bound"||t==="friendly");
  if(pending.length && (unable||!conduit.tags.includes("open")||conduit.tags.includes("broken"))) {
    for(const r of pending){r.status="stopped";changes.push(`Report stopped before reaching Echo: ${r.detail}`);}
    state("stopped",unable?"The Witness stops reporting. Undelivered reports will not reach Echo.":"The conduit is shut or broken. Undelivered reports are stopped.");emit("Report stopped before delivery.","report");return beats;
  }
  if(unable)return beats;
  // Include the just-expired distraction: it promised the player this whole turn.
  if(guard.tags.includes("distracted")||witness(before).tags.includes("distracted")) {
    state("distracted",pending.length?"The Witness is distracted. The report is still undelivered.":"The Witness is distracted away from their post.");
    if(w.room===2&&w.lastSound?.turn===w.turn){const route=contactRoute(archive(w),"witness",placedSound??w.lastSound.point??roomLayout(w).pointFor(w.lastSound.source),"object");if(route?.length)move(route,soundResponseRules(w) && !pending.length ? "The Witness follows the sound away from their post." : "The Witness follows the sound, carrying the undelivered report.");
      else if(route===null && soundResponseRules(w)) state("distracted","The Witness hears the sound but cannot reach it; the way is blocked."+(pending.length?" The report is still undelivered.":""));}
    return beats;
  }
  if(opponents(archive(w)).some(t=>t.id==="witness")){state("fighting","The Witness is fighting. The report cannot be delivered during the fight.");return beats;}
  if(!pending.length) {
    if(courier.phase==="watching")return beats;
    const route=contactRoute(archive(w),"witness","archive-door","object");
    if(route===null){state("blocked","The Witness cannot get back to the gate. Their route is blocked.");return beats;}
    courier.phase="returning";courier.message="The Witness is returning to the gate.";
    if(!route.length||move(route,courier.message))state("watching","The Witness is back within reach of the gate.");
    return beats;
  }
  if(pending.every(r=>r.madeAt===w.turn)){state("queued","The Witness records a report. They must carry it to the conduit before it can be delivered.",true);return beats;}
  const view=archive(w),route=contactRoute(view,"witness","conduit","object");
  if(route===null){state("blocked","The Witness’s path to the conduit is blocked. The report is still undelivered.");return beats;}
  if(!route.length&&courier.phase==="ready") {
    for(const r of pending.filter(r=>r.madeAt<w.turn)){r.status="sent";changes.push(`Echo received a report: ${r.detail}`);}
    courier.phase="delivered";courier.message="The Witness delivers the report through the conduit. Echo now knows.";emit(courier.message,"report");return beats;
  }
  courier.phase="walking";courier.message="The Witness is carrying a report to the conduit. This report has not reached Echo.";
  if(!route.length||move(route,courier.message))state("ready","The Witness is at the conduit. Their next uninterrupted turn will deliver the report.");
  else {changes.push(courier.message);emit(courier.message);}
  return beats;
}
export function reportStatus(w:World,r:Report) {
  if(r.status==="sent")return "Delivered";
  if(r.status==="stopped")return "Stopped";
  if(!r.physical)return r.dueAt<=w.turn?"In transit · witness delayed":`In transit · ${r.dueAt-w.turn} turns`;
  return ({queued:"Recorded · not delivered",walking:"Carried by the Witness",ready:"At conduit · delivery next turn",blocked:"Blocked · not delivered",distracted:"Distracted · not delivered",fighting:"Fight delays delivery",stopped:"Not delivered",delivered:"Recorded · not delivered",returning:"Recorded · not delivered",watching:"Recorded · not delivered"} as const)[w.courier?.phase??"queued"];
}
