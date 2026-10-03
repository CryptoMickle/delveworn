/** Three explicitly opted-in synthetic requests; at most six provider calls, no TTS. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {newOpeningSave} from '../../app/living-dungeon/journey/side-trip';
import {checkProposal,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {placementStep} from '../fixtures/object-placement';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_OPENING!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, isolated candidate, output and CLI required.');
 let save=newOpeningSave(),providers=0,startedRequests=0,providerCountKnown=true,complete=false,failure:string|null=null;save.runId='opening-live-'+crypto.randomUUID();
 const records:Record<string,unknown>[]=[],dir=mkdtempSync(join(tmpdir(),'opening-live-'));
 const write=()=>writeFileSync(output,JSON.stringify({base,startedRequests,providers:providerCountKnown?providers:null,observedProviders:providers,providerCountKnown,complete,failure,tts:0,records,final:save},null,2));
 const ask=(text:string)=>{
  assert.ok(providerCountKnown&&startedRequests<3&&providers<=4,'Stop before another request if usage is unknown or the six-call allowance could be exceeded.');
  const before=structuredClone(save),payload=join(dir,'body.json'),headers=join(dir,'headers.txt'),requestId=crypto.randomUUID();
  const record:Record<string,unknown>={save:before,text,requestId,outcome:'started'};records.push(record);
  writeFileSync(payload,JSON.stringify({save,text,requestId}));startedRequests++;write();
  const started=Date.now();let raw:string;
  try {
   // The configured Vercel CLI is its Node entry file; executable permissions
   // and a second Node installation are not assumed.
   raw=execFileSync(process.execPath,[cli,'curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','50','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:60000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
  } catch {
   providerCountKnown=false;record.outcome='transport-unknown';record.ms=Date.now()-started;write();
   throw Error('The request ended without a confirmed response. Provider usage is unknown; stop without retrying.');
  }
  let h:string;
  try { h=readFileSync(headers,'utf8'); }
  catch {providerCountKnown=false;record.outcome='usage-unknown';record.rawResponse=raw;write();throw Error('Response headers are missing. Provider usage is unknown; stop without retrying.');}
  const status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]),timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',count=(timing.match(/provider_\d+;/g)??[]).length;
  Object.assign(record,{status,timing,ms:Date.now()-started,rawResponse:raw});
  if(count<1||count>2){providerCountKnown=false;record.outcome='usage-unknown';record.providers=null;write();throw Error('Expected one or two provider timing entries; usage is ambiguous. Stop without retrying.');}
  providers+=count;record.providers=count;record.outcome='received';write();
  const reply=JSON.parse(raw);record.reply=reply;delete record.rawResponse;write();
  assert.equal(status,200);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready',JSON.stringify(reply));assert.ok(providers<=6);
  const plan=reply.proposal as Proposal,checked=checkProposal(restoreSave(save)!,plan);assert.ok(checked.ok,checked.reason);
  save=placementStep(save,plan);record.outcome='resolved';write();console.log(`Request ${startedRequests}: ${count} provider calls; ${Date.now()-started}ms.`);return plan;
 };
 try{
  const first=ask('I will play along with Milo’s suggested inspector bluff for a moment. Gary, what is this inspection about?');
  assert.ok(first.effects.every(e=>e.kind==='say'),'A question must not invent permission or a physical outcome.');
  assert.equal(restoreSave(save)!.garyPermission,false);
  ask('Forget the inspection. I want to borrow Gary\'s key, free Milo, return the key and leave this room without hurting Gary. I promise to return his key before leaving. Please do that whole sequence.');
  const rescued=restoreSave(save)!;assert.equal(rescued.room,1);assert.equal(rescued.things.find(t=>t.id==='milo')!.tags.includes('bound'),false);assert.equal(rescued.things.find(t=>t.id==='key')!.place,'gary');assert.ok(rescued.agreements.some(a=>a.condition==='return-key'&&a.status==='kept'));
  const third=ask('Kevin, hand me the supply key. I am only borrowing it; do not add a new promise.');
  assert.ok(third.effects.some(e=>e.kind==='agreement'&&e.target==='kevin'&&e.name==='handover'&&e.materials[0]==='supply-key'));
  const w=restoreSave(save)!;assert.equal(w.things.find(t=>t.id==='supply-key')!.place,'player');assert.equal(itemOwner(w,'supply-key'),'kevin');assert.equal(w.living!.debts.length,0);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);complete=true;write();
  console.log(`PASS: ${startedRequests} primary requests, ${providers} provider calls, no TTS. Questions, changed mind, rescue, scoped handover and reload checked.`);
 }catch(error){failure=error instanceof Error?error.message:'The synthetic test failed.';write();throw error;}
 finally{rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
