/** Real-AI regressions against an explicitly selected deployment, using synthetic saves only. */
import assert from 'node:assert/strict';
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {craftSave,buildLure} from '../fixtures/craft-sequence';
import {placementStep,placePlan} from '../fixtures/object-placement';
import {effect as e,proposal as p} from '../fixtures/journey';
import {restoreSave,checkProposal,travelProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
async function main(){
 const base=process.env.LIVING_LIVE_BASE??'',output=process.env.LIVING_LIVE_OUTPUT??'';
 if(!base||!output)throw new Error('Set LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT.');
 const results:unknown[]=[];let previous=0;
 async function ask(save:Save,text:string,expected:string[],selected:string|null=null){
  if(previous)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-previous))));previous=Date.now();
  const before=restoreSave(save)!,body=JSON.stringify({save,text,requestId:'followup-'+crypto.randomUUID(),conversation:{selected,turns:[]}});
  let reply;
  if(process.env.LIVING_USE_VERCEL_CLI==='true'){
   const dir=mkdtempSync(join(tmpdir(),'followup-eval-'));
   try{
    const payload=join(dir,'body.json');writeFileSync(payload,body);
    const raw=execFileSync('npx',['--yes','vercel@59.23.2','curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','35','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`],{encoding:'utf8',timeout:45000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});reply=JSON.parse(raw);
   }finally{rmSync(dir,{recursive:true,force:true});}
  }else{const res=await fetch(new URL('/api/living-dungeon/journey',base),{method:'POST',headers:{origin:new URL(base).origin,'content-type':'application/json'},body,signal:AbortSignal.timeout(35000)});reply=await res.json();}
  const plan=reply.proposal as Proposal|null;
  results.push({text,room:before.room,turn:before.turn,ms:Date.now()-previous,expected,reply});writeFileSync(output,JSON.stringify(results,null,2));
  assert.equal(reply.source,'ai');assert.ok(plan);
  const physical=plan.effects.filter(e=>!['say','reflect'].includes(e.kind));
  assert.deepEqual(physical.map(e=>expected[0]==='ring'&&['sound','trigger'].includes(e.kind)?'ring':e.kind),expected,JSON.stringify(reply));
  if(expected.length){assert.equal(plan.status,'ready');assert.ok(checkProposal(before,plan).ok);const id=before.things.find(t=>t.name==='Bell lure')!.id;assert.ok(physical.every(e=>e.target===id));save=placementStep(save,plan);}
  console.log(`PASS ${text} (${Date.now()-previous} ms)`);return save;
 }
 const interrupted=(room:number,roll:number)=>{let save=craftSave(room);save.runId='followup-live-'+crypto.randomUUID();save=placementStep(save,{...buildLure(room===2?'archive-door':'door'),understanding:'Distract the guard with a homemade lure.'},roll);save.entries.push(...Array.from({length:50},()=>({walk:{left:18,top:80}})));return JSON.parse(JSON.stringify(compactSave(save))) as Save;};
 await ask(interrupted(0,50),'Fortsett.',['place','trigger']);
 let save=await ask(interrupted(2,20),'Nei, sett den ved Milo først. Ikke ring den ennå.',['place'],'witness');
 save=JSON.parse(JSON.stringify(compactSave(save)));await ask(save,'Ring den.',['ring'],'witness');
 let consumed=interrupted(0,50);const id=restoreSave(consumed)!.things.find(t=>t.name==='Bell lure')!.id;
 consumed=placementStep(consumed,p([e({kind:'consume',target:id})]));await ask(consumed,'Ring the bell lure we made.',[]);
 let absent=interrupted(0,50);absent=placementStep(absent,placePlan(restoreSave(absent)!.things.find(t=>t.name==='Bell lure')!.id,['door']));absent=placementStep(absent,travelProposal(restoreSave(absent)!,1));await ask(absent,'Ring the bell lure we made.',[]);
}
void main().catch(e=>{console.error(e.message);process.exitCode=1});
