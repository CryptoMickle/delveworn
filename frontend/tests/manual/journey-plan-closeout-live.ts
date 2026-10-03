/** Three isolated checks of new interpretation contracts; at most six provider calls, no TTS. */
import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import captured from '../fixtures/milo-collaboration-live.json';
import {planIntegratedSave} from '../fixtures/plan-integrated';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {newOpeningSave} from '../../app/living-dungeon/journey/side-trip';
import {checkProposal,resolve,restoreSave,type Proposal,type Save} from '../../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../../app/living-dungeon/journey/interaction-staging';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../../app/living-dungeon/journey/navigation';
function main(){
 const base=process.env.LIVING_LIVE_BASE,output=process.env.LIVING_LIVE_OUTPUT,cli=process.env.LIVING_VERCEL_CLI;
 if(process.env.LIVING_REAL_PLAN_CLOSEOUT!=='true'||!base||!output||!cli)throw Error('Explicit opt-in, isolated candidate, output and CLI required.');
 if(existsSync(output))throw Error('Evidence output exists; do not repeat paid checks.');
 let save=newOpeningSave(),providers=0,startedRequests=0,providerCountKnown=true,complete=false,failure:string|null=null,failureKind:string|null=null;save.runId='plan-closeout-'+crypto.randomUUID();
 const records:Record<string,unknown>[]=[],dir=mkdtempSync(join(tmpdir(),'plan-closeout-'));
 const write=()=>writeFileSync(output,JSON.stringify({base,startedRequests,providers:providerCountKnown?providers:null,observedProviders:providers,providerCountKnown,complete,failure,failureKind:failure?failureKind:null,tts:0,records,final:save},null,2));
 const ask=(text:string)=>{
  assert.ok(providerCountKnown&&startedRequests<3&&providers<=4,'Stop before another request if usage is unknown or the six-call allowance could be exceeded.');
  failureKind='interpretation-contract';
  const before=structuredClone(save),payload=join(dir,'body.json'),headers=join(dir,'headers.txt'),requestId=crypto.randomUUID();
  const record:Record<string,unknown>={save:before,text,requestId,outcome:'started'};records.push(record);
  writeFileSync(payload,JSON.stringify({save,text,requestId}));startedRequests++;write();
  const started=Date.now();let raw:string;
  try {
   // The configured Vercel CLI is its Node entry file; executable permissions
   // and a second Node installation are not assumed.
   raw=execFileSync(process.execPath,[cli,'curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','50','--request','POST','--header',`Origin: ${new URL(base).origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:60000,maxBuffer:2000000,stdio:['ignore','pipe','pipe']});
  } catch {
   failureKind='provider-usage-unknown';providerCountKnown=false;record.outcome='transport-unknown';record.ms=Date.now()-started;write();
   throw Error('The request ended without a confirmed response. Provider usage is unknown; stop without retrying.');
  }
  let h:string;
  try { h=readFileSync(headers,'utf8'); }
  catch {failureKind='provider-usage-unknown';providerCountKnown=false;record.outcome='usage-unknown';record.rawResponse=raw;write();throw Error('Response headers are missing. Provider usage is unknown; stop without retrying.');}
  const status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]),timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??'',count=(timing.match(/provider_\d+;/g)??[]).length;
  Object.assign(record,{status,timing,ms:Date.now()-started,rawResponse:raw});
  if(count<1||count>2){failureKind='provider-usage-unknown';providerCountKnown=false;record.outcome='usage-unknown';record.providers=null;write();throw Error('Expected one or two provider timing entries; usage is ambiguous. Stop without retrying.');}
  providers+=count;record.providers=count;record.outcome='received';write();
  const reply=JSON.parse(raw);record.reply=reply;delete record.rawResponse;write();
  assert.equal(status,200);assert.equal(reply.source,'ai');assert.equal(reply.proposal?.status,'ready',JSON.stringify(reply));assert.ok(providers<=6);
  const world=restoreSave(save)!,plan=reply.proposal as Proposal,checked=checkProposal(world,plan);assert.ok(checked.ok,checked.reason);
  const roll=randomInt(100),result=resolve(world,plan,roll),stage=stageRoomTurn(world,plan,result);
  save={...save,entries:[...save.entries,{proposal:plan,roll,scene:stage.positions}]};
  record.roll=roll;record.outcome='resolved';record.afterSave=save;
  record.execution={success:result.success,changes:result.changes,turnBefore:world.turn,turnAfter:result.world.turn,
   swordSheathed:!!result.world.swordSheathed,company:result.world.company??null,thudHome:result.world.thudHome??null,
   beats:stage.beats.map((beat,index)=>({index,kind:beat.kind,target:beat.target,name:beat.name,text:beat.text,point:beat.point,
    ...(beat.frame?{swordSheathed:!!beat.frame.swordSheathed,company:beat.frame.company??null,
     milo:roomLayout(beat.frame).pointFor('milo'),player:roomLayout(beat.frame).pointFor('player')}:{}),
   })),
  };write();
  if(!result.success){
   const riskFailure=result.segments?.some(segment=>!segment.result.success)??true;
   failureKind=riskFailure?'in-game-risk':'execution-interruption';record.outcome=failureKind;write();
   throw Error(riskFailure?'The actual random roll caused an in-game failure. Any completed steps and physical evidence are recorded; this is not an AI translation defect. Stop without rerolling.':'The valid interpretation was interrupted during execution. Completed steps and the real stop reason are recorded. Stop without retrying.');
  }
  failureKind='execution-evidence';console.log(`Request ${startedRequests}: ${count} provider calls; ${Date.now()-started}ms.`);return {plan,result,stage,record};
 };
 try{
  save=structuredClone(captured[0].request.save) as unknown as Save;save.runId='closeout-milo-'+crypto.randomUUID();
  const first=ask('Milo, give me a hand mending the ramp. You steady the spare boards while I use Kevin’s hammer.');
  assert.ok(first.plan.effects.some(e=>e.kind==='assist-repair'&&e.target==='stores-door'));
  const support=first.stage.beats.findIndex(beat=>beat.target==='milo'&&beat.text.startsWith('Milo steadies'));
  const repaired=first.stage.beats.findIndex(beat=>beat.target==='stores-door'&&beat.condition?.tag==='broken'&&beat.condition.enabled===false);
  assert.ok(support>=0&&repaired>support,'Milo must visibly support the part before the actual repair completes.');
  first.record.verified={miloSupportBeat:support,repairCompleteBeat:repaired};write();
  save=structuredClone(captured[1].request.save) as unknown as Save;save.runId='closeout-sword-'+crypto.randomUUID();
  const second=ask('I slide my sword back into its scabbard. Keep Milo beside me while I speak to the Witness: "I want a peaceful way through."');
  assert.ok(second.plan.effects.some(e=>e.kind==='sword'&&e.name==='sheathe'));
  assert.ok(second.plan.effects.some(e=>e.kind==='help'&&e.name==='alongside'));
  const afterSecond=restoreSave(save)!;assert.equal(afterSecond.swordSheathed,true);assert.equal(afterSecond.company?.beforeInteraction,true);
  const speech=second.stage.beats.findIndex(beat=>beat.kind==='speech'&&beat.target==='witness'),frame=second.stage.beats[speech]?.frame;
  assert.ok(frame,'The actual conversation must have a visible frame.');assert.equal(frame.swordSheathed,true);assert.equal(frame.company?.beforeInteraction,true);
  const distance=floorDistance(roomLayout(frame).pointFor('milo'),roomLayout(frame).pointFor('player'));
  assert.ok(distance<=12.1,'Milo must be alongside before the conversation, not only after it.');
  second.record.verified={swordSheathed:true,alongside:true,witnessSpeechBeat:speech,miloDistanceAtSpeech:distance};write();
  save=planIntegratedSave('thud-home');save={...save,entries:save.entries.slice(0,-1),runId:'closeout-thud-'+crypto.randomUUID()};
  const third=ask('Thud, that emergency passage is open now. You are free to head home if you want.');
  assert.ok(third.plan.effects.some(e=>e.kind==='help'&&e.target==='thud'&&e.name==='home'));
  const final=restoreSave(save)!;assert.equal(final.thudHome?.route,'emergency');assert.equal(final.won,false);
  const departed=third.stage.beats.findIndex(beat=>beat.kind==='approach'&&beat.target==='thud'),safe=third.stage.beats.findIndex(beat=>beat.name==='Thud is safe');
  assert.ok(departed>=0&&safe>departed,'Thud must visibly reach the checked exit before being recorded safe.');
  third.record.verified={route:final.thudHome!.route,departureBeat:departed,safeAtSurfaceBeat:safe};
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),final);complete=true;write();
  console.log(`PASS: ${startedRequests} primary requests, ${providers} provider calls, no TTS. Milo assistance, sword stance/company and Thud departure checked; actual random rolls recorded.`);
 }catch(error){failure=error instanceof Error?error.message:'The synthetic test failed.';write();throw error;}
 finally{rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
