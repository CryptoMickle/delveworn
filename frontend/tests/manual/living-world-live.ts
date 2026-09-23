/** Explicit manual evaluation against a supplied deployment. No saved browser
 * expedition is read or written. Requests run serially below the 6/minute cap. */
import {writeFileSync,readFileSync,mkdtempSync,rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {newLivingSave,restoreSave,resolve,travelProposal,checkProposal,type Save,type Proposal} from "../../app/living-dungeon/journey/engine";
import {loan,rescue,pack,supplies,effect,proposal,open} from "../fixtures/journey";
import {type ConversationContext} from "../../app/living-dungeon/journey/conversation";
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
const cases:{name:string;save:Save;text:string;expect:string;conversation?:ConversationContext}[]=[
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
 const expected=!!p&&(c.expect==="ready"?p.status==="ready":c.expect==="clarify"?p.status==="clarify":c.expect==="conversation"?p.effects.length>0&&p.effects.every(e=>e.kind==="say"):c.expect==="memory-recall"?/fire/i.test(JSON.stringify(p))&&/guard|spare/i.test(JSON.stringify(p)):p.effects.some(e=>e.kind===c.expect));
 results.push({name:c.name,text:c.text,http:response.status,ms:Date.now()-last,serverTiming:response.headers.get("server-timing"),valid,expected,reply});
 writeFileSync(output,JSON.stringify(results,null,2));console.log(`${c.name}: ${valid&&expected?"PASS":"REVIEW"} ${Date.now()-last}ms ${p?.status??reply.message}`);
}

}
void main().catch(error=>{console.error(error instanceof Error ? error.message : "Live check failed");process.exitCode=1;});
