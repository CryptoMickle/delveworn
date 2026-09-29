/** At most three authorized AI requests, with synthetic saves and no browser storage. */
import assert from 'node:assert/strict';
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {newLivingSave,restoreSave,checkProposal,type Proposal} from '../../app/living-dungeon/journey/engine';
import type {ConversationContext} from '../../app/living-dungeon/journey/conversation';
async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT;
 if(process.env.LIVING_REAL_REFERENCES!=='true'||!base||!output)throw Error('Explicit authorization, LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT are required.');
 const pending={attempt:'Ask him a question.',question:'What would you like to ask?',selected:'gary'};
 const cases:{name:string;text:string;conversation:ConversationContext;check:(p:Proposal)=>void}[]=[
  {name:'earlier-gary',text:'What would you want in exchange for releasing the prisoner?',conversation:{selected:'milo',turns:[pending]},check:p=>{
   assert.ok(p.effects.every(e=>e.kind==='say'),'An information request cannot accept or execute a deal.');
   assert.deepEqual([...new Set(p.effects.filter(e=>e.target!=='player').map(e=>e.target))],['gary']);
   assert.deepEqual(p.agreements,[]);
  }},
  {name:'explicit-correction',text:'Actually ask Milo what he was doing when he got caught.',conversation:{selected:'milo',turns:[pending]},check:p=>{
   assert.ok(p.effects.every(e=>e.kind==='say'));
   assert.deepEqual([...new Set(p.effects.filter(e=>e.target!=='player').map(e=>e.target))],['milo']);
  }},
  {name:'new-cord-old-bell',text:'Use this one.',conversation:{selected:'rope',turns:[{attempt:'Tie a cord to it so I can ring it from farther away.',question:'Which cord should I use?',selected:'bell'}]},check:p=>{
   assert.deepEqual(p.effects.filter(e=>e.kind!=='say').map(e=>({kind:e.kind,target:e.target,materials:e.materials})),[{kind:'connect',target:'bell',materials:['rope']}]);
  }},
 ];
 const records:unknown[]=[];let last=0,failures=0;
 for(const probe of cases){
  if(last)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-last))));last=Date.now();
  const save=newLivingSave();save.runId='reference-'+crypto.randomUUID();
  const body=JSON.stringify({save,text:probe.text,conversation:probe.conversation,requestId:crypto.randomUUID()});
  const record={name:probe.name,text:probe.text,conversation:probe.conversation,ms:0,reply:null as unknown,error:''};
  try{
   let reply;
   if(process.env.LIVING_USE_VERCEL_CLI==='true'){
    const dir=mkdtempSync(join(tmpdir(),'reference-eval-'));
    try{
     const payload=join(dir,'body.json');writeFileSync(payload,body);
     const raw=execFileSync('npx',['--yes','vercel@59.23.2','curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','30','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`],{encoding:'utf8',timeout:40000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});reply=JSON.parse(raw);
    }finally{rmSync(dir,{recursive:true,force:true});}
   }else{
    const response:Response=await fetch(new URL('/api/living-dungeon/journey',base),{method:'POST',headers:{origin:new URL(base).origin,'content-type':'application/json'},body,signal:AbortSignal.timeout(30000)});
    assert.equal(response.status,200);reply=await response.json();
   }
   record.reply=reply;assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready');
   assert.equal(checkProposal(restoreSave(save)!,reply.proposal).ok,true);probe.check(reply.proposal);
   console.log(`PASS ${probe.name}`);
  }catch(error){failures++;record.error=error instanceof Error?error.message:String(error);console.log(`FAIL ${probe.name}: ${record.error}`);}
  record.ms=Date.now()-last;records.push(record);writeFileSync(output,JSON.stringify({base,records},null,2));
 }
 assert.equal(failures,0,`${failures} real reference cases failed; inspect the recorded replies.`);
}
void main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
