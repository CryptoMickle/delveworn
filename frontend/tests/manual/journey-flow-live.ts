/** Bounded FL01–FL07 interpretation checks. Explicit opt-in only; no TTS.
 * Independent synthetic checkpoints are labelled. Gary's three requests and
 * sword redemption continue actual AI results. No paid retries or rerolls.
 * Limits are shared with FL09 through PAID_CHECK_BUDGET.json, protected by a lock.
 */
import assert from 'node:assert/strict';
import { randomInt, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkProposal, resolve, restoreSave, travelProposal, type Proposal, type Save } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { stageRoomTurn } from '../../app/living-dungeon/journey/interaction-staging';
import { committedOutcomeLines } from '../../app/living-dungeon/journey/outcome-lines';
import { recordAttempt } from '../../app/living-dungeon/journey/attempt-memory';
import { hasUnresolvedPassageReply } from '../../app/living-dungeon/journey/dialogue';
import { itemOwner } from '../../app/living-dungeon/journey/item-agreements';
import { planIntegratedSave, type PlanCheckpoint } from '../fixtures/plan-integrated';
import { effect as e, proposal as p } from '../fixtures/journey';

type UsageRecord = { category:string; primaryRequests:number; providerAttempts:number|null; requestId:string; id:string; status:string; evidence:string; [key:string]:unknown };
type Budget = { known:boolean; limits:{planningRequests:number;planningProviders:number};used:{planningRequests:number;planningProviders:number;[key:string]:number};records:UsageRecord[];[key:string]:unknown };
const CATEGORY='FL01-FL07', MAX_REQUESTS=10, MAX_PROVIDERS=20;
function checkpoint(name:PlanCheckpoint):Save{return {...newCampaignSave(),runId:`flow-live-${name}-${randomUUID()}`,entries:structuredClone(planIntegratedSave(name).entries)};}
function main(){
 const base=process.env.LIVING_LIVE_BASE, output=process.env.LIVING_LIVE_OUTPUT, cli=process.env.LIVING_VERCEL_CLI, budgetPath=process.env.LIVING_LIVE_BUDGET;
 if(process.env.LIVING_REAL_FLOW!=='true'||!base||!output||!cli||!budgetPath)throw Error('Require LIVING_REAL_FLOW=true, isolated candidate URL, new output, existing Vercel CLI entry and shared budget path. No request was sent.');
 const selected=process.env.LIVING_FLOW_CASE;assert.ok(!selected||selected==='witness-passage','Only the explicit independent witness-passage follow-up is supported.');
 const url=new URL(base);
 assert.ok(url.protocol==='https:'&&url.hostname.endsWith('.vercel.app')&&url.hostname!=='delveworn.vercel.app'&&!url.username&&!url.password&&!url.search&&!url.hash&&['/',''].includes(url.pathname),'Use only the authorized isolated candidate URL.');
 assert.ok(existsSync(cli)&&existsSync(budgetPath)&&existsSync(dirname(output)),'Existing CLI, budget and output parent are required.');
 assert.equal(existsSync(output),false,'Never overwrite or repeat a paid evidence run.');
 const lock=`${budgetPath}.lock`,lockFd=openSync(lock,'wx');
 let budget:Budget,save=newCampaignSave(),startedRequests=0,providers=0,complete=false,failure:string|null=null,firstWrite=true;
 const records:Record<string,unknown>[]=[],dir=mkdtempSync(join(tmpdir(),'journey-flow-live-'));
 const world=()=>{const w=restoreSave(save);assert.ok(w);return w;};
 const saveBudget=()=>writeFileSync(budgetPath,JSON.stringify(budget,null,2)+'\n');
 const write=()=>{writeFileSync(output,JSON.stringify({base,selectedCheckpoint:selected??null,method:'Bounded synthetic interpretation checks. Independent checkpoints and direct supported steps are labelled; no human playtest or audible voice test.',limits:{requests:MAX_REQUESTS,providers:MAX_PROVIDERS,tts:0},startedRequests,providers:budget.known?providers:null,observedProviders:providers,providerCountKnown:budget.known,tts:0,complete,failure,records,final:save},null,2),{flag:firstWrite?'wx':'w'});firstWrite=false;};
 const apply=(proposal:Proposal,roll:number)=>{
  const before=world(),checked=checkProposal(before,proposal);assert.ok(checked.ok,checked.reason);
  const result=resolve(before,proposal,roll),stage=stageRoomTurn(before,proposal,result);
  save={...save,entries:[...save.entries,{proposal,roll,scene:stage.positions}]};
  const after=world();assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),after);
  return {before,after,result,stage};
 };
 const direct=(id:string,proposal:Proposal)=>{
  const beforeSave=structuredClone(save),out=apply(proposal,0);
  records.push({id,provenance:'Direct supported synthetic setup/route step; controlled roll 0, not an AI result.',proposal,roll:0,beforeSave,afterSave:structuredClone(save),changes:out.result.changes});write();assert.equal(out.result.success,true,JSON.stringify(out.result.changes));return out;
 };
 const reset=(name:PlanCheckpoint)=>{save=checkpoint(name);assert.equal(world().campaign?.version,1);records.push({checkpoint:name,provenance:'Independent deterministic campaign checkpoint. Not reached by preceding AI checks.',save:structuredClone(save)});write();};
 const ask=(id:string,provenance:string,text:string)=>{
  assert.equal(budget.known,true,'Unknown usage prohibits more paid calls.');
  const pack=budget.records.filter(r=>r.category===CATEGORY),packRequests=pack.reduce((n,r)=>n+r.primaryRequests,0),packProviders=pack.reduce((n,r)=>n+(r.providerAttempts??MAX_PROVIDERS),0);
  assert.ok(packRequests<MAX_REQUESTS&&packProviders+2<=MAX_PROVIDERS,'FL01–FL07 allowance exhausted.');
  assert.ok(budget.used.planningRequests<Math.min(budget.limits.planningRequests,14)&&budget.used.planningProviders+2<=Math.min(budget.limits.planningProviders,28),'Shared plan allowance exhausted.');
  const beforeSave=structuredClone(save),before=world(),requestId=randomUUID(),payload=join(dir,'body.json'),headers=join(dir,'headers.txt');
  const request={save:beforeSave,text,requestId},record:Record<string,unknown>={id,provenance,request,outcome:'started'};
  const usage:UsageRecord={category:CATEGORY,id,requestId,primaryRequests:1,providerAttempts:null,status:'started',evidence:output};
  records.push(record);budget.records.push(usage);budget.used.planningRequests++;budget.known=false;startedRequests++;writeFileSync(payload,JSON.stringify(request));saveBudget();write();
  const started=Date.now();let raw:string;
  try{raw=execFileSync(process.execPath,[cli,'curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','50','--request','POST','--header',`Origin: ${url.origin}`,'--header','Content-Type: application/json','--data-binary',`@${payload}`,'--dump-header',headers],{encoding:'utf8',timeout:60_000,maxBuffer:2_000_000,stdio:['ignore','pipe','pipe']});}
  catch{Object.assign(record,{outcome:'transport-unknown',ms:Date.now()-started});usage.status='transport-unknown';saveBudget();write();throw Error('No confirmed response; provider usage remains unknown. Stop without retrying.');}
  const headerText=existsSync(headers)?readFileSync(headers,'utf8'):'';
  const status=Number([...headerText.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
  const attemptHeaders=[...headerText.matchAll(/^x-journey-provider-attempts:\s*(\d+)\s*$/gim)],count=attemptHeaders.length?Number(attemptHeaders.at(-1)![1]):NaN;
  const timing=[...headerText.matchAll(/^server-timing:\s*(.+)$/gim)].map(m=>m[1].trim()).join(', ');
  Object.assign(record,{status,timing,ms:Date.now()-started,rawResponse:raw});
  if(!Number.isInteger(count)||count<0||count>2){record.outcome='usage-unknown';usage.status='usage-unknown';saveBudget();write();throw Error('Missing or invalid explicit provider-attempt count; no additional paid request is allowed.');}
  providers+=count;budget.used.planningProviders+=count;budget.known=true;usage.providerAttempts=count;usage.status='received';Object.assign(record,{providers:count,outcome:'received'});saveBudget();write();
  const reply=JSON.parse(raw);record.reply=reply;delete record.rawResponse;write();
  assert.equal(status,200);assert.equal(reply.source,'ai');assert.equal(reply.requestId,requestId);assert.equal(reply.runId,before.runId);assert.equal(reply.revision,before.turn);
  assert.equal(reply.proposal?.status,'ready','Capture clarification/refusal as received. Do not spend another request forcing it through.');
  const proposal=reply.proposal as Proposal,checked=checkProposal(before,proposal);record.validation=checked;write();assert.ok(checked.ok,checked.reason);
  const roll=randomInt(100),out=apply(proposal,roll);
  Object.assign(record,{outcome:'resolved',roll,afterSave:structuredClone(save),execution:{success:out.result.success,changes:out.result.changes,finalLines:committedOutcomeLines(before,proposal,out.result),attempt:recordAttempt(beforeSave.entries.length,before,proposal,out.result),turnBefore:before.turn,turnAfter:out.after.turn,beats:out.stage.beats.map((beat,index)=>({index,kind:beat.kind,target:beat.target,name:beat.name,text:beat.text}))}});write();
  assert.equal(out.result.success,true,'Actual roll interrupted the attempt. Preserve completed effects and stop; do not reroll or retry.');
  console.log(`${id}: ${count} providers; ${record.ms}ms; actual roll ${roll}.`);
  return {...out,proposal,record};
 };
 const witness=()=>{
  reset('archive-closed');
  const passage=ask('witness-passage','Independent Archive checkpoint. No permission is pre-granted.','Witness, I will not hurt anyone in this archive. Please open the way and let Milo and me pass peacefully.');
  assert.equal(passage.after.things.find(t=>t.id==='archive-door')!.tags.includes('open'),true);assert.equal(hasUnresolvedPassageReply(passage.before,passage.proposal),false);passage.record.verified={gateOpen:true,passageReplyNotUnresolved:true,semanticProseNeedsReview:true};write();
 };
 try{
  budget=JSON.parse(readFileSync(budgetPath,'utf8')) as Budget;assert.equal(budget.known,true,'Resolve previous unknown usage before any request.');
  for(const value of [budget.used.planningRequests,budget.used.planningProviders,budget.limits.planningRequests,budget.limits.planningProviders])assert.ok(Number.isInteger(value)&&value>=0);
  assert.ok(Array.isArray(budget.records));write();
  if(selected==='witness-passage'){witness();complete=true;write();console.log('Completed the single independent Witness follow-up. Original evidence remains unchanged.');return;}
  const conditions=ask('gary-conditions','Fresh synthetic campaign start. Asking for terms is not accepting them.','Gary, what would you need from me to lend me the iron key and let Milo and me pass? I am asking about your terms, not accepting a deal or taking anything yet.');
  assert.equal(conditions.after.garyPermission,false);assert.deepEqual(conditions.after.agreements,conditions.before.agreements);assert.equal(conditions.after.things.find(t=>t.id==='key')!.place,'gary');conditions.record.verified={termsOnly:true};write();
  const accepted=ask('gary-accepts','Continues the exact preceding AI reply and actual roll.','I accept the terms you just gave me. This is my agreement; leave the key with you and do not free Milo yet.');
  assert.equal(accepted.after.garyPermission,true);assert.equal(accepted.after.things.find(t=>t.id==='key')!.place,'gary');assert.ok(accepted.after.things.find(t=>t.id==='milo')!.tags.includes('bound'));accepted.record.verified={acceptedPermission:true,noPrematureTransfer:true};write();
  const carry=ask('gary-continuation','Continues the actual accepted deal, with no synthetic permission or favourable roll.','Now carry out that agreed loan: take the key with Gary’s permission, unlock Milo’s iron shackle, and return the key to Gary.');
  assert.equal(carry.after.things.find(t=>t.id==='milo')!.tags.includes('bound'),false);assert.equal(carry.after.things.find(t=>t.id==='key')!.place,'gary');carry.record.verified={miloFreed:true,keyReturned:true};write();
  reset('stores-before-repair');direct('controlled-hammer-loan',p([e({kind:'promise',target:'kevin',name:'return-item',materials:['hammer'],text:'I will return your hammer after repairing the ramp.'}),e({kind:'move',target:'hammer',place:'player'})],{risk:'uncertain'}));
  const repair=ask('kevin-repair','Independent Stores checkpoint with explicitly labelled controlled hammer loan.','Milo, hold the spare ramp boards steady while I repair the loading ramp with Kevin’s borrowed hammer. Then hand the hammer back to Kevin.');
  assert.equal(repair.after.things.find(t=>t.id==='stores-door')!.tags.includes('broken'),false);assert.equal(repair.after.things.find(t=>t.id==='hammer')!.place,'kevin');repair.record.verified={repairedRamp:true,hammerReturned:true};write();
  witness();
  reset('echo');const hammer=structuredClone(world().things.find(t=>t.id==='hammer'));
  const pledge=ask('sword-pledge','Independent Chairman checkpoint with owned hammer. Actual AI result is used for the return.','Hold my sword as security and let me go below. Return my sword when I come back from below. This is a temporary pledge, not a gift, and I am keeping my own hammer.');
  assert.equal(pledge.after.swordCustody?.owner,'player');assert.equal(pledge.after.swordCustody?.holder,'echo');assert.equal(pledge.after.swordCustody?.pledge?.requiresThud,false);assert.deepEqual(pledge.after.things.find(t=>t.id==='hammer'),hammer);assert.equal(itemOwner(pledge.after,'hammer'), 'player');pledge.record.verified={temporaryPledge:true,hammerRetained:true};write();
  direct('actual-descent-after-pledge',travelProposal(world(),7));direct('actual-return-after-descent',travelProposal(world(),3));
  const reclaim=ask('sword-reclaim','Continues actual pledged save plus two labelled canonical travel steps. No custody state edits.','I have come back from below. Please return the sword you are holding for me under our agreement.');
  assert.equal(reclaim.after.swordCustody?.holder,'player');assert.equal(reclaim.after.swordCustody?.pledge?.status,'returned');reclaim.record.verified={sameSwordReturned:true};complete=true;write();
  console.log(`Completed seven checks: ${startedRequests} primary requests, ${providers} provider attempts, 0 TTS. Semantic replies still require review.`);
 }catch(error){failure=error instanceof Error?error.message:'Bounded check stopped.';if(budget!){write();}throw error;}
 finally{closeSync(lockFd);rmSync(lock,{force:true});rmSync(dir,{recursive:true,force:true});}
}
try{main();}catch(error){console.error(error instanceof Error?error.message:error);process.exitCode=1;}
