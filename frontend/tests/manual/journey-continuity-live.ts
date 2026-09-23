/** Opt-in, serial real-AI check using a synthetic journal. Never reads browser saves. */
import assert from "node:assert/strict";
import {writeFileSync,readFileSync,mkdtempSync,rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {newLivingSave,restoreSave,resolve,checkProposal,type Proposal} from "../../app/living-dungeon/journey/engine";
import {compactSave} from "../../app/living-dungeon/journey/save-archive";

async function main() {
  const base=process.env.LIVING_LIVE_BASE, output=process.env.LIVING_LIVE_OUTPUT;
  if(!base||!output)throw new Error("Set LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT explicitly.");
  let save=newLivingSave(); save.runId=`continuity-${crypto.randomUUID()}`;
  const results:unknown[]=[];
  const requests=[
    "Tilly, suggest one concrete plan to distract Gary using the bell from a distance. Use the rope as a pull-cord. Just advise me; do not carry it out yet.",
    "Why would that work? Just explain, do not act yet.",
    "Yes, do that.",
    "Which parts of that plan actually happened? Just explain what changed.",
    "Where is the rope now, and what is it connected to? Just explain."
  ];
  let previous=0;
  for(let i=0;i<requests.length;i++){
    if(previous)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-previous))));
    previous=Date.now();
    const before=restoreSave(save)!;
    const body=JSON.stringify({save,text:requests[i],conversation:{selected:null,turns:[]},requestId:`continuity-${crypto.randomUUID()}`});
    let response:Response;
    if(process.env.LIVING_USE_VERCEL_CLI==="true"){
      const dir=mkdtempSync(join(tmpdir(),"continuity-eval-"));
      try{
        const payload=join(dir,"body.json"),headers=join(dir,"headers.txt");writeFileSync(payload,body);
        const raw=execFileSync("npx",["--yes","vercel@59.23.2","curl","/api/living-dungeon/journey","--deployment",base,"--scope","crypto-mickle","--","--silent","--show-error","--max-time","30","--request","POST","--header",`Origin: ${new URL(base).origin}`,"--header","Content-Type: application/json","--data-binary",`@${payload}`,"--dump-header",headers],{encoding:"utf8",timeout:40000,maxBuffer:2000000,stdio:["ignore","pipe","pipe"]});
        const h=readFileSync(headers,"utf8"),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]??200);
        response=new Response(raw,{status});
      }finally{rmSync(dir,{recursive:true,force:true});}
    }else response=await fetch(new URL("/api/living-dungeon/journey",base),{method:"POST",headers:{origin:new URL(base).origin,"content-type":"application/json"},body,signal:AbortSignal.timeout(30000)});
    const reply=await response.json(),p=reply.proposal as Proposal|null;
    results.push({text:requests[i],http:response.status,ms:Date.now()-previous,turnBefore:before.turn,reply});
    writeFileSync(output,JSON.stringify(results,null,2));
    assert.equal(response.status,200);assert.equal(reply.source,"ai");assert.ok(p);assert.equal(p.status,"ready");assert.ok(checkProposal(before,p).ok);
    if(i!==2){assert.ok(p.effects.length&&p.effects.every(e=>e.kind==="reflect"));assert.match(p.effects.map(e=>e.text).join(" "),/rope|cord|bell|Gary/i);}
    else assert.ok(p.effects.some(e=>["connect","trigger","take","move"].includes(e.kind)),"The short reply must attempt the earlier bell plan.");
    const outcome=resolve(before,p,0);save.entries.push({proposal:p,roll:0});
    if(i!==2)assert.equal(outcome.world.turn,before.turn,"Advice must stay free.");
    // Walking, compacting and reload between replies must not lose the advice.
    if(i===0){for(let j=0;j<50;j++)save.entries.push({walk:{left:20,top:82}});save=JSON.parse(JSON.stringify(compactSave(save)));}
    console.log(`${i+1}/5 PASS: ${requests[i]} (${Date.now()-previous} ms, turn ${outcome.world.turn})`);
  }
}
void main().catch(e=>{console.error(e instanceof Error?e.message:"Continuity check failed");process.exitCode=1;});
