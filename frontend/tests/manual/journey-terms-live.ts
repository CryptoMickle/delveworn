/** Bounded authorized requests in a synthetic journey, or one resumed follow-up. Never opens browser saves. */
import assert from 'node:assert/strict';
import {hasReversedKeyPromise} from '../../app/living-dungeon/journey/dialogue';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {newExpandedSave} from '../../app/living-dungeon/journey/side-trip';
import {checkProposal,resolve,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {placementStep} from '../fixtures/object-placement';
async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT;
 if(process.env.LIVING_REAL_TERMS!=='true'||!base||!output)throw Error('Explicit authorization, LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT are required.');
 let save=newExpandedSave(),last=0;save.runId=`terms-${crypto.randomUUID()}`;const records:unknown[]=[];
 const resume=process.env.LIVING_TERMS_RESUME;
 if(resume){
  const prior=JSON.parse(readFileSync(resume,'utf8'));save={...prior.save,entries:prior.save.entries.slice(0,1)};
  assert.ok(save.runId.startsWith('terms-'));assert.equal(restoreSave(save)?.turn,1);assert.equal(restoreSave(save)?.garyPermission,false);
 }
 async function ask(text:string,roll:number){
  if(last)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-last))));last=Date.now();
  const body=JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected:'gary',turns:[]}});let response:Response;
  if(process.env.LIVING_USE_VERCEL_CLI==='true'){
   const dir=mkdtempSync(join(tmpdir(),'terms-eval-'));
   try{
    const payload=join(dir,'body.json'),headers=join(dir,'headers.txt');writeFileSync(payload,body);
    const raw=execFileSync('npx',['--yes','vercel@59.23.2','curl','/api/living-dungeon/journey','--deployment',base!,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','30','--request','POST','--header',`Origin: ${new URL(base!).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:40000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
    const status=Number([...readFileSync(headers,'utf8').matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);response=new Response(raw,{status});
   }finally{rmSync(dir,{recursive:true,force:true});}
  }else response=await fetch(new URL('/api/living-dungeon/journey',base),{method:'POST',headers:{origin:new URL(base!).origin,'content-type':'application/json'},body,signal:AbortSignal.timeout(30000)});
  const reply=await response.json();const record={text,status:response.status,ms:Date.now()-last,reply,outcome:null as unknown};records.push(record);
  const persist=()=>writeFileSync(output!,JSON.stringify({base,save,records},null,2));persist();
  assert.equal(response.status,200);assert.equal(reply.source,'ai');const proposal=reply.proposal as Proposal;assert.equal(proposal?.status,'ready');assert.equal(hasReversedKeyPromise(proposal),false,'Gary must not speak the player’s promise');
  const before=restoreSave(save)!;assert.equal(checkProposal(before,proposal).ok,true);const outcome=resolve(before,proposal,roll);
  record.outcome={success:outcome.success,changes:outcome.changes,turn:outcome.world.turn,agreements:outcome.world.agreements,permission:outcome.world.garyPermission};save=placementStep(save,proposal,roll);persist();
  assert.equal(outcome.success,true);console.log(`Resolved (${record.ms}ms): ${text}`);return {proposal,world:restoreSave(save)!};
 }
 if(!resume){
 const question=await ask('Gary, what would you want in exchange for freeing Milo? I am asking about your terms, not accepting a deal yet.',99);
 assert.equal(question.proposal.risk,'safe');assert.ok(question.proposal.effects.every(e=>e.kind==='say'));assert.equal(question.world.turn,1);assert.equal(question.world.garyPermission,false);assert.deepEqual(question.world.agreements,[]);
 assert.equal(question.world.things.find(t=>t.id==='key')!.place,'gary');assert.ok(question.world.things.find(t=>t.id==='milo')!.tags.includes('bound'));assert.ok(!question.world.things.find(t=>t.id==='door')!.tags.includes('open'));
 }
 const accepted=await ask('I accept those terms. Lend me the key so I can free Milo.',0);
 assert.equal(accepted.world.garyPermission,true);assert.ok(accepted.world.agreements.length>0);assert.equal(accepted.world.things.find(t=>t.id==='key')!.place,'player');
 assert.ok(accepted.world.things.find(t=>t.id==='milo')!.tags.includes('bound'),'borrowing the key does not silently free Milo');
 assert.ok(!accepted.world.things.find(t=>t.id==='door')!.tags.includes('open'),'borrowing the key does not silently open the gate');
 console.log('PASS: accepted loan, correct promise speaker, Milo still bound, gate still closed.');
}
void main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
