/** Explicitly budgeted, isolated interpretation only. No action commits or player storage. */
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve as pathResolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {newCampaignSave} from '../../app/living-dungeon/journey/side-trip';
import {restoreSave,checkProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {effect,proposal} from '../fixtures/journey';
async function main(){
const audit=pathResolve('../audit/living-dungeon-ai-performance-2026-10-07');
const variant=process.env.LD_VARIANT,base=process.env.LD_BASE;
const budgetPath=join(audit,variant==='final'?'FINAL_PROMPT_VALIDATION_BUDGET.json':variant==='release'?'RELEASE_VALIDATION_BUDGET.json':'BUDGET.json');
if(process.env.LD_ALLOW_PAID!=='true'||!variant||!['baseline','candidate','small','release','final'].includes(variant)||!base)throw new Error('Explicit paid variant/base required.');
const url=new URL(base);if(url.protocol!=='https:'||url.origin!==base||!(url.hostname==='delveworn.app'||/^delveworn-[a-z0-9]+-crypto-mickle\.vercel\.app$/.test(url.hostname)))throw new Error('Unapproved host');
const cli=process.env.LD_VERCEL_CLI;
const ledger=()=>JSON.parse(readFileSync(budgetPath,'utf8'));
const put=(b:unknown)=>writeFileSync(budgetPath,JSON.stringify(b,null,2)+'\n');
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const cases=[
 {name:'creative',text:'Wrap the old cloak around the brass bell to quiet its ring. Keep the bell intact.',conversation:{selected:null,turns:[]}},
 {name:'queue-negation',text:"Take Gary's key, unlock Milo with it, and leave this room with Milo. Do not attack anyone.",conversation:{selected:null,turns:[]}},
 {name:'grounded-yes',text:'Yes.',conversation:{selected:'gary',turns:[]}},
 {name:'creative-new-save-cache',text:'Wrap the old cloak around the brass bell to quiet its ring. Keep the bell intact.',conversation:{selected:null,turns:[]}},
];
for(const [index,item] of cases.entries()){
 if((variant==='release'||variant==='final')&&item.name!=='queue-negation')continue;
 const b=ledger();if(b.status!=='reserved'||b.unknownAttempts||b.requests.length>=b.primaryRequestsLimit||b.requests.reduce((n:number,r:{reservedProviderAttempts:number})=>n+r.reservedProviderAttempts,0)+2>b.providerAttemptsLimit)throw new Error('Budget closed/exhausted/unknown');
 if(b.requests.some((r:{variant:string;name:string})=>r.variant===variant&&r.name===item.name))throw new Error('No manual repeated cell');
 const save:Save={...newCampaignSave(),runId:`perf-${variant}-${index}-synthetic`};
 if(item.name==='grounded-yes')save.entries=[{roll:0,proposal:proposal([effect({kind:'say',target:'player',text:'Gary, may I borrow your key and return it?'}),effect({kind:'say',target:'gary',text:'You may borrow my key if you promise to return it before leaving this room. Do you accept?'})],{understanding:'Ask Gary for a key loan with a return promise.'})}];
 const body={save,text:item.text,conversation:item.conversation,sequenceContinuation:false,requestId:`perf-${variant}-${index}-synthetic`};
 const world=restoreSave(save);if(!world)throw new Error('Invalid synthetic fixture');
 const raw=JSON.stringify(save),entry={variant,name:item.name,url:base,dispatchedAt:new Date().toISOString(),reservedProviderAttempts:2,observedProviderAttempts:null as number|null,status:'dispatching'};
 b.requests.push(entry);put(b);writeFileSync(join(audit,`${variant}-${item.name}-request.json`),JSON.stringify(body,null,2)+'\n');
 const started=performance.now();let status=0,totalMs=0,reply:unknown;const headers:Record<string,string>={};
 const temp=mkdtempSync(join(tmpdir(),'ld-perf-'));
 try{
  if(cli){
   const requestFile=join(temp,'request.json'),headerFile=join(temp,'headers'),outputFile=join(temp,'body');writeFileSync(requestFile,JSON.stringify(body));
   const summary=execFileSync(process.execPath,[cli,'curl','/api/living-dungeon/journey','--deployment',base,'--scope','crypto-mickle','--','--silent','--show-error','--max-time','35','--request','POST','--header',`Origin: ${base}`,'--header','Content-Type: application/json','--data-binary',`@${requestFile}`,'--dump-header',headerFile,'--output',outputFile,'--write-out','%{http_code} %{time_total}'],{encoding:'utf8',timeout:45000,stdio:['ignore','pipe','pipe']}).trim();
   const match=summary.match(/(\d{3})\s+([\d.]+)$/);if(!match)throw new Error('Missing HTTP status');status=Number(match[1]);totalMs=Number(match[2])*1000;
   for(const line of readFileSync(headerFile,'utf8').split(/\r?\n/)){const m=line.match(/^([\w-]+):\s*(.*)$/);if(m&&/^(server-timing|x-journey-[\w-]+|content-type)$/i.test(m[1]))headers[m[1].toLowerCase()]=m[2];}
   reply=JSON.parse(readFileSync(outputFile,'utf8'));
  }else{
   const response=await fetch(`${base}/api/living-dungeon/journey`,{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000),redirect:'error'});status=response.status;
   for(const [key,value]of response.headers)if(/^(server-timing|x-journey-[\w-]+|content-type)$/i.test(key))headers[key]=value;
   reply=await response.json();totalMs=performance.now()-started;
  }
  const n=headers['x-journey-provider-attempts'];if(!n||!/^\d+$/.test(n)||Number(n)>2)throw new Error('Unknown attempt count');
  entry.observedProviderAttempts=Number(n);entry.status='received';
  const data=reply as {source?:string;proposal?:Parameters<typeof checkProposal>[1];queuedActions?:string[]};
  const validation=data.proposal?checkProposal(world,data.proposal):null;
  const result={variant,name:item.name,status,totalMs:Math.round(totalMs),commandWallMs:Math.round(performance.now()-started),headers,reply,engineValidation:validation,saveUnchanged:JSON.stringify(save)===raw,saveHash:hash(save),meaning:'One isolated descriptive probe, not p95. CLI totalMs is HTTP transport only. Proposal not executed. Semantic acceptance requires separate review.'};
  writeFileSync(join(audit,`${variant}-${item.name}-result.json`),JSON.stringify(result,null,2)+'\n');put(b);
  console.log(JSON.stringify({variant,name:item.name,status,totalMs:result.totalMs,attempts:entry.observedProviderAttempts,input:headers['x-journey-input-tokens'],cached:headers['x-journey-cached-input-tokens'],source:data.source,ready:data.proposal?.status,valid:validation?.ok}));
  if(status!==200||data.source!=='ai'||!data.proposal){b.status='stopped-provider';put(b);throw new Error('Provider/systemic failure; no retry');}
 }catch(error){
  if(entry.status==='dispatching'){entry.status='unknown';b.unknownAttempts++;b.status='stopped-unknown';put(b);}
  throw new Error(error instanceof Error?error.message:'Probe failed');
 }finally{rmSync(temp,{recursive:true,force:true});}
}

}
void main().catch(error=>{console.error(error instanceof Error?error.message:"Probe failed");process.exitCode=1;});
