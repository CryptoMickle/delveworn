/** Two authorized AI requests, only synthetic practice state. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {heldGateSave} from '../fixtures/material-reuse';
import {expandedStep} from '../fixtures/expanded-journey';
import {restoreSave,checkProposal,resolve,type Proposal} from '../../app/living-dungeon/journey/engine';
import {activeHold} from '../../app/living-dungeon/journey/milo-help';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT;
 if(process.env.LIVING_REAL_REUSE!=='true'||!base||!output)throw Error('Explicit authorization, LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT required.');
 mkdirSync(dirname(output),{recursive:true});let save=heldGateSave();save.runId='reuse-'+crypto.randomUUID();
 const initial=structuredClone(save),records:unknown[]=[];let last=0;
 const persist=()=>writeFileSync(output,JSON.stringify({base,initial,save,records},null,2));
 async function ask(text:string,selected:string){
  if(last)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-last))));last=Date.now();const before=restoreSave(save)!;
  const response=await fetch(new URL('/api/living-dungeon/journey',base!),{method:'POST',headers:{origin:new URL(base!).origin,'content-type':'application/json'},body:JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected,turns:[]}}),signal:AbortSignal.timeout(35000)});
  const reply=await response.json();const record={text,status:response.status,ms:Date.now()-last,reply,outcome:null as unknown};records.push(record);persist();
  assert.equal(response.status,200);assert.equal(reply.source,'ai');const proposal=reply.proposal as Proposal;
  assert.equal(proposal?.status,'ready',JSON.stringify(reply));assert.equal(checkProposal(before,proposal).ok,true);
  const result=resolve(before,proposal,0);record.outcome={success:result.success,changes:result.changes};persist();assert.equal(result.success,true,JSON.stringify(result.changes));
  save=JSON.parse(JSON.stringify(compactSave(expandedStep(save,proposal))));persist();console.log(`Resolved (${record.ms}ms): ${text}`);return restoreSave(save)!;
 }
 let w=await ask("Stop Milo holding the gate, then tie the very same rope to the bell as a pull cord. Don't ring it yet.",'milo');
 assert.equal(activeHold(w),false);assert.equal(w.things.find(t=>t.id==='door')!.tags.includes('open'),false);
 assert.ok(w.living!.links.some(a=>a.material==='rope'&&a.target==='bell'));assert.equal(w.things.filter(t=>t.id==='rope').length,1);
 assert.ok(!(records[0] as {reply:{proposal:Proposal}}).reply.proposal.effects.some(e=>['sound','trigger'].includes(e.kind)));
 w=await ask("Actually, untie it again and have Milo bring me the bell instead. Leave the rope with me, and don't ring anything.",'bell');
 assert.equal(w.things.find(t=>t.id==='rope')!.place,'player');assert.ok(!w.living!.links.some(a=>a.material==='rope'));
 assert.equal(w.helper?.item,'bell');assert.notEqual(w.helper?.kind,'hold');assert.ok(['working','blocked','done'].includes(w.helper!.status));
 assert.ok(!(records[1] as {reply:{proposal:Proposal}}).reply.proposal.effects.some(e=>['sound','trigger'].includes(e.kind)));
 assert.equal(w.things.filter(t=>t.id==='rope').length,1);assert.equal(w.things.filter(t=>t.id==='bell').length,1);
 console.log('PASS: the old support ends, the same rope is connected then released, and Milo takes the new bell errand.');
}
void main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
