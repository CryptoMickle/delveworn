/** Two authorized production probes, with synthetic report history only. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {screenReportSave,reachSelectivelyInformedEcho} from '../fixtures/selective-reports';
import {expandedStep} from '../fixtures/expanded-journey';
import {restoreSave,checkProposal,resolve,echoKnowledge,type Proposal} from '../../app/living-dungeon/journey/engine';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT;
 if(process.env.LIVING_REAL_REPORTS!=='true'||!base||!output)throw Error('Explicit authorization, LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT required.');
 mkdirSync(dirname(output),{recursive:true});let save=screenReportSave();save.runId='selective-reports-'+crypto.randomUUID();
 const initial=structuredClone(save),records:unknown[]=[];let last=0;
 const persist=()=>writeFileSync(output,JSON.stringify({base,initial,save,records},null,2));
 async function ask(text:string,selected:string){
  if(last)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-last))));last=Date.now();const before=restoreSave(save)!;
  const response=await fetch(new URL('/api/living-dungeon/journey',base!),{method:'POST',headers:{origin:new URL(base!).origin,'content-type':'application/json'},body:JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected,turns:[]}}),signal:AbortSignal.timeout(35000)});
  const reply=await response.json();const record={text,status:response.status,ms:Date.now()-last,reply,outcome:null as unknown};records.push(record);persist();
  assert.equal(response.status,200);assert.equal(reply.source,'ai');const proposal=reply.proposal as Proposal;
  assert.equal(proposal?.status,'ready',JSON.stringify(reply));assert.equal(checkProposal(before,proposal).ok,true);
  const result=resolve(before,proposal,0);record.outcome={success:result.success,changes:result.changes};persist();assert.equal(result.success,true,JSON.stringify(result.changes));
  save=JSON.parse(JSON.stringify(compactSave(expandedStep(save,proposal))));persist();console.log(`Resolved (${record.ms}ms): ${text}`);return {before,after:restoreSave(save)!,proposal};
 }
 const stopped=await ask("Shut that conduit before the Witness sends the report about our screen. Don't touch the Witness.",'conduit');
 assert.ok(stopped.after.reports.some(r=>r.kind==='construction'&&r.status==='stopped'));assert.deepEqual(echoKnowledge(stopped.after),[]);
 assert.ok(!stopped.proposal.effects.some(e=>['strike','bind','contact'].includes(e.kind)||e.target==='witness'&&e.kind==='tag'));
 save=reachSelectivelyInformedEcho(save);persist();
 const recalled=await ask("Tilly, did Echo receive the report about our screen, or only the fire? Explain what he actually knows and suggest a different approach. Don't act.",'echo');
 assert.ok(recalled.proposal.effects.every(e=>e.kind==='reflect'));assert.equal(recalled.after.turn,recalled.before.turn);assert.deepEqual(recalled.after.reports,recalled.before.reports);assert.deepEqual(echoKnowledge(recalled.after),['fire']);
 console.log('PASS: the screen report stays stopped after reopening; only the later fire report reaches Echo; his explanation costs no turn. Review the recorded advice for factual accuracy.');
}
void main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
