/** One authorized probe, synthetic Heart journey, at most two provider calls. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {heartSave} from '../fixtures/heart-journey';
import {placementStep} from '../fixtures/object-placement';
import {checkProposal,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {sealAuthority} from '../../app/living-dungeon/journey/heart-rules';
function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_SEAL_HANDOVER!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, candidate, output and CLI required.');
 const save=heartSave(10);save.runId='seal-handover-'+crypto.randomUUID();const before=restoreSave(save)!,dir=mkdtempSync(join(tmpdir(),'seal-handover-live-'));
 try{
  const text='take seal from overseer',conversation={selected:'office-register',turns:[{attempt:text,question:'Taking from an unwilling, attentive owner is a bold attempt.',selected:'office-register'}]},payload=join(dir,'body.json'),headers=join(dir,'headers.txt');
  writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation}));
  const started=Date.now(),raw=execFileSync(cli,['curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','40','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:50000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
  const h=readFileSync(headers,'utf8'),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]),timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',providers=(timing.match(/provider_\d+;/g)??[]).length,reply=JSON.parse(raw);
  writeFileSync(output,JSON.stringify({base,save,text,conversation,status,timing,providers,ms:Date.now()-started,reply},null,2));
  assert.equal(status,200);assert.ok(providers<=2);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready');
  const p=reply.proposal as Proposal,checked=checkProposal(before,p);assert.ok(checked.ok,checked.reason);assert.ok(p.effects.some(e=>e.kind==='agreement'&&e.name==='handover'&&e.target==='overseer'&&e.materials[0]==='control-seal'));assert.equal(p.effects.some(e=>e.kind==='tag'),false);
  const after=restoreSave(placementStep(save,p))!;assert.equal(after.things.find(t=>t.id==='control-seal')!.place,'player');assert.equal(itemOwner(after,'control-seal'),'overseer');assert.equal(sealAuthority(after),true);assert.equal(after.turn,before.turn+1);assert.deepEqual(after.combat,before.combat);assert.deepEqual(after.living!.debts,before.living!.debts);assert.deepEqual(after.things.find(t=>t.id==='overseer')!.tags,[]);
  console.log(`PASS: same screenshot request yields a checked handover without gifting, friendship, promises or combat. ${providers} provider calls; ${Date.now()-started}ms.`);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
