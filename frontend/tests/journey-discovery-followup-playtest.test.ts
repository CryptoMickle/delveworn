import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { checkProposal, resolve, restoreSave, departureProposal, travelProposal, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { discoveryActionProposal, discoveryReturnProposal } from '../app/living-dungeon/journey/discovery-rules';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { roomLayout } from '../app/living-dungeon/journey/scene-layout';
import { combatProposal, opponents } from '../app/living-dungeon/journey/combat';
import { companyProposal } from '../app/living-dungeon/journey/milo-company';
import { waitHereProposal } from '../app/living-dungeon/journey/milo-wait';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { handleJourney, journeyAiInternals } from '../app/living-dungeon/journey/ai.server';
import { wireFields } from '../app/living-dungeon/journey/provider-wire';
import { strandedRiverSave } from './fixtures/room-escape';
import { effect as e, proposal as p } from './fixtures/journey';
import { discoveryJourney, discoverySceneSave } from './fixtures/discovery';

// Extra synthetic stories beyond the all-room escape audit. Every mutation is
// an engine-checked recorded action; rolls are controlled and providers unused.
const object = (run: ReturnType<typeof discoveryJourney>, id: string) => run.world().things.find(t => t.id === id)!;
function fail(save: Save, proposal: Proposal) {
  const before = restoreSave(save)!;
  assert.ok(checkProposal(before, proposal).ok, checkProposal(before, proposal).reason);
  const result = resolve(before, proposal, 99);
  assert.equal(result.success, false, 'The controlled high draw must fail this risky attempt.');
  const scene = stageRoomTurn(before, proposal, result).positions;
  const next = { ...save, entries: [...save.entries, { proposal, roll: 99, scene }] };
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))), { ...result.world, actors: structuredClone(scene) });
  return discoveryJourney(next);
}
function explorer() {
  const run = discoveryJourney(discoverySceneSave('chest-open'));
  run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
  return run;
}
function rescuedExplorer() {
  const run = explorer();
  run.step(p([e({kind:'unshackle',target:'milo',materials:['undercroft-hammer']})], {risk:'bold'}));
  run.step(companyProposal('follow'));
  return run;
}
function mouth(run: ReturnType<typeof discoveryJourney>, method: 'open' | 'climb' = 'open') {
  run.read('discovery-face'); run.act('discovery-face',method,'',[method === 'open' ? 'undercroft-hammer' : 'undercroft-line']); run.go(14);
}
function court(run: ReturnType<typeof discoveryJourney>) {
  run.read('face-inscription'); run.act('hidden-court-door','open'); run.go(15);
}
function river(run: ReturnType<typeof discoveryJourney>) {
  run.act('discovery-wall','break','',['undercroft-hammer']);
  run.act('discovery-wall','descend','',['undercroft-line']); run.go(13);
}
const wait = p([e({kind:'wait',target:''})]);

test('one chest line can be reclaimed from the mouth, then support the wall without duplicating either anchor', () => {
  const run = explorer(); mouth(run,'climb'); court(run); run.go(14); run.go(0);
  run.step(p([e({kind:'detach',target:'undercroft-line'})]));
  assert.equal(object(run,'undercroft-line').place,'player');
  assert.equal(checkProposal(run.world(),departureProposal(run.world(),14)).ok,false);
  run.act('discovery-face','open','',['undercroft-hammer']);
  run.act('discovery-wall','break','',['undercroft-hammer']);
  run.act('discovery-wall','descend','',['undercroft-line']); run.go(13); run.go(0); run.go(14); run.go(15);
  assert.deepEqual(run.world().attachments.filter(a => a.material === 'undercroft-line'), [{material:'undercroft-line',target:'discovery-wall',mode:'brace'}]);
  assert.equal(object(run,'undercroft-line').room,0);
  assert.equal(run.world().discovery?.mouthNeedsLine,false);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))),run.world());
});

const woodenLever = p([e({kind:'craft',name:'Padded wooden lever',text:'Real rigid planks bound and padded with the old cloak to make a portable prying lever.',materials:['planks','cloth'],traits:['wooden','cloth','tool','portable'],place:'player'})],{risk:'uncertain'});

