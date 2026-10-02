/** One explicitly opted-in provider probe, using only synthetic history. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rearmSave, rearmConversation } from "../fixtures/rearm";
import { placementStep } from "../fixtures/object-placement";
import { checkProposal, restoreSave, type Proposal } from "../../app/living-dungeon/journey/engine";
import { vitality } from "../../app/living-dungeon/journey/combat";

function main() {
  const base=process.env.LIVING_LIVE_BASE, output=process.env.LIVING_LIVE_OUTPUT, cli=process.env.LIVING_VERCEL_CLI;
  if(process.env.LIVING_REAL_REARM!=="true" || !base || !output || !cli)throw Error("Explicit opt-in, candidate, output and Vercel CLI required.");
  const save=rearmSave();save.runId="rearm-probe-"+crypto.randomUUID();
  const before=restoreSave(save)!,dir=mkdtempSync(join(tmpdir(),"rearm-live-"));
  try {
    const payload=join(dir,"body.json"),headers=join(dir,"headers.txt");
    writeFileSync(payload,JSON.stringify({save,text:"rearm gary",requestId:crypto.randomUUID(),conversation:rearmConversation}));
    const started=Date.now();
    const raw=execFileSync(cli,["curl","/api/living-dungeon/journey","--deployment",base,"--scope","crypto-mickle","--","--silent","--show-error","--max-time","40","--request","POST","--header",`Origin: ${new URL(base).origin}`,"--header","Content-Type: application/json","--data-binary",`@${payload}`,"--dump-header",headers],{encoding:"utf8",timeout:50000,maxBuffer:2000000,stdio:["ignore","pipe","pipe"]});
    const h=readFileSync(headers,"utf8"),status=Number([...h.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
    const timing=h.match(/^server-timing:\s*(.+)$/im)?.[1]??"",providers=(timing.match(/provider_\d+;/g)??[]).length;
    const reply=JSON.parse(raw),record={base,save,text:"rearm gary",status,timing,providers,ms:Date.now()-started,reply};
    writeFileSync(output,JSON.stringify(record,null,2));
    assert.equal(status,200);assert.equal(reply.source,"ai");assert.equal(reply.proposal?.status,"ready");
    const p=reply.proposal as Proposal;assert.ok(checkProposal(before,p).ok,checkProposal(before,p).reason);
    assert.equal(p.risk,"safe");assert.ok(p.effects.some(e=>e.kind==="rearm"&&e.target==="gary"));
    const after=restoreSave(placementStep(save,p))!;
    assert.ok(!after.combat!.disarmed.includes("gary"));assert.equal(after.turn,before.turn+1);
    assert.deepEqual(after.combat!.health,before.combat!.health);
    assert.ok(after.things.find(t=>t.id==="gary")!.tags.includes("friendly"));
    assert.equal(vitality(after,"player").health,vitality(before,"player").health);
    console.log(`PASS: one real AI rearm request; ${providers || "unreported (budgeted at 2)"} provider calls; ${record.ms}ms.`);
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
try { main(); } catch(error) { console.error(error instanceof Error?error.message:error);process.exitCode=1; }
