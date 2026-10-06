import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import captured from './fixtures/opening-loan-live.json';
import { checkProposal, resolve, restoreSave, type Proposal, type Save, type World } from '../app/living-dungeon/journey/engine';
import { groundedAgreements, requestsKevinLoanOnly } from '../app/living-dungeon/journey/agreement-interpretation';
import { handleJourney } from '../app/living-dungeon/journey/ai.server';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { effect as e, proposal as p } from './fixtures/journey';
const loan = captured.records.find(r => r.index === 10)!;
const pledge = captured.records.find(r => r.index === 5)!;
const world = (record = loan) => restoreSave(record.save as Save)!;
const proposal = (record = loan) => structuredClone(record.proposal) as Proposal;
const get = (w: World,id: string) => w.things.find(t => t.id === id)!;
const hash = (w: World) => createHash('sha256').update(JSON.stringify(w)).digest('hex');

test('captured old requests retain exact world hashes and interrupted-loan semantics', () => {
  assert.equal(hash(world()),'5382faa4b701f38f04064de0fea54cf3ddf15421a018a00c043794e55535e937');
  const old = resolve(world(),proposal(),60);
  assert.equal(hash(old.world),'713843b395a97d2e230797caec46c9a5939af02be6d4fc1467a26d8d892138f5');
  assert.equal(old.success,false);
  assert.equal(old.world.living!.debts[0].status,'active');
  assert.equal(get(old.world,'hammer').place,'kevin');
  assert.equal(hash(world(pledge)),'e3379fd029dd068113c0db5ab104e00419518382c3b63b4259dbb7136f94a2bf');
  assert.equal(hash(resolve(world(pledge),proposal(pledge),60).world),'027ba831a5ed9b352b9a0d3cde87a9e1ebb23968a5dd33423fb7d29d65b3fed0');
});

test('accepted standing loan reaches the satchel without repairing the future goal', () => {
  const before = world(), raw = proposal(), fixed = groundedAgreements(before,raw,loan.text);
  assert.deepEqual(raw,proposal(),'normalization does not mutate recorded proposals');
  assert.equal(checkProposal(before,fixed).ok,true);
  assert.deepEqual(fixed.effects.map(e => e.kind),['promise','move','say']);
  assert.match(fixed.assumption,/not been repaired/);
  for (const roll of [0,23,55,60,89,99]) {
    const result = resolve(before,fixed,roll), after = result.world;
    const accepted = after.living!.debts.some(d => d.person === 'kevin' && d.item === 'hammer' && d.status === 'active');
    assert.equal(get(after,'hammer').place,accepted ? 'player' : 'kevin',`roll ${roll}: no debt without the loan`);
    assert.equal(result.success,accepted);
    assert.equal(itemOwner(after,'hammer'),'kevin');
    assert.equal(get(after,'stores-door').tags.includes('broken'),true);
    assert.equal(get(after,'stores-boards').place,'table');
    assert.equal(after.attachments.some(a => a.target === 'stores-door'),false);
  }
});

test('permission normalization cannot extend the offer to guarded, occupied or other stock', () => {
  for (const id of ['supply-key','canvas','stores-water']) {
    const raw = p([e({kind:'agreement',target:'kevin',name:'handover',materials:[id]})],{risk:'uncertain'});
    assert.deepEqual(groundedAgreements(world(),raw,'Please lend me that item.'),raw,id);
  }
  for (const scenario of ['guarded','bound','defeated','occupied','different-owner','older'] as const) {
    const before = world();
    if (scenario === 'guarded') before.opening!.kevin={state:'settled',resolution:'acted'};
    if (scenario === 'bound') get(before,'kevin').tags.push('bound');
    if (scenario === 'defeated') before.combat={health:{kevin:0},engaged:[],disarmed:[],surrendered:[],openingTurn:null};
    if (scenario === 'occupied') before.living!.links.push({kind:'restraint',target:'kevin',material:'hammer'});
    if (scenario === 'different-owner') before.living!.gifts={hammer:{from:'kevin',turn:1,previousLoans:[]}};
    if (scenario === 'older') delete before.opening;
    const raw = p([e({kind:'agreement',target:'kevin',name:'handover',materials:['hammer']})],{risk:'uncertain'});
    assert.deepEqual(groundedAgreements(before,raw,'Please lend me your hammer.'),raw,scenario);
  }
});