test('a genuinely constructed wooden lever opens the mouth and weak wall without borrowing the Keeper hammer', () => {
  const run = discoveryJourney(); run.step(woodenLever);
  const lever = run.world().things.find(t=>t.name==='Padded wooden lever')!;
  assert.ok(run.world().living?.functions[lever.id]?.includes('lever'));
  assert.equal(object(run,'planks'),undefined); assert.equal(object(run,'cloth'),undefined);
  run.read('discovery-face'); run.act('discovery-face','open','',[lever.id]); run.go(14); court(run); run.go(14); run.go(0);
  run.act('discovery-wall','break','',[lever.id]); run.act('discovery-wall','drop'); run.go(13); run.go(0); run.go(14); run.go(0);
  assert.equal(object(run,lever.id).place,'player');
  assert.equal(run.world().discovery?.wallNeedsLine,false); assert.equal(run.world().discovery?.mouthNeedsLine,false);
  assert.equal(run.world().things.some(t=>t.id==='undercroft-hammer'),false);
  assert.equal(run.world().things.filter(t=>t.id===lever.id).length,1);
});

test('a tool left with waiting Milo in the court stays unavailable upstairs and can be physically collected after returning', () => {
  const run = rescuedExplorer(); mouth(run); court(run);
  run.step(p([e({kind:'move',target:'undercroft-hammer',place:'milo'})])); run.step(waitHereProposal());
  const point = structuredClone(run.world().miloWaiting!.point);
  run.go(14); run.go(0);
  const wall = discoveryActionProposal(run.world(),'discovery-wall','break','',['undercroft-hammer']);
  assert.equal(checkProposal(run.world(),wall).ok,false);
  assert.equal(object(run,'undercroft-hammer').room,15); assert.equal(object(run,'undercroft-hammer').place,'milo');
  run.go(14); run.go(15); run.take('undercroft-hammer');
  assert.equal(object(run,'undercroft-hammer').place,'player'); assert.deepEqual(run.world().miloWaiting?.point,point);
  run.step(companyProposal('follow')); run.go(14); run.go(0);
  assert.equal(object(run,'milo').room,'party'); assert.equal(run.world().miloWaiting,undefined);
  assert.equal(run.world().things.filter(t=>t.id==='undercroft-hammer').length,1);
});

test('a guest crown can be left in the actual court, collected on a later visit, and cannot award a second role', () => {
  const run = discoveryJourney(discoverySceneSave('queen'));
  run.step(p([e({kind:'move',target:'court-crown',place:'table'})]));
  assert.equal(object(run,'court-crown').room,15); assert.equal(object(run,'court-crown').place,'table');
  run.go(14); run.go(0); assert.equal(object(run,'court-crown').room,15);
  run.go(14); run.go(15); run.take('court-crown');
  assert.equal(object(run,'court-crown').place,'player'); assert.equal(run.world().discovery?.crown,'queen');
  assert.equal(checkProposal(run.world(),discoveryActionProposal(run.world(),'court-crown','claim','king')).ok,false);
  assert.equal(run.world().things.filter(t=>t.id==='court-crown').length,1);
});

test('after a refused charter pledge, actual ordinary persuasion can earn cooperation without fabricating a second crown', () => {
  let run = discoveryJourney(discoverySceneSave('court')); run.read('court-charter');
  run = fail(run.save(),discoveryActionProposal(run.world(),'court-charter','pledge','I will protect the guests and welcome travellers.'));
  assert.equal(run.world().discovery?.royalConsent,false);
  run.step(p([e({kind:'say',target:'player',text:'I can welcome lost travellers and keep this passage clear. Will you let me serve as your guest queen?'}),e({kind:'tag',target:'court-queen',tag:'friendly',enabled:true}),e({kind:'say',target:'court-queen',text:'You offer service, not ownership. I will support that guest role.'})],{risk:'uncertain'}));
  run.act('court-crown','claim','queen');
  assert.equal(run.world().discovery?.crown,'queen'); assert.equal(object(run,'court-crown').place,'player');
  run.go(14); run.go(0); run.go(14); run.go(15);
  assert.equal(object(run,'court-queen').tags.includes('friendly'),true);
});

test('a stolen crown remains physical property through retreat and a later checked court agreement', () => {
  const run = discoveryJourney(discoverySceneSave('court')); run.act('court-crown','take');
  assert.equal(run.world().discovery?.crown,null); assert.ok(opponents(run.world()).length);
  run.step(combatProposal('retreat')); run.go(14); run.go(0); run.go(14); run.go(15);
  run.read('court-charter'); run.act('court-charter','pledge','I will return as a responsible guest and protect the travellers.');
  run.act('court-crown','claim','king');
  assert.equal(run.world().discovery?.crown,'king'); assert.equal(object(run,'court-crown').place,'player');
  assert.equal(run.world().things.filter(t=>t.id==='court-crown').length,1);
});

