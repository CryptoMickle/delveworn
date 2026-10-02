/** One opted-in provider probe from an upgraded synthetic legacy waiting save. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {legacyMiloWaitSave} from '../fixtures/milo-wait';
import {placementStep} from '../fixtures/object-placement';
import {checkProposal,restoreSave,upgradeLivingSave,type Proposal} from '../../app/living-dungeon/journey/engine';
function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_MILO_WAIT_UPGRADE!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, candidate, output and CLI required.');
 const original=legacyMiloWaitSave();original.runId='milo-wait-upgrade-'+crypto.randomUUID();const save=upgradeLivingSave(original),before=restoreSave(save)!,dir=mkdtempSync(join(tmpdir(),'milo-wait-upgrade-live-'));
 try{
  const text='go back to witness',payload=join(dir,'body.json'),headers=join(dir,'headers.txt');
  writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected:null,turns:[{attempt:text,question:'Milo is waiting here. Ask him to follow before leaving this room together.',selected:null}]}}));
  const started=Date.now(),raw=execFileSync(cli,['curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','40','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:50000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
  const h=readFileSync(headers,'utf8'),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]),timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',providers=(timing.match(/provider_\d+;/g)??[]).length,reply=JSON.parse(raw);
  writeFileSync(output,JSON.stringify({base,original,save,text,status,timing,providers,ms:Date.now()-started,reply},null,2));
  assert.equal(status,200);assert.ok(providers<=2);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready');
  const p=reply.proposal as Proposal,checked=checkProposal(before,p);assert.ok(checked.ok,checked.reason);assert.equal(p.effects.length,1);assert.equal(p.effects[0].kind,'travel');assert.equal(p.effects[0].target,'2');
  const after=restoreSave(placementStep(save,p))!;assert.equal(after.room,2);assert.equal(after.turn,before.turn+1);assert.equal(after.miloWaiting?.room,1);assert.equal(after.things.find(t=>t.id==='milo')!.room,1);assert.deepEqual(after.combat,before.combat);assert.deepEqual(after.agreements,before.agreements);
  console.log(`PASS: old waiting instruction permits one-turn travel alone, without another wait order. ${providers} provider calls; ${Date.now()-started}ms.`);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