test('a standing offer creates no unoffered promise and explicit compound actions survive', () => {
  const raw = p([e({kind:'agreement',target:'kevin',name:'handover',materials:['hammer']})],{risk:'uncertain'});
  const boards = p([e({kind:'agreement',target:'kevin',name:'handover',materials:['stores-boards']})],{risk:'uncertain'});
  const collected = resolve(world(),groundedAgreements(world(),boards,'May I use your spare boards?'),99);
  assert.equal(collected.success,true);
  assert.equal(get(collected.world,'stores-boards').place,'player');
  assert.equal(itemOwner(collected.world,'stores-boards'),'kevin');
  const fixed = groundedAgreements(world(),raw,'Please lend me your hammer.');
  const result = resolve(world(),fixed,99);
  assert.equal(result.success,true);
  assert.equal(result.world.living!.debts.length,0);
  assert.equal(get(result.world,'hammer').place,'player');
  for (const text of ['Borrow the hammer, then repair the ramp.', 'Can I borrow your hammer to repair the ramp, then travel onward?', 'Can I borrow your hammer and repair the ramp now?', 'Can I borrow your hammer to repair the ramp? Repair the ramp immediately after borrowing it.']) {
    assert.equal(requestsKevinLoanOnly(text),false,text);
    assert.equal(groundedAgreements(world(),proposal(),text).effects.some(e => e.kind === 'fit-repair'),true,text);
  }
});

test('captured unharmed pledge creates a real no-attack promise without an unasked no-binding term', () => {
  const before = world(pledge), fixed = groundedAgreements(before,proposal(pledge),pledge.text);
  assert.deepEqual(fixed.agreements,['return-key','no-fire']);
  assert.deepEqual(fixed.effects[0],e({kind:'promise',target:'gary',name:'spare'}));
  const accepted = resolve(before,fixed,0);
  assert.equal(accepted.success,true);
  assert.equal(accepted.world.agreements.some(a => a.condition === 'spare-gary'),false);
  assert.equal(accepted.world.living!.debts[0].text,'Do not attack Gary during this expedition.');
  const missed = resolve(accepted.world,p([e({kind:'strike',target:'gary'})],{risk:'bold'}),99);
  assert.equal(missed.world.living!.debts[0].status,'broken','even a missed attack breaks the actual no-attack promise');
  const refused = resolve(before,fixed,99);
  assert.equal(refused.world.agreements.length,0);
  assert.equal(refused.world.living!.debts.length,0);
  assert.equal(get(refused.world,'key').place,'gary');
});

test('quoted, hypothetical and rejected harm pledges never become new promises', () => {
  for (const text of ['Gary said I will leave you unharmed.', 'Should I promise to leave Gary unharmed?', 'I refuse to promise to leave you unharmed.', 'I will not promise to leave you unharmed.', 'If I promise to leave you unharmed, will you lend me the key?']) {
    assert.deepEqual(groundedAgreements(world(pledge),proposal(pledge),text),proposal(pledge),text);
  }
  const explicit = groundedAgreements(world(pledge),proposal(pledge),'I will leave you unharmed and will not bind Gary.');
  assert.equal(explicit.agreements.includes('spare-gary'),true);
  assert.equal(explicit.effects[0].name,'spare');
});

for (const record of [loan,pledge]) test(`captured request ${record.index} is normalized through the server without a paid call`,async () => {
  const save = {...record.save,runId:`agreement-interpretation-${record.index}`} as Save;
  let calls = 0;
  const response = await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({text:record.text,save,requestId:`captured-${record.index}`})}),{
    env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async () => 'allowed',fetchImpl:(async (_url,init) => {
      calls++;
      const body=JSON.parse(String(init?.body));
      assert.match(providerInstructionsText(body),/Acquiring tools for a purpose does not perform that purpose/);
      return Response.json({status:'completed',output_text:JSON.stringify(record.proposal)});
    }) as typeof fetch,
  });
  const reply = await response.json();
  assert.equal(calls,1);
  assert.equal(reply.source,'ai');
  assert.equal(reply.proposal.status,'ready');
  if (record.index === 10) assert.deepEqual(reply.proposal.effects.map((e: {kind: string}) => e.kind),['promise','move','say']);
  else assert.equal(reply.proposal.effects[0].name,'spare');
});

