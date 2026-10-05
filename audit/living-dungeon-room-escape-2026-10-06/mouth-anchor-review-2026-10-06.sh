#!/bin/sh
# Synthetic in-memory engine reproduction; no storage, AI, network or source edits.
cd /Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend || exit 1
node --import tsx <<'JS'
const assert=require('node:assert/strict');
const {discoveryJourney,discoverySceneSave}=require('./tests/fixtures/discovery.ts');
const {effect:e,proposal:p}=require('./tests/fixtures/journey.ts');
const {checkProposal,departureProposal,restoreSave}=require('./app/living-dungeon/journey/engine.ts');
const {discoveryActionProposal}=require('./app/living-dungeon/journey/discovery-rules.ts');
const run=discoveryJourney(discoverySceneSave('chest-open'));
run.take('undercroft-hammer');run.take('undercroft-line');run.go(0);run.take('rope');run.read('discovery-face');run.act('discovery-face','climb','',['undercroft-line']);run.go(14);
const w=run.world();
const attempts=[
 ['brace second inner anchor',p([e({kind:'brace',target:'face-return',materials:['rope']})])],
 ['operate second inner anchor',discoveryActionProposal(w,'face-return','climb','',['rope'])],
 ['detach original from wrong room',p([e({kind:'detach',target:'undercroft-line'})])],
 ['consume original from wrong room',p([e({kind:'consume',target:'undercroft-line'})])],
 ['damage original from wrong room',p([e({kind:'tag',target:'undercroft-line',tag:'broken',enabled:true})],{risk:'bold'})],
 ['open remote lip with actual carried hammer',discoveryActionProposal(w,'discovery-face','open','',['undercroft-hammer'])],
];
const checks=attempts.map(([name,plan])=>({name,...checkProposal(w,plan)}));assert.ok(checks.every(c=>!c.ok));assert.equal(checkProposal(w,departureProposal(w,0)).ok,true);
console.log(JSON.stringify({probe:'Supported mouth line cannot be removed remotely or duplicated at the inner fixture',room:w.room,checks:checks.map(c=>({name:c.name,ok:c.ok,reason:c.reason})),actualReturnReady:true}));
run.go(0);run.step(p([e({kind:'detach',target:'undercroft-line'})]));run.step(p([e({kind:'consume',target:'undercroft-line'})]));
assert.equal(checkProposal(run.world(),departureProposal(run.world(),14)).ok,false);
run.act('discovery-face','open','',['undercroft-hammer']);run.go(14);run.go(0);assert.deepEqual(restoreSave(run.save()),run.world());
console.log(JSON.stringify({probe:'Removing the real outside anchor closes re-entry; reopening the local lip with actual tool restores a truthful return',success:true,finalRoom:run.world().room,mouthNeedsLine:run.world().discovery.mouthNeedsLine}));
JS