test('original cheese can distract the crocodiles while saved local fruit settles the actual bank animal', () => {
  const run = explorer(); river(run); run.take('safari-bait');
  run.act('safari-crocodile','distract','',['cheese']);
  assert.equal(object(run,'cheese'),undefined); assert.ok(object(run,'safari-bait'));
  run.act('safari-river','cross'); assert.equal(run.world().discovery?.riverSide,'bank');
  run.act('safari-wildebeest','settle','',['safari-bait']);
  assert.equal(object(run,'safari-bait'),undefined); assert.equal(run.world().discovery?.crocodilesDistracted,false);
  run.act('safari-wildebeest','ride');
  assert.deepEqual(roomLayout(run.world()).pointFor('player'),roomLayout(run.world()).pointFor('safari-wildebeest'));
  run.act('safari-wildebeest','dismount'); run.act('safari-river','return'); run.go(0);
  assert.equal(run.world().discovery?.riding,false);
});

test('food spent on an expired distraction does not permit a late unsupported crossing, but real boards provide a changed plan', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  run.act('safari-crocodile','distract','',['safari-bait']); run.step(wait); run.step(wait);
  assert.equal(run.world().discovery?.crocodilesDistracted,false);
  assert.equal(checkProposal(run.world(),discoveryActionProposal(run.world(),'safari-river','cross')).ok,false);
  assert.equal(object(run,'safari-bait'),undefined);
  run.act('safari-river','cross','',['safari-boards']);
  assert.equal(object(run,'safari-boards').room,13); assert.ok(run.world().attachments.some(a=>a.material==='safari-boards'&&a.target==='safari-river'));
  run.act('safari-river','return'); run.act('safari-river','cross'); run.act('safari-river','return'); run.go(0);
});

test('a failed non-local food distraction preserves its real food for a later different animal approach', () => {
  let run = explorer(); river(run); run.take('safari-rope');
  run = fail(run.save(),discoveryActionProposal(run.world(),'safari-crocodile','distract','',['cheese']));
  assert.equal(object(run,'cheese').place,'player'); assert.equal(run.world().discovery?.crocodilesDistracted,false);
  run.act('safari-river','cross','',['safari-rope']); run.act('safari-wildebeest','settle','',['cheese']);
  assert.equal(object(run,'cheese'),undefined); assert.equal(run.world().discovery?.wildebeestSettled,true);
  run.act('safari-wildebeest','ride'); run.act('safari-wildebeest','dismount'); run.act('safari-river','return'); run.go(0);
});

test('a waiting companion holding food on the opposite bank cannot transfer it through water, then can rejoin after a real crossing', () => {
  const run = rescuedExplorer(); river(run); run.take('safari-rope');
  run.act('safari-river','cross','',['safari-rope']);
  run.step(p([e({kind:'move',target:'cheese',place:'milo'})])); run.step(waitHereProposal());
  const point=structuredClone(run.world().miloWaiting!.point);
  run.act('safari-river','return');
  assert.equal(run.world().discovery?.riverSide,'ledge'); assert.deepEqual(run.world().miloWaiting?.point,point);
  const remoteTake=p([e({kind:'move',target:'cheese',place:'player'})]);
  assert.equal(checkProposal(run.world(),remoteTake).ok,false);
  assert.equal(object(run,'cheese').place,'milo'); assert.equal(object(run,'cheese').room,13);
  run.act('safari-river','cross'); run.take('cheese'); run.step(companyProposal('follow'));
  assert.equal(object(run,'cheese').room,'party'); assert.equal(object(run,'milo').room,'party');
  run.act('safari-river','return'); run.go(0);
});

test('the actual borrowed Keeper hammer can be returned after exploring both hidden routes without becoming a gift', () => {
  const run = explorer(); mouth(run); court(run); run.go(14); run.go(0); river(run); run.go(0); run.go(12);
  assert.equal(itemOwner(run.world(),'undercroft-hammer'),'rune-keeper');
  run.step(p([e({kind:'move',target:'undercroft-hammer',place:'rune-keeper'})]));
  assert.equal(object(run,'undercroft-hammer').place,'rune-keeper'); assert.equal(object(run,'undercroft-hammer').room,12);
  run.go(0); run.go(14); run.go(0); run.go(13); run.go(0); run.go(12);
  run.take('undercroft-hammer'); assert.equal(itemOwner(run.world(),'undercroft-hammer'),'rune-keeper');
  assert.equal(object(run,'undercroft-hammer').place,'player'); assert.equal(run.world().things.filter(t=>t.id==='undercroft-hammer').length,1);
});


