/** One prebudgeted real HTTP rule probe. Does not execute any proposal. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {newCampaignSave} from '../../frontend/app/living-dungeon/journey/side-trip';
import {restoreSave,checkProposal} from '../../frontend/app/living-dungeon/journey/engine';
async function main(){
 if(process.env.LD_ALLOW_RULE_PROBE!=='true')throw new Error('Explicit rules probe required');
 const audit=resolve('../audit/living-dungeon-ai-performance-2026-10-07'),path=resolve(audit,'FINAL_PROMPT_VALIDATION_BUDGET.json');
 const b=JSON.parse(readFileSync(path,'utf8'));
 if(b.status!=='reserved'||b.unknownAttempts||b.rulesProbes.length>=b.rulesRequestsLimit||b.requests.some((r:{status:string})=>r.status!=='received'))throw new Error('Closed, unknown or incomplete ledger');
 const used=b.requests.reduce((n:number,r:{observedProviderAttempts:number})=>n+r.observedProviderAttempts,0);
 if(used+2>b.providerAttemptsLimit)throw new Error('Attempt reservation exceeds cap');
 const entry={name:'public-exact-pickup',url:'https://delveworn.app',dispatchedAt:new Date().toISOString(),reservedProviderAttempts:2,observedProviderAttempts:null as number|null,status:'dispatching'};
 b.rulesProbes.push(entry);const put=()=>writeFileSync(path,JSON.stringify(b,null,2)+'\n');put();
 const save={...newCampaignSave(),runId:'perf-public-rules-synthetic'},raw=JSON.stringify(save),world=restoreSave(save)!;
 const body={save,text:'Pick up the brass bell.',conversation:{selected:null,turns:[]},sequenceContinuation:false,requestId:'perf-public-rules-synthetic'};
 writeFileSync(resolve(audit,'public-rules-request.json'),JSON.stringify(body,null,2)+'\n');
 const started=performance.now();
 try{
  const response=await fetch('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000),redirect:'error'});
  const reply=await response.json(),headers:Record<string,string>={};
  for(const[key,value]of response.headers)if(/^(server-timing|x-journey-[\w-]+|content-type)$/i.test(key))headers[key]=value;
  const attempts=headers['x-journey-provider-attempts'];if(!attempts||!/^\d+$/.test(attempts)||Number(attempts)>2)throw new Error('Unknown attempt count');
  entry.observedProviderAttempts=Number(attempts);entry.status='received';put();
  const result={status:response.status,totalMs:Math.round(performance.now()-started),headers,reply,engineValidation:reply.proposal?checkProposal(world,reply.proposal):null,saveUnchanged:raw===JSON.stringify(save),saveHash:createHash('sha256').update(raw).digest('hex'),proposalExecuted:false};
  writeFileSync(resolve(audit,'public-rules-result.json'),JSON.stringify(result,null,2)+'\n');
  if(response.status!==200||reply.source!=='rules'||Number(attempts)!==0||!result.engineValidation?.ok){b.status='stopped-rules';put();throw new Error('Unexpected rule path; no further probes');}
  b.status='closed-complete';b.observedProviderAttemptsTotal=used;b.speechRequestsUsed=0;b.transcriptionRequestsUsed=0;put();
  console.log(JSON.stringify({status:response.status,httpMs:result.totalMs,source:reply.source,providerAttempts:Number(attempts),engineValid:result.engineValidation.ok,saveUnchanged:result.saveUnchanged}));
 }catch(error){
  if(entry.status==='dispatching'){entry.status='unknown';b.unknownAttempts++;b.status='stopped-unknown';put();}
  throw error;
 }
}
void main().catch(error=>{console.error(error instanceof Error?error.message:'Rule probe failed');process.exitCode=1;});
