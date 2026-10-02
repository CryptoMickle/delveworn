/** Two explicitly opted-in provider probes; synthetic history, no voice calls. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { operatorSave } from "../fixtures/npc-operation";
import { placementStep } from "../fixtures/object-placement";
import { checkProposal, restoreSave, type Proposal } from "../../app/living-dungeon/journey/engine";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";

function main() {
  const base=process.env.LIVING_LIVE_BASE, output=process.env.LIVING_LIVE_OUTPUT, cli=process.env.LIVING_VERCEL_CLI;
  if(process.env.LIVING_REAL_OPERATOR!=="true" || !base || !output || !cli)throw Error("Explicit opt-in, candidate, output and Vercel CLI required.");
  let save=operatorSave();save.runId="operator-probe-"+crypto.randomUUID();
  const initial=restoreSave(save)!,dir=mkdtempSync(join(tmpdir(),"operator-live-"));
  const records:unknown[]=[];let totalProviders=0;
  try {
    for(const [index,text]of ["Ask Gary to open the exit gate.","Ask Gary to close the exit gate."].entries()) {
      assert.ok(totalProviders<=2,"Keep the four-provider-call budget before starting the second request.");
      const before=restoreSave(save)!,payload=join(dir,"body.json"),headers=join(dir,"headers.txt");
      writeFileSync(payload,JSON.stringify({save,text,requestId:crypto.randomUUID()}));
      const started=Date.now();
      const raw=execFileSync(cli,["curl","/api/living-dungeon/journey","--deployment",base,"--scope","crypto-mickle","--","--silent","--show-error","--max-time","40","--request","POST","--header",`Origin: ${new URL(base).origin}`,"--header","Content-Type: application/json","--data-binary",`@${payload}`,"--dump-header",headers],{encoding:"utf8",timeout:50000,maxBuffer:2000000,stdio:["ignore","pipe","pipe"]});
      const h=readFileSync(headers,"utf8"),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
      const timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??"",providers=(timing.match(/provider_\d+;/g)??[]).length;
      totalProviders+=providers||2;
      const reply=JSON.parse(raw),record={base,save,text,status,timing,providers,ms:Date.now()-started,reply};
      records.push(record);writeFileSync(output,JSON.stringify(records,null,2));
      assert.equal(status,200);assert.equal(reply.source,"ai");assert.equal(reply.proposal?.status,"ready");
      const p=reply.proposal as Proposal,checked=checkProposal(before,p);assert.ok(checked.ok,checked.reason);
      assert.equal(p.risk,"safe");assert.ok(p.effects.some(e=>e.kind==="operate"&&e.name==="gary"&&e.target==="door"&&e.enabled===(index===0)));
      save=placementStep(save,p);const after=restoreSave(save)!;
      assert.equal(after.things.find(t=>t.id==="door")!.tags.includes("open"),index===0);
      assert.equal(after.turn,before.turn+1);assert.deepEqual(after.combat,initial.combat);assert.deepEqual(after.agreements,initial.agreements);
      assert.deepEqual(roomLayout(after).pointFor("player"),roomLayout(initial).pointFor("player"));
      assert.ok(floorDistance(roomLayout(after).pointFor("gary"),roomLayout(after).pointFor("door"))<=11.1);
      console.log(`PASS: ${text} ${providers||"unreported (budgeted at 2)"} provider calls; ${record.ms}ms.`);
    }
    assert.ok(totalProviders<=4);
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
try { main(); } catch(error) { console.error(error instanceof Error?error.message:error);process.exitCode=1; }
