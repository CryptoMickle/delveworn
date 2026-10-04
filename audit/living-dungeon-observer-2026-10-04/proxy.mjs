import http from 'node:http';
import fs from 'node:fs';
const base='https://delveworn-9jzkq6kjn-crypto-mickle.vercel.app';
const dir='/tmp/living-dungeon-observer-2026-10-04';
const ledger='/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/audit/living-dungeon-flow-2026-10-04/PAID_CHECK_BUDGET.json';
let count=0;
http.createServer(async(req,res)=>{
 let record;
 try{
  const path=req.url;
  if(/^\/api\/living-dungeon\/(speak|transcribe)/.test(path)){res.writeHead(503,{'content-type':'application/json'});res.end(JSON.stringify({message:'Observer text-only session: audio transport not exercised.'}));return;}
  const parts=[];for await(const c of req)parts.push(c);const body=Buffer.concat(parts);
  if(req.method==='POST'&&path==='/api/living-dungeon/journey'){
   const b=JSON.parse(fs.readFileSync(ledger,'utf8'));
   const used=b.records.filter(r=>r.category==='FL01-FL07').reduce((n,r)=>n+(r.primaryRequests||0),0);
   if(!b.known||count>=2||used>=10)throw Error('Observer request allowance reached or provider usage unknown.');
   ++count;const request=JSON.parse(body.toString());
   record={category:'FL01-FL07',id:`observer-${count}`,requestId:request.requestId,primaryRequests:1,providerAttempts:null,status:'started',evidence:`${dir}/${count}-response.json`};
   b.records.push(record);b.used.planningRequests++;b.known=false;fs.writeFileSync(ledger,JSON.stringify(b,null,2)+'\n');
   fs.writeFileSync(`${dir}/${count}-request.json`,JSON.stringify(request,null,2));
  }
  const start=Date.now();const headers={};
  for(const key of ['accept','content-type','rsc','next-router-state-tree','next-router-prefetch','next-url','range'])if(req.headers[key])headers[key]=req.headers[key];
  if(req.method==='POST')headers.origin=base;
  const response=await fetch(base+path,{method:req.method,headers,...(body.length?{body}:{}),redirect:'manual'});
  const bytes=Buffer.from(await response.arrayBuffer());
  if(record){
   const n=Number(response.headers.get('x-journey-provider-attempts'));const present=response.headers.has('x-journey-provider-attempts');
   fs.writeFileSync(`${dir}/${count}-response.json`,bytes);
   fs.writeFileSync(`${dir}/${count}-transport.json`,JSON.stringify({requestId:record.requestId,status:response.status,elapsedMs:Date.now()-start,providerAttempts:present?n:null,serverTiming:response.headers.get('server-timing')},null,2));
   const b=JSON.parse(fs.readFileSync(ledger,'utf8'));const entry=b.records.find(r=>r.requestId===record.requestId);
   if(present&&Number.isInteger(n)&&n>=0&&n<=2){entry.providerAttempts=n;entry.status='received';b.used.planningProviders+=n;b.known=true;}
   else entry.status='usage-unknown';
   fs.writeFileSync(ledger,JSON.stringify(b,null,2)+'\n');
   console.log('Observed request',count,'status',response.status,'provider attempts',present?n:'unknown');
  }
  const out={};for(const [key,value]of response.headers)if(!['content-encoding','content-length','transfer-encoding','connection','set-cookie'].includes(key))out[key]=key==='location'?value.replace(base,'http://127.0.0.1:3107'):value;
  res.writeHead(response.status,out);res.end(bytes);
 }catch(e){res.writeHead(503,{'content-type':'application/json'});res.end(JSON.stringify({message:String(e.message)}));console.error(String(e.message));}
}).listen(3107,'127.0.0.1',()=>console.log('Isolated observer origin ready at http://127.0.0.1:3107; two-request cap, no TTS/STT.'));
