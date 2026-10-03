/** Two targeted follow-ups within the documented twelve-request player-trial budget; at most four provider calls, no TTS. */
import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import captured from '../fixtures/player-roles-live.json';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {newOpeningSave} from '../../app/living-dungeon/journey/side-trip';
import {checkProposal,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {placementStep} from '../fixtures/object-placement';
function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_PLAYER_RECHECK!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, isolated candidate, output and CLI required.');
 let save=newOpeningSave(),providers=0,startedRequests=0,providerCountKnown=true,complete=false,failure:string|null=null;save.runId='player-recheck-'+crypto.randomUUID();
 const records:Record<string,unknown>[]=[],dir=mkdtempSync(join(tmpdir(),'player-recheck-'));
 const write=()=>writeFileSync(output,JSON.stringify({base,startedRequests,providers:providerCountKnown?providers:null,observedProviders:providers,providerCountKnown,complete,failure,tts:0,records,final:save},null,2));
 const ask=(text:string)=>{
  assert.ok(providerCountKnown&&startedRequests<2&&providers<=2,'Stop before another request if usage is unknown or the four-call allowance could be exceeded.');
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
  assert.equal(status,200);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready',JSON.stringify(reply));assert.ok(providers<=4);
  const plan=reply.proposal as Proposal,checked=checkProposal(restoreSave(save)!,plan);assert.ok(checked.ok,checked.reason);
  const roll=randomInt(100);save=placementStep(save,plan,roll);record.roll=roll;record.outcome='resolved';write();console.log(`Request ${startedRequests}: ${count} provider calls; ${Date.now()-started}ms.`);return plan;
 };
 try{
  const first=ask('Work the tip of my sword into a chain link away from Milo’s wrist and twist the blade as a lever to force the link open.');
  assert.equal(first.risk,'bold');assert.ok(first.effects.some(e=>e.kind==='unshackle'&&e.materials[0]==='equipped-sword'));
  const swordWorld=restoreSave(save)!;assert.equal(swordWorld.things.some(t=>t.id==='equipped-sword'),false);
  const request=captured.find(r=>r.role==='changer'&&r.reply.proposal.effects.some(e=>e.kind==='unshackle'))!.request;
  save=structuredClone(request.save) as typeof save;save.runId='player-recheck-gate-'+crypto.randomUUID();
  const second=ask(request.text);
  assert.ok(second.effects.some(e=>e.kind==='operate'&&e.name==='gary'&&e.target==='door'&&e.enabled));
  const gateWorld=restoreSave(save)!;assert.equal(gateWorld.things.find(t=>t.id==='door')!.tags.includes('open'),true);
  assert.equal(gateWorld.things.find(t=>t.id==='key')!.place,'gary');assert.equal(gateWorld.things.find(t=>t.id==='milo')!.tags.includes('bound'),false);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),gateWorld);complete=true;write();
  console.log(`PASS: ${startedRequests} primary requests, ${providers} provider calls, no TTS. Sword improvisation and complete delegated gate sequence checked; actual random rolls recorded.`);
 }catch(error){failure=error instanceof Error?error.message:'The synthetic test failed.';write();throw error;}
 finally{rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
