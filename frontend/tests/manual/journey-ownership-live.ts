/** Two explicitly authorized production probes; synthetic saves only. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {expandedSave,expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p} from '../fixtures/journey';
import {restoreSave,checkProposal,resolve,type Proposal} from '../../app/living-dungeon/journey/engine';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT;
 if(process.env.LIVING_REAL_OWNERSHIP!=='true'||!base||!output)throw Error('Explicit authorization, LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT required.');
 mkdirSync(dirname(output),{recursive:true});
 let save=expandedSave('stores');save.runId='ownership-'+crypto.randomUUID();
 save=expandedStep(save,p([e({kind:'promise',target:'kevin',name:'return-item',materials:['hammer'],text:'I will return your hammer.'}),e({kind:'move',target:'hammer',place:'player'})],{risk:'uncertain'}));
 const records:unknown[]=[];let last=0;
 const persist=()=>writeFileSync(output,JSON.stringify({base,save,records},null,2));
 async function ask(text:string,selected:string){
  if(last)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-last))));last=Date.now();
  const before=restoreSave(save)!;
  const response=await fetch(new URL('/api/living-dungeon/journey',base!),{method:'POST',headers:{origin:new URL(base!).origin,'content-type':'application/json'},body:JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected,turns:[]}}),signal:AbortSignal.timeout(35000)});
  const reply=await response.json();const record={text,status:response.status,ms:Date.now()-last,reply,outcome:null as unknown};records.push(record);persist();
  assert.equal(response.status,200);assert.equal(reply.source,'ai');const proposal=reply.proposal as Proposal;
  assert.equal(proposal?.status,'ready',JSON.stringify(reply));assert.equal(checkProposal(before,proposal).ok,true);
  const result=resolve(before,proposal,0);record.outcome={success:result.success,changes:result.changes};persist();assert.equal(result.success,true,JSON.stringify(result.changes));
  save=JSON.parse(JSON.stringify(compactSave(expandedStep(save,proposal))));persist();
  const after=restoreSave(save)!;console.log(`Resolved (${record.ms}ms): ${text}`);return after;
 }
 let world=await ask("Kevin, actually I don't need the hammer. Take it back, and lend me your supply key instead. I'll return that after visiting the alcove.",'kevin');
 assert.equal(world.things.find(t=>t.id==='hammer')?.place,'kevin');assert.equal(itemOwner(world,'hammer'),'kevin');assert.equal(world.living!.debts.find(d=>d.item==='hammer')?.status,'kept');
 assert.equal(world.things.find(t=>t.id==='supply-key')?.place,'player');assert.equal(itemOwner(world,'supply-key'),'kevin');assert.equal(world.living!.debts.find(d=>d.item==='supply-key')?.status,'active');
 world=await ask('Actually, may I keep this one as a gift instead? Leave everything else as it is.','supply-key');
 assert.equal(itemOwner(world,'supply-key'),'player');assert.equal(world.things.find(t=>t.id==='supply-key')?.place,'player');assert.equal(world.living!.debts.find(d=>d.item==='supply-key')?.status,'released');
 assert.equal(world.things.find(t=>t.id==='hammer')?.place,'kevin');assert.equal(itemOwner(world,'hammer'),'kevin');assert.equal(world.living!.debts.find(d=>d.item==='hammer')?.status,'kept');
 assert.equal(world.room,1);assert.equal(world.things.find(t=>t.id==='supply-hatch')!.tags.includes('open'),false);assert.equal(world.things.find(t=>t.id==='stores-door')!.tags.includes('open'),false);
 console.log('PASS: returned hammer, borrowed supply key, then changed only that loan to a gift across serialized saves.');
}
void main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