test('a splintered constructed lever cannot open either hidden route, but the real stairs allow a changed tool plan', () => {
  let run = discoveryJourney(); run.step(woodenLever);
  const lever = run.world().things.find(t=>t.name==='Padded wooden lever')!;
  run = fail(run.save(),p([e({kind:'unshackle',target:'milo',materials:[lever.id]})],{risk:'bold'}));
  assert.equal(object(run,'milo').tags.includes('bound'),true); assert.equal(object(run,lever.id).tags.includes('broken'),true);
  run.read('discovery-face');
  assert.equal(checkProposal(run.world(),discoveryActionProposal(run.world(),'discovery-face','open','',[lever.id])).ok,false);
  assert.equal(checkProposal(run.world(),discoveryActionProposal(run.world(),'discovery-wall','break','',[lever.id])).ok,false);
  run.go(12); run.read('password-plaque'); run.act('password-chest','password','dawn'); run.take('undercroft-hammer'); run.go(0);
  run.step(p([e({kind:'unshackle',target:'milo',materials:['undercroft-hammer']})],{risk:'bold'})); run.step(companyProposal('follow'));
  run.act('discovery-face','open','',['undercroft-hammer']); run.go(14); court(run); run.go(14); run.go(0);
  assert.equal(object(run,lever.id).tags.includes('broken'),true); assert.equal(object(run,'planks'),undefined); assert.equal(object(run,'cloth'),undefined);
  assert.equal(object(run,'milo').room,'party'); assert.equal(run.world().miloWaiting,undefined);
});

test('the settled bank animal and its exact last ride position survive a solo upstairs visit and a second real ride', () => {
  const run = discoveryJourney(discoverySceneSave('safari-riding'));
  const first = structuredClone(roomLayout(run.world()).pointFor('safari-wildebeest'));
  run.act('safari-wildebeest','dismount'); run.act('safari-wildebeest','ride');
  const second = structuredClone(roomLayout(run.world()).pointFor('safari-wildebeest'));
  assert.notDeepEqual(second,first);
  run.act('safari-wildebeest','dismount'); run.act('safari-wildebeest','ride');
  const last = structuredClone(roomLayout(run.world()).pointFor('safari-wildebeest'));
  assert.deepEqual(last,first);
  run.act('safari-river','return'); run.go(0);
  assert.equal(run.world().discovery?.riding,false); assert.equal(object(run,'safari-wildebeest').room,13);
  run.go(13); assert.deepEqual(roomLayout(run.world()).pointFor('safari-wildebeest'),last, 'The animal must still be at the actual last ride endpoint, not its initial spawn.');
  assert.equal(run.world().discovery?.wildebeestSettled,true);
  run.act('safari-river','cross'); run.act('safari-wildebeest','ride');
  assert.deepEqual(roomLayout(run.world()).pointFor('player'),roomLayout(run.world()).pointFor('safari-wildebeest'));
  assert.deepEqual(roomLayout(run.world()).pointFor('safari-wildebeest'),second);
  run.act('safari-wildebeest','dismount'); run.act('safari-river','return'); run.go(0);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))),run.world());
});


function withoutSceneMarkers(save: Save): Save {
  const copy = structuredClone(save);
  for (const entry of copy.entries) if ('proposal' in entry) for (const effect of entry.proposal.effects) {
    if (['discovery-animal-position:v1','journey-return-upstairs:v2'].includes(effect.text)) effect.text='';
  }
  return copy;
}

