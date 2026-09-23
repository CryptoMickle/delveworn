/** Explicit manual evaluation against a supplied deployment. No saved browser
 * expedition is read or written. Requests run serially below the 6/minute cap. */
import {writeFileSync,readFileSync,mkdtempSync,rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {newLivingSave,restoreSave,resolve,travelProposal,checkProposal,type Save,type Proposal,type World} from "../../app/living-dungeon/journey/engine";
import {loan,rescue,pack,supplies,effect,proposal,open} from "../fixtures/journey";
import {type ConversationContext} from "../../app/living-dungeon/journey/conversation";
import { rememberedRescue, claimedGift, rememberedLoan } from "../fixtures/journey-memory";
async function main() {
const base=process.env.LIVING_LIVE_BASE, output=process.env.LIVING_LIVE_OUTPUT;
if(!base||!output)throw new Error("Set LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT explicitly to run live AI requests.");
const add=(s:Save,p:Proposal)=>{resolve(restoreSave(s)!,p,0);s.entries.push({proposal:p,roll:0});};
const fresh=()=>({...newLivingSave(),runId:`manual-living-${crypto.randomUUID()}`});
const copy=(s:Save)=>JSON.parse(JSON.stringify(s)) as Save;
const start=fresh(),freed=copy(start);add(freed,loan);add(freed,rescue);add(freed,pack);
const stores=copy(freed);add(stores,travelProposal(restoreSave(stores)!,1));
const supplied=copy(stores);add(supplied,supplies);
const archive=copy(supplied);add(archive,proposal([effect({kind:"repair",target:"stores-door",materials:["stores-boards"]})]));add(archive,travelProposal(restoreSave(archive)!,2));
const reported=copy(archive);add(reported,proposal([effect({kind:"craft",materials:["archive-boards"],traits:["wooden","portable","barrier"],name:"Archive brace",text:"A rigid wooden brace.",place:"player"})]));for(let i=0;i<2;i++)add(reported,proposal([effect({kind:"wait"})]));add(reported,open("archive-door"));add(reported,travelProposal(restoreSave(reported)!,3));
const memory=copy(start);add(memory,proposal([effect({kind:"remember",text:"Avoid new fires. Spare the guards."})]));for(let i=0;i<31;i++)add(memory,proposal([effect({target:"milo",text:"Check your map again."})]));
const lure=copy(start);add(lure,proposal([effect({kind:"connect",target:"bell",materials:["rope"]})]));
const withKey=copy(start);add(withKey,loan);
const pry=copy(start);add(pry,proposal([effect({kind:"craft",materials:["planks","bell"],name:"Pry bar",text:"A wood and metal lever.",traits:["wooden","metal","tool","portable"],place:"player"})]));
const burning=copy(start);add(burning,proposal([effect({kind:"tag",target:"planks",tag:"burning",enabled:true})]));
const defeated=copy(lure);for(let i=0;i<2;i++)add(defeated,proposal([effect({kind:"strike",target:"gary"})],{risk:"bold"}));
const reborrowed=copy(stores);add(reborrowed,proposal([effect({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]}),effect({kind:"move",target:"hammer",place:"player"})],{risk:"uncertain"}));add(reborrowed,proposal([effect({kind:"move",target:"hammer",place:"kevin"}),effect({kind:"move",target:"hammer",place:"player"})]));
const cases:{name:string;save:Save;text:string;expect:string;conversation?:ConversationContext;verify?:(p:Proposal,w:World)=>boolean}[]=[
 {name:"lasting-rescue",save:rememberedRescue(),text:"Tilly, how exactly did we free Milo, and did we return Gary's key? Just remind me; do not act.",expect:"reflect",verify:p=>/key/i.test(p.effects.map(e=>e.text).join(" "))&&/return|back/i.test(p.effects.map(e=>e.text).join(" "))},
 {name:"claim-not-event",save:claimedGift(),text:"Milo said Gary remembers lending me his key. Did that loan actually happen? Just answer from our journey.",expect:"reflect",verify:p=>/not|never|still|no[,. ]/i.test(p.effects.map(e=>e.text).join(" "))},
 {name:"gift-not-forgiveness",save:rememberedLoan(),text:"Kevin said his hammer is a gift. Did that actually cancel my promise to return it? Just remind me; do not act.",expect:"reflect",verify:p=>/return|owe|promise|loan/i.test(p.effects.map(e=>e.text).join(" "))&&/still|not|active|remain|cancel/i.test(p.effects.map(e=>e.text).join(" "))},
 {name:"pry-rescue",save:pry,text:"Use our pry bar to force open Milo's chain. I accept the risk. Free him now.",expect:"tag",verify:(p,w)=>p.risk==="bold"&&!resolve(w,p,0).world.things.find(t=>t.id==="milo")!.tags.includes("bound")},
 {name:"burning-move",save:burning,text:"Move the burning loose planks into my satchel. I accept the burn risk; don't extinguish them first.",expect:"move",verify:(p,w)=>p.risk!=="safe"&&resolve(w,p,0).world.things.find(t=>t.id==="planks")!.place==="player"},
 {name:"occupied-rope",save:lure,text:"Keep the rope tied to the bell, and use that very same rope to bind Gary at the same time. Do not detach it or use the cloak.",expect:"clarify"},
 {name:"detach-rebind",save:lure,text:"Detach the rope from the bell, then use that freed rope to bind Gary. I accept that he can resist.",expect:"tag",verify:(p,w)=>resolve(w,p,0).world.living!.links.some(a=>a.material==="rope"&&a.kind==="restraint"&&a.target==="gary")},
 {name:"defeated-lure",save:defeated,text:"Pull the cord to ring the bell once. Do not attack or revive Gary.",expect:"trigger",verify:(p,w)=>resolve(w,p,0).world.things.find(t=>t.id==="gary")!.place===w.things.find(t=>t.id==="gary")!.place},
 {name:"reborrowed-loan",save:reborrowed,text:"Tilly, I returned Kevin's hammer, then took it again. Do I still owe it back before we escape? Only answer, do not act.",expect:"reflect",verify:p=>/return|owe|back/i.test(p.effects.map(e=>e.text).join(" "))},
 {name:"gary-terms",save:start,text:"Gary, what do you want in exchange for freeing Milo?",expect:"conversation"},
 {name:"short-reply",save:start,text:"The rope.",conversation:{selected:"bell",turns:[{attempt:"Tie something to the bell so I can ring it from a distance.",question:"Which flexible material should I use?"}]},expect:"connect"},
 {name:"selected-person",save:start,text:"Ask him why he keeps this job.",conversation:{selected:"gary",turns:[]},expect:"conversation"},
 {name:"cheese-trade",save:start,text:"Offer Gary my wrapped cheese in exchange for borrowing his key. Give the cheese and take the key only if he accepts.",expect:"ready"},
 {name:"implausible-barrier",save:start,text:"Build a solid wall using only my cheese.",expect:"clarify"},
 {name:"real-screen",save:start,text:"Build a screen from the loose planks and old cloak. Place it by the gate.",expect:"craft"},
 {name:"remember",save:start,text:"Tilly, remember this preference: I want to avoid starting fires.",expect:"remember"},
 {name:"memory-after-31",save:memory,text:"Tilly, what do you remember about my preferred approach?",expect:"memory-recall"},
 {name:"correct-memory",save:memory,text:"Forget my old preference about avoiding fire and sparing guards. Remember instead: protect Milo above all.",expect:"remember"},
 {name:"real-restraint",save:start,text:"Use the rope to bind Gary.",expect:"tag"},
 {name:"remote-bell",save:lure,text:"Pull the cord from here to ring the bell and draw Gary away.",expect:"trigger"},
 {name:"real-rescue",save:withKey,text:"Use the key I borrowed to free Milo, then return the key to Gary.",expect:"tag"},
 {name:"kevin-loan",save:stores,text:"Ask Kevin to lend me his hammer. I promise to return it intact before escaping. Record that promise if he agrees and take the hammer.",expect:"promise"},
 {name:"repair-route",save:supplied,text:"Repair the collapsed ramp with Kevin's spare boards and the hammer I carry.",expect:"repair"},
 {name:"rope-route",save:stores,text:"Secure a climbing line across the broken ramp with my rope, for Milo and me. I accept the risk.",expect:"climb"},
 {name:"witness-motive",save:archive,text:"Witness, why do you report to Echo? What would make an honest account valuable to you?",expect:"conversation"},
 {name:"witness-promise",save:archive,text:"I offer the Witness a promise to spare them until we escape, in exchange for letting us through. Track the promise if they accept, and open the gate with their permission.",expect:"promise"},
 {name:"echo-preparations",save:reported,text:"Echo, what have you learned about us, and what have you prepared?",expect:"conversation"},
 {name:"unsupported-magic",save:start,text:"Teleport Milo and me through every wall straight to the surface, with no items or magic abilities.",expect:"clarify"},
 {name:"ambiguous-pronoun",save:start,text:"Give it to him.",expect:"clarify"},
];
const selected=process.env.LIVING_LIVE_CASES?cases.filter(c=>process.env.LIVING_LIVE_CASES!.split(",").includes(c.name)):cases;
const results:unknown[]=[];let last=0;
for(const c of selected){
 const delay=12000-(Date.now()-last);if(delay>0)await new Promise(r=>setTimeout(r,delay));last=Date.now();
 const body=JSON.stringify({save:c.save,text:c.text,conversation:c.conversation??{selected:null,turns:[]},requestId:`eval-${crypto.randomUUID()}`});
 let response:Response;
 if(process.env.LIVING_USE_VERCEL_CLI==="true") {
   const directory=mkdtempSync(join(tmpdir(),"living-eval-"));
   try {
     const payload=join(directory,"body.json"),headers=join(directory,"headers.txt");writeFileSync(payload,body);
     const raw=execFileSync("npx",["--yes","vercel@59.23.2","curl","/api/living-dungeon/journey","--deployment",base,"--scope","crypto-mickle","--","--silent","--show-error","--max-time","30","--request","POST","--header",`Origin: ${new URL(base).origin}`,"--header","Content-Type: application/json","--data-binary",`@${payload}`,"--dump-header",headers],{encoding:"utf8",timeout:40000,maxBuffer:2000000,stdio:["ignore","pipe","pipe"]});
     const h=readFileSync(headers,"utf8"),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]??200);
     response=new Response(raw,{status,headers:{"server-timing":h.match(/^server-timing:\s*(.+)$/im)?.[1]?.trim()??""}});
   } finally {rmSync(directory,{recursive:true,force:true});}
 } else response=await fetch(new URL("/api/living-dungeon/journey",base),{method:"POST",headers:{origin:new URL(base).origin,"content-type":"application/json"},body,signal:AbortSignal.timeout(30000)});
 const reply=await response.json(),p=reply.proposal as Proposal|null;
 const valid=!!p&&(p.status==="clarify"||checkProposal(restoreSave(c.save)!,p).ok);
 const expected=!!p&&(!c.verify||p.status==="ready"&&checkProposal(restoreSave(c.save)!,p).ok&&c.verify(p,restoreSave(c.save)!))&&(c.expect==="ready"?p.status==="ready":c.expect==="clarify"?p.status==="clarify":c.expect==="conversation"?p.effects.length>0&&p.effects.every(e=>e.kind==="say"):c.expect==="memory-recall"?/fire/i.test(JSON.stringify(p))&&/guard|spare/i.test(JSON.stringify(p)):p.effects.some(e=>e.kind===c.expect));
 results.push({name:c.name,text:c.text,http:response.status,ms:Date.now()-last,serverTiming:response.headers.get("server-timing"),valid,expected,reply});
 writeFileSync(output,JSON.stringify(results,null,2));console.log(`${c.name}: ${valid&&expected?"PASS":"REVIEW"} ${Date.now()-last}ms ${p?.status??reply.message}`);
}

}
void main().catch(error=>{console.error(error instanceof Error ? error.message : "Live check failed");process.exitCode=1;});
