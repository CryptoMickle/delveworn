/** Six authorized primary calls, at most twelve provider calls. Synthetic worlds only. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {creativeWorksSave} from '../fixtures/creative-journey';
import {expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p} from '../fixtures/journey';
import {restoreSave,travelProposal,checkProposal,type Proposal} from '../../app/living-dungeon/journey/engine';
import {vitality} from '../../app/living-dungeon/journey/combat';
import {worksPowered} from '../../app/living-dungeon/journey/deep-rules';
import {forgeReady,heatGuard,heartStopped,escapeRoutesOpen} from '../../app/living-dungeon/journey/heart-rules';

async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_CREATIVE_MATERIALS!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, base, output and CLI required.');
 let save=creativeWorksSave(),providers=0;const dir=mkdtempSync(join(tmpdir(),'creative-materials-')),records:unknown[]=[],checkpoints:unknown[]=[];
 const world=()=>restoreSave(save)!;
 const keep=(name:string)=>{checkpoints.push({name,save:structuredClone(save)});};
 const write=()=>writeFileSync(output,JSON.stringify({base,providers,records,checkpoints,final:save},null,2));
 const step=(plan:Proposal)=>{save=expandedStep(save,plan);};
 const go=(room:number)=>step(travelProposal(world(),room));
 const ask=(text:string)=>{
  assert.ok(records.length<6&&providers<12);const before=structuredClone(save),payload=join(dir,'body.json'),headers=join(dir,'headers.txt');
  writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID()}));const started=Date.now();
  const raw=execFileSync(cli,['curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','50','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:60000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
  const h=readFileSync(headers,'utf8'),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]),timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',count=(timing.match(/provider_\d+;/g)??[]).length,reply=JSON.parse(raw);providers+=count;
  records.push({save:before,text,status,timing,providers:count,ms:Date.now()-started,reply});write();
  assert.equal(status,200);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready',JSON.stringify(reply));assert.ok(providers<=12);
  const plan=reply.proposal as Proposal,checked=checkProposal(world(),plan);assert.ok(checked.ok,checked.reason);step(plan);write();
  console.log(`PASS ${records.length}: ${text} (${count} provider calls, ${Date.now()-started}ms)`);
 };
 try{
  keep('works-broken');
  ask('Fit the loose pump timber using my hammer. Then turn the sluice wheel and tie it back with my spare cord so the water stays off the passage.');
  assert.equal(worksPowered(world()),true);assert.ok(world().attachments.some(a=>a.material==='spare-cord'&&a.target==='works-sluice'));keep('works-tied');
  ask('Actually I need my spare cord again. Untie it and keep it in my satchel. Use the loose bracing spar to hold the sluice wheel open instead.');
  assert.equal(worksPowered(world()),true);assert.equal(world().things.find(t=>t.id==='spare-cord')!.place,'player');assert.ok(world().attachments.some(a=>a.material==='works-spar'&&a.target==='works-sluice'));keep('works-reused');
  step(p([e({kind:'tag',target:'works-exit',tag:'open',enabled:true})]));go(8);keep('water-lift');
  step(p([e({kind:'tag',target:'lift-exit',tag:'open',enabled:true})]));go(9);keep('foundry-broken');
  ask('Use the forge tongs to fit the patch plate to the cracked forge. With the iron blank and insulating cloth, make me a padded metal hand protector called Cinder paw. Keep the tongs and carry my new protector.');
  assert.equal(forgeReady(world()),true);assert.equal(heatGuard(world()),true);assert.ok(world().things.some(t=>t.name==='Cinder paw'));assert.ok(world().things.some(t=>t.id==='foundry-tongs'));keep('cinder-paw');
  ask('I have changed my mind about leaving the patch behind. Remove it from the forge and put it in my satchel, but keep Cinder paw intact.');
  assert.equal(forgeReady(world()),false);assert.equal(heatGuard(world()),true);assert.equal(world().things.find(t=>t.id==='foundry-patch')!.place,'player');keep('foundry-reclaimed');
  step(p([e({kind:'tag',target:'foundry-exit',tag:'open',enabled:true})]));go(11);keep('heart-before');
  ask('Use Cinder paw to open the emergency escape routes and stop the main machinery with its manual brake. Do not break anything.');
  assert.equal(escapeRoutesOpen(world()),true);assert.equal(heartStopped(world()),true);keep('heart-stopped');
  ask('On second thoughts, restart the machinery. Leave the escape routes open, and keep Cinder paw with me.');
  assert.equal(heartStopped(world()),false);assert.equal(escapeRoutesOpen(world()),true);assert.equal(heatGuard(world()),true);keep('heart-restarted');
  go(9);keep('foundry-return');go(4);assert.equal(world().won,true);keep('ending');write();
  console.log(`COMPLETE: ${records.length} primary requests / ${providers} provider calls / 0 TTS. Ending health ${vitality(world(),'player').health}. Reload exact.`);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
main().catch(error=>{console.error(error instanceof Error?error.message:error);process.exitCode=1;});
