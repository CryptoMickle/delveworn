/** Two explicitly opted-in provider probes; synthetic history, no voice calls. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { doorTravelSave } from "../fixtures/door-travel";
import { placementStep } from "../fixtures/object-placement";
import { checkProposal, restoreSave, type Proposal } from "../../app/living-dungeon/journey/engine";
import {effect,proposal} from "../fixtures/journey";

function main() {
  const base=process.env.LIVING_LIVE_BASE, output=process.env.LIVING_LIVE_OUTPUT, cli=process.env.LIVING_VERCEL_CLI;
  if(process.env.LIVING_REAL_DEPARTURE!=="true" || !base || !output || !cli)throw Error("Explicit opt-in, candidate, output and Vercel CLI required.");
  let save=doorTravelSave();save.runId="departure-probe-"+crypto.randomUUID();
  const initial=restoreSave(save)!,dir=mkdtempSync(join(tmpdir(),"departure-live-"));
  const records:unknown[]=[];let totalProviders=0;
  try {
    for(const [index,text]of ["open and enter alcove","Open the hatch and return to Kevin."].entries()) {
      assert.ok(totalProviders<=2,"Keep the four-provider-call budget before starting the second request.");
      if(index===1) {
        save=placementStep(save,proposal([effect({kind:"tag",target:"alcove-return",tag:"open",enabled:false})]));
        save=placementStep(save,proposal([effect({kind:"move",target:"supply-key",place:"table"})]));
      }
      const before=restoreSave(save)!,payload=join(dir,"body.json"),headers=join(dir,"headers.txt");
      writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID(),...(index===0?{conversation:{selected:null,turns:[{attempt:"open and enter alcove",question:"Opening the hatch and travelling must be separate actions. Shall I unlock the hatch first?",selected:null}]}}:{})}));
      const started=Date.now();
      const raw=execFileSync(cli,["curl","/api/living-dungeon/journey","--deployment",base,"--scope","crypto-mickle","--","--silent","--show-error","--max-time","40","--request","POST","--header",`Origin: ${new URL(base).origin}`,"--header","Content-Type: application/json","--data-binary",`@${payload}`,"--dump-header",headers],{encoding:"utf8",timeout:50000,maxBuffer:2000000,stdio:["ignore","pipe","pipe"]});
      const h=readFileSync(headers,"utf8"),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
      const timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??"",providers=(timing.match(/provider_\d+;/g)??[]).length;
      totalProviders+=providers||2;
      const reply=JSON.parse(raw),record={base,save,text,status,timing,providers,ms:Date.now()-started,reply};
      records.push(record);writeFileSync(output,JSON.stringify(records,null,2));
      assert.equal(status,200);assert.equal(reply.source,"ai");assert.equal(reply.proposal?.status,"ready");
      const p=reply.proposal as Proposal,checked=checkProposal(before,p);assert.ok(checked.ok,checked.reason);
      assert.equal(p.risk,"safe");assert.ok(p.effects.some(e=>e.kind==="tag"&&e.target===(index===0?"supply-hatch":"alcove-return")&&e.tag==="open"&&e.enabled));
      assert.equal(p.effects.at(-1)?.kind,"travel");assert.equal(p.effects.at(-1)?.target,index===0?"5":"1");
      save=placementStep(save,p);const after=restoreSave(save)!;
      assert.equal(after.room,index===0?5:1);assert.equal(after.turn,before.turn+2);
      assert.ok(after.things.find(t=>t.id==="supply-hatch")!.tags.includes("open"));
      assert.deepEqual(after.combat,initial.combat);assert.deepEqual(after.agreements,initial.agreements);
      assert.equal(after.things.find(t=>t.id==="supply-key")!.place,index===0?"player":"table");
      if(index===1)assert.equal(after.things.find(t=>t.id==="supply-key")!.room,5);
      console.log(`PASS: ${text} ${providers||"unreported (budgeted at 2)"} provider calls; ${record.ms}ms.`);
    }
    assert.ok(totalProviders<=4);
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
try { main(); } catch(error) { console.error(error instanceof Error?error.message:error);process.exitCode=1; }