const barter = captured.records.find(r => r.index === 11)!;
const barterPlan = () => p([
  e({kind:'agreement',target:'kevin',name:'trade',materials:['cheese','stores-boards']}),
  e({kind:'promise',target:'kevin',name:'return-item',materials:['hammer']}),
  e({kind:'agreement',target:'kevin',name:'handover',materials:['hammer']}),
  e({kind:'move',target:'stores-boards',place:'milo'}),
  e({kind:'move',target:'milo',place:'gate'}),
],{risk:'uncertain',understanding:'Trade cheese for boards, borrow the hammer with a return promise, and let Milo carry the boards to the ramp.'});

test('a board trade, separate hammer loan and Milo carrying compose without inventing a two-for-one trade', () => {
  const before=world(barter), fixed=groundedAgreements(before,barterPlan(),barter.text);
  assert.equal(checkProposal(before,fixed).ok,true);
  const result=resolve(before,fixed,0),after=result.world;
  assert.equal(result.success,true);
  assert.equal(itemOwner(after,'stores-boards'),'player');
  assert.equal(itemOwner(after,'cheese'),'kevin');
  assert.equal(itemOwner(after,'hammer'),'kevin');
  assert.equal(get(after,'stores-boards').place,'milo');
  assert.equal(get(after,'milo').place,'gate');
  assert.equal(get(after,'hammer').place,'player');
  assert.equal(after.living!.debts.find(d=>d.item==='hammer')!.status,'active');
  assert.equal(get(after,'stores-door').tags.includes('broken'),true);
  const trade=result.segments![0].result;
  assert.ok(trade.approaches?.some(m=>m.actor==='kevin'),'the owner actually approaches the table stock');
  const refused=resolve(before,fixed,99).world;
  assert.equal(get(refused,'cheese').place,'player');
  assert.equal(get(refused,'stores-boards').place,'table');
  assert.equal(get(refused,'hammer').place,'kevin');
  assert.equal(refused.living!.debts.length,0);
  assert.equal(refused.living!.gifts,undefined);
});

test('table trade still requires local real ownership, free materials and a reachable consenting owner', () => {
  for(const scenario of ['older','elsewhere','milo-held','other-owner','attached','bound'] as const) {
    const before=world(barter),boards=get(before,'stores-boards');
    if(scenario==='older')delete before.opening;
    if(scenario==='elsewhere')boards.room=0;
    if(scenario==='milo-held'){boards.room='party';boards.place='milo';}
    if(scenario==='other-owner')before.living!.gifts={'stores-boards':{from:'kevin',turn:1,previousLoans:[]}};
    if(scenario==='attached')before.attachments.push({material:'stores-boards',target:'stores-door',mode:'brace'});
    if(scenario==='bound')get(before,'kevin').tags.push('bound');
    const trade=p([barterPlan().effects[0]],{risk:'uncertain'});
    assert.equal(checkProposal(before,trade).ok,false,scenario);
  }
});

test('captured trade-and-loan request reaches the supported composed plan through the server',async()=>{
  const save={...barter.save,runId:'opening-table-trade-compose'} as Save;
  let calls=0;
  const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({text:barter.text,save,requestId:'composed-trade-loan'})}),{
    env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{
      calls++;const body=JSON.parse(String(init?.body));
      assert.match(providerInstructionsText(body),/limit for ONE trade effect, not the whole request/);
      return Response.json({status:'completed',output_text:JSON.stringify(barterPlan())});
    }) as typeof fetch,
  });
  const reply=await response.json();assert.equal(calls,1);assert.equal(reply.source,'ai');assert.equal(reply.proposal.status,'ready');
  assert.deepEqual(reply.proposal.effects.map((e:{kind:string})=>e.kind),['agreement','promise','move','move','move']);
});


test('loan-only correction does not claim an unoffered return promise', () => {
  const raw=proposal();raw.effects=raw.effects.filter(e=>e.kind!=='promise');
  const fixed=groundedAgreements(world(),raw,'Can I borrow your hammer to repair the ramp?');
  assert.equal(checkProposal(world(),fixed).ok,true);
  assert.deepEqual(fixed.effects.map(e=>e.kind),['move','say']);
  assert.doesNotMatch(fixed.understanding,/promise|return/i);
  assert.equal(resolve(world(),fixed,0).world.living!.debts.length,0);
});
