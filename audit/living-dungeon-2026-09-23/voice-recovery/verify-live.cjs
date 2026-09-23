// Run from frontend: node --import tsx ../audit/living-dungeon-2026-09-23/voice-recovery/verify-live.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {restoreSave, checkProposal, resolve, validProposal} = require('../../../frontend/app/living-dungeon/journey/engine');
const {passageFacts, hasUnsupportedPassageClaim} = require('../../../frontend/app/living-dungeon/journey/dialogue');
const read = file => JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));
const checks = [];
for (const name of ['prior-assurance', 'ask-to-open']) {
  const input = read(`live-inputs/${name}.json`), reply = read(`live-${name}.json`);
  const world = restoreSave(input.save), original = JSON.stringify(world);
  assert.ok(world); assert.equal(world.turn,64); assert.equal(world.alert,5);
  assert.equal(reply.source,'ai'); assert.ok(validProposal(reply.proposal));
  assert.equal(reply.proposal.status,'ready');
  assert.equal(reply.runId,world.runId); assert.equal(reply.revision,world.turn);
  const plan = reply.proposal, checked = checkProposal(world,plan);
  assert.equal(checked.ok,true,checked.reason);
  assert.equal(hasUnsupportedPassageClaim(world,plan),false);
  const success = resolve(world,plan,0), failure = resolve(world,plan,99);
  assert.equal(JSON.stringify(world),original);
  if (name === 'ask-to-open') {
    assert.equal(passageFacts(success.world).open,true);
    assert.equal(passageFacts(success.world).willing,true);
    assert.equal(passageFacts(failure.world).open,false);
    assert.equal(passageFacts(failure.world).willing,false);
    assert.equal(success.world.room,2,'Opening does not auto-travel');
  }
  const replay = restoreSave({...input.save,entries:[...input.save.entries,{proposal:plan,roll:0}]});
  assert.deepEqual(replay,success.world);
  checks.push({name,source:reply.source,turn:world.turn,suspicion:world.alert,before:passageFacts(world),chance:checked.chance,
    understanding:plan.understanding,assumption:plan.assumption,reason:plan.reason,dialogue:plan.effects.filter(e=>e.kind==='say').map(e=>({speaker:e.target,text:e.text})),
    success:passageFacts(success.world),failure:passageFacts(failure.world),savedReplayMatches:true});
}
fs.writeFileSync(path.join(__dirname,'live-verification.json'),JSON.stringify(checks,null,2)+'\n');
console.log(JSON.stringify(checks,null,2));
