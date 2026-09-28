/** Bounded real-provider evaluation. Synthetic saves only; no browser storage. */
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {newExpandedSave} from '../../app/living-dungeon/journey/side-trip';
import {restoreSave,resolve,checkProposal,travelProposal,type Proposal,type World} from '../../app/living-dungeon/journey/engine';
import {placementStep} from '../fixtures/object-placement';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {readJourney} from '../../app/living-dungeon/journey/journal-memory';
async function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT;if(!base||!output)throw Error('Set LIVING_LIVE_BASE and LIVING_LIVE_OUTPUT.');
 let save=newExpandedSave(),previous=0;save.runId=`freeplay-${crypto.randomUUID()}`;const records:unknown[]=[];
 const persist=()=>writeFileSync(output,JSON.stringify({base,save,records},null,2));
 const thing=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
 async function ask(text:string,mode:'advice'|'action'|'speech',roll=0){
  if(previous)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-previous))));previous=Date.now();
  const before=restoreSave(save)!,body=JSON.stringify({save,text,requestId:crypto.randomUUID(),conversation:{selected:null,turns:[]}});let response:Response;
  if(process.env.LIVING_USE_VERCEL_CLI==='true'){
   const dir=mkdtempSync(join(tmpdir(),'freeplay-eval-'));
   try{const payload=join(dir,'body.json'),headers=join(dir,'headers.txt');writeFileSync(payload,body);
    const raw=execFileSync('npx',['--yes','vercel@59.23.2','curl','/api/living-dungeon/journey','--deployment',base!,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','30','--request','POST','--header',`Origin: ${new URL(base!).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:40000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
    const h=readFileSync(headers,'utf8'),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]??200);response=new Response(raw,{status,headers:{'server-timing':h.match(/^server-timing:\s*(.*)$/im)?.[1]??''}});
   }finally{rmSync(dir,{recursive:true,force:true});}
  }else response=await fetch(new URL('/api/living-dungeon/journey',base),{method:'POST',headers:{origin:new URL(base!).origin,'content-type':'application/json'},body,signal:AbortSignal.timeout(30000)});
  const reply=await response.json(),p=reply.proposal as Proposal|null,ms=Date.now()-previous;
  const record={text,roll,ms,serverTiming:response.headers.get('server-timing'),reply,outcome:null as unknown};records.push(record);persist();
  assert.equal(response.status,200);assert.equal(reply.source,'ai');assert.ok(p);assert.equal(p.status,'ready');assert.ok(checkProposal(before,p).ok);
  if(mode!=='action')assert.ok(p.effects.every(e=>e.kind===(mode==='advice'?'reflect':'say')));
  const outcome=resolve(before,p,roll);save=placementStep(save,p,roll);record.outcome={success:outcome.success,changes:outcome.changes,turn:outcome.world.turn,recentAttempt:readJourney(save)!.memory.recentAttempts?.at(-1)};persist();
  if(mode==='advice')assert.equal(outcome.world.turn,before.turn);
  if(roll===0)assert.equal(outcome.success,true,JSON.stringify(outcome.changes));else assert.equal(outcome.success,false);
  console.log(`${records.length} PASS (${ms}ms): ${text}`);return {p,world:restoreSave(save)!};
 }
 function go(room:number){const w=restoreSave(save)!,p=travelProposal(w,room);assert.ok(checkProposal(w,p).ok);save=placementStep(save,p);records.push({button:'travel',room});persist();}
 await ask("Tilly, what's going on here, and how could I get Milo out? Don't do anything yet.",'advice');
 await ask('I want to keep Gary happy. Suggest one deal I can offer him. Just explain.','advice');
 const failed=await ask('Okay, do that.','action',99);assert.equal(thing(failed.world,'milo').tags.includes('bound'),true);assert.equal(thing(failed.world,'key').place,'gary');
 const recap=await ask("That didn't work. What actually happened, and what can I change? Don't act yet.",'advice');assert.doesNotMatch(recap.p.effects.map(e=>e.text).join(' '),/before securing (?:his )?consent|without (?:his )?consent|you (?:stole|tried to steal)/i);
 const swap=await ask("Let me try another way. I'll give Gary my cheese in exchange for his key.",'action');assert.ok(swap.p.effects.some(e=>e.kind==='agreement'&&e.name==='trade'));assert.equal(itemOwner(swap.world,'cheese'),'gary');assert.equal(itemOwner(swap.world,'key'),'player');
 const rescue=await ask('Free Milo with it. Then ask Gary to let us both through.','action');assert.equal(thing(rescue.world,'milo').tags.includes('bound'),false);assert.equal(thing(rescue.world,'door').tags.includes('open'),true);go(1);
 await ask('Kevin, what can we do about this broken route?','speech');
 const repair=await ask('Take the hammer and canvas. Use his spare boards to repair the ramp.','action');assert.equal(thing(repair.world,'stores-door').tags.includes('broken'),false);assert.equal(thing(repair.world,'canvas').place,'player');go(2);
 await ask('Tilly, suggest one way to build a screen with what we have so the Witness cannot see our next move. Just advise me.','advice');
 const screen=await ask('Do that.','action');assert.ok(screen.world.things.some(t=>t.id.startsWith('made-')&&screen.world.living!.functions[t.id]?.includes('screen')));
 await ask('What actually changed, and has Echo heard about it yet? Just explain.','advice');
 console.log('Connected social, failed, corrected, travel and creative flow completed. Review prose against recorded outcomes.');
}
void main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1});
