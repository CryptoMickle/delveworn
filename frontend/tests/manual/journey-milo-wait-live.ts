/** Two opted-in provider probes in a separate synthetic journey. No voice. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {miloWaitSave} from '../fixtures/milo-wait';
import {placementStep} from '../fixtures/object-placement';
import {checkProposal,restoreSave,departureProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_MILO_WAIT!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, candidate, output and CLI required.');
 let save=miloWaitSave();save.runId='milo-wait-probe-'+crypto.randomUUID();const dir=mkdtempSync(join(tmpdir(),'milo-wait-live-'));const cases:unknown[]=[];
 function request(save:Save,text:string){
  const payload=join(dir,'body.json'),headers=join(dir,'headers.txt');writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID()}));const started=Date.now();
  const raw=execFileSync(cli!,['curl','/api/living-dungeon/journey','--deployment',base!,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','40','--request','POST','--header',`Origin: ${new URL(base!).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:50000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
  const h=readFileSync(headers,'utf8'),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]),timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',providers=(timing.match(/provider_\d+;/g)??[]).length,reply=JSON.parse(raw);
  cases.push({save,text,status,timing,providers,ms:Date.now()-started,proposal:reply.proposal,source:reply.source});writeFileSync(output!,JSON.stringify({base,cases},null,2));assert.equal(status,200);assert.ok(providers<=2);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready');const p=reply.proposal as Proposal,checked=checkProposal(restoreSave(save)!,p);assert.ok(checked.ok,checked.reason);return p;
 }
 try{
  const first=request(save,'Milo, wait here while I go to the Listening Archive.');assert.ok(first.effects.some(e=>e.kind==='help'&&e.name==='wait-here'));assert.equal(first.effects.at(-1)?.kind,'travel');assert.equal(first.effects.at(-1)?.target,'2');save=placementStep(save,first);let w=restoreSave(save)!;assert.equal(w.room,2);assert.equal(w.miloWaiting?.room,1);assert.equal(w.things.find(t=>t.id==='milo')!.room,1);
  save=placementStep(save,departureProposal(w,1));const second=request(save,'Milo, follow me again.');assert.ok(second.effects.some(e=>e.kind==='help'&&e.name==='follow'));save=placementStep(save,second);w=restoreSave(save)!;assert.ok(!w.miloWaiting);assert.equal(w.company?.status,'following');assert.equal(w.things.find(t=>t.id==='milo')!.room,'party');console.log('PASS: independent waiting, solo travel, local return and following again. Two primary requests; no TTS.');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