test('old unmarked animal replay remains exact and v1 partial returns retain their earlier scene while v2 captures the actual moved endpoint', () => {
  const legacy = discoveryJourney(withoutSceneMarkers(discoverySceneSave('safari-riding')));
  const returning = discoveryActionProposal(legacy.world(),'safari-river','return'); returning.effects[0].text='';
  legacy.step(returning); legacy.go(0); legacy.go(13);
  assert.equal(legacy.world().discovery?.wildebeestPoint,undefined);
  assert.equal(createHash('sha256').update(JSON.stringify(legacy.world())).digest('hex'),'23c6be54844707d6244f37ee9ca6201a3734ad9f46e5fdf0077523fb9ff7e7b7','The exact pre-fix unmarked 17-entry journal must restore byte-identically.');
  assert.deepEqual(roomLayout(legacy.world()).pointFor('safari-wildebeest'),{left:82,top:35});
  for (const marker of ['journey-return-upstairs:v1','journey-return-upstairs:v2']) {
    const source=discoveryJourney(withoutSceneMarkers(strandedRiverSave()));
    source.take('safari-bait'); source.take('safari-boards'); source.act('safari-river','cross','',['safari-boards']);
    source.act('safari-wildebeest','settle','',['safari-bait']);
    const riding=discoveryActionProposal(source.world(),'safari-wildebeest','ride'); riding.effects[0].text=''; source.step(riding);
    const endpoint=structuredClone(roomLayout(source.world()).pointFor('safari-wildebeest'));
    assert.deepEqual(endpoint,{left:82,top:72}); assert.equal(source.world().discovery?.wildebeestPoint,undefined);
    const returnPlan=discoveryReturnProposal(source.world())!;
    returnPlan.effects[0].text=marker;
    const plan={...returnPlan,effects:[...returnPlan.effects,...travelProposal(source.world(),0).effects]};
    const before=source.world(), result=resolve(before,plan,30);
    assert.ok(checkProposal(before,plan).ok); assert.equal(result.success,false);
    assert.deepEqual(result.segments?.map(segment=>[segment.result.success,segment.result.check?.risk,segment.result.check?.draw]),[[true,'safe',30],[false,'bold',67]]);
    assert.equal(result.world.room,13); assert.equal(result.world.discovery?.riverSide,'ledge');
    assert.equal(result.world.turn,before.turn+2); assert.equal(result.world.discovery?.riding,false);
    const scene=stageRoomTurn(before,plan,result).positions;
    const saved={...source.save(),entries:[...source.save().entries,{proposal:plan,roll:30,scene}]};
    const run=discoveryJourney(saved);
    assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(saved))),{...result.world,actors:structuredClone(scene)});
    assert.deepEqual(run.world().discovery?.wildebeestPoint,marker.endsWith('v2')?endpoint:undefined);
    run.act('safari-return','climb'); run.go(0); run.go(13);
    assert.deepEqual(roomLayout(run.world()).pointFor('safari-wildebeest'),marker.endsWith('v2')?endpoint:{left:82,top:35});
  }
});

test('a simulated provider ride is marked only when returned as a new request and keeps the actual bank position after return and revisit', async () => {
  const run=discoveryJourney(discoverySceneSave('safari-settled'));
  const expected=discoveryActionProposal(run.world(),'safari-wildebeest','ride'); expected.effects[0].text='';
  const text='Ride the wildebeest along the dry bank.';
  const compact={...expected,firstAction:text,queuedActions:[],effects:expected.effects.map(effect=>Object.fromEntries(['kind',...wireFields[effect.kind]].map(field=>[field,effect[field as keyof typeof effect]])))};
  let calls=0; journeyAiInternals.clearCache();
  const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{
    method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},
    body:JSON.stringify({save:run.save(),text,requestId:'synthetic-provider-animal-position',sequenceContinuation:false}),
  }),{
    env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test-only'},authorize:async()=>'allowed',
    fetchImpl:async()=>{ calls++; return Response.json({status:'completed',output_text:JSON.stringify(compact)}); },
  });
  const reply=await response.json();
  assert.equal(reply.source,'ai',JSON.stringify(reply)); assert.equal(calls,1,'Exactly one clearly simulated provider response is used.');
  assert.equal(expected.effects[0].text,'','The injected historical-style proposal must not be mutated.');
  assert.equal(reply.proposal.effects[0].text,'discovery-animal-position:v1');
  run.step(reply.proposal);
  const point=structuredClone(roomLayout(run.world()).pointFor('safari-wildebeest'));
  assert.deepEqual(point,{left:82,top:72}); assert.deepEqual(run.world().discovery?.wildebeestPoint,point);
  run.act('safari-river','return'); run.go(0); run.go(13);
  assert.deepEqual(roomLayout(run.world()).pointFor('safari-wildebeest'),point);
  run.act('safari-river','cross'); run.act('safari-wildebeest','ride');
  assert.deepEqual(roomLayout(run.world()).pointFor('player'),roomLayout(run.world()).pointFor('safari-wildebeest'));
  assert.deepEqual(run.world().discovery?.wildebeestPoint,{left:82,top:35});
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))),run.world());
});
