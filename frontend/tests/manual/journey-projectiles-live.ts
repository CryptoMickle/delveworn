/** Exactly two opt-in probes against a candidate, using only a synthetic save. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {projectileSave} from '../fixtures/projectiles';
import {expandedStep} from '../fixtures/expanded-journey';
import {restoreSave,checkProposal,type Proposal} from '../../app/living-dungeon/journey/engine';
import {vitality} from '../../app/living-dungeon/journey/combat';
import {burningPerson} from '../../app/living-dungeon/journey/projectiles';
async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_PROJECTILES!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, candidate, output path and Vercel CLI required.');
 let save=projectileSave();save.runId='torch-probe-'+crypto.randomUUID();
 const initial=structuredClone(save),records:unknown[]=[];let providers=0;
 const persist=()=>writeFileSync(output,JSON.stringify({base,initial,save,providers,records},null,2));
 for(const [index,text] of ['Grab the wall torch and throw it at Echo to set him ablaze.','Pour water from my jug over Echo to put out the flames.'].entries()){
  assert.ok(providers<=2,'Leave room for the server maximum of two provider calls.');
  if(index)await new Promise(r=>setTimeout(r,12000));const dir=mkdtempSync(join(tmpdir(),'projectiles-live-'));
  try{
   const payload=join(dir,'body.json'),headers=join(dir,'headers.txt'),before=restoreSave(save)!;
   writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected:'echo',turns:[]}}));
   const started=Date.now();
   const raw=execFileSync(cli,['curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','40','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:50000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
   const h=readFileSync(headers,'utf8'),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
   const timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',count=(timing.match(/provider_\d+;/g)??[]).length;
   providers+=count||2;const reply=JSON.parse(raw);records.push({text,status,timing,providerCalls:count,ms:Date.now()-started,reply});persist();
   assert.equal(status,200);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready');const p=reply.proposal as Proposal;assert.ok(checkProposal(before,p).ok,checkProposal(before,p).reason);
   assert.ok(p.effects.some(e=>e.kind===(index===0?'throw':'pour')&&e.target==='echo'&&e.materials[0]===(index===0?'echo-torch':'water-jug')));
   save=expandedStep(save,p);persist();const after=restoreSave(save)!;assert.equal(vitality(after,'echo').health,20);assert.equal(burningPerson(after,'echo'),index===0);assert.equal(after.turn,before.turn+1);
   console.log(`Probe ${index+1}/2 passed; provider calls ${count}; ${Date.now()-started}ms.`);
  }finally{rmSync(dir,{recursive:true,force:true});}
 }
 console.log(`PASS: real AI throw and extinguish; ${providers} provider calls total.`);
}
void main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
