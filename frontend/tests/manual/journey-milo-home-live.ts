/** One opted-in provider probe, using a separate synthetic journey. No voice. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {miloHomeSave} from '../fixtures/milo-home';
import {placementStep} from '../fixtures/object-placement';
import {checkProposal,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';

function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_MILO_HOME!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, candidate, output and CLI required.');
 const save=miloHomeSave();save.runId='milo-home-probe-'+crypto.randomUUID();
 const before=restoreSave(save)!,dir=mkdtempSync(join(tmpdir(),'milo-home-live-'));
 try{
  const text='tell milo to go home and return to witness',payload=join(dir,'body.json'),headers=join(dir,'headers.txt');
  writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected:null,turns:[{attempt:text,question:'Milo cannot travel home alone. Should you both return to the Witness in the Listening Archive, or leave together for the surface?',selected:null}]}}));
  const started=Date.now(),raw=execFileSync(cli,['curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','40','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:50000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
  const h=readFileSync(headers,'utf8'),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]),timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',providers=(timing.match(/provider_\d+;/g)??[]).length,reply=JSON.parse(raw);
  writeFileSync(output,JSON.stringify({base,save,text,status,timing,providers,ms:Date.now()-started,reply},null,2));
  assert.equal(status,200);assert.ok(providers<=2);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready');
  const p=reply.proposal as Proposal,checked=checkProposal(before,p);assert.ok(checked.ok,checked.reason);assert.ok(p.effects.some(e=>e.kind==='help'&&e.target==='milo'&&e.name==='home'));assert.equal(p.effects.at(-1)?.kind,'travel');assert.equal(p.effects.at(-1)?.target,'2');
  const after=restoreSave(placementStep(save,p))!;assert.ok(after.miloHome);assert.equal(after.room,2);assert.equal(after.won,false);assert.equal(after.things.find(t=>t.id==='milo')!.room,4);assert.deepEqual(after.agreements,before.agreements);assert.deepEqual(after.combat,before.combat);
  console.log(`PASS: Milo reached home and the player returned alone. ${providers||'unreported (budgeted at 2)'} provider calls; ${Date.now()-started}ms.`);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
