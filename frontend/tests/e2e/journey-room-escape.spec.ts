import {test,expect,type Page} from '@playwright/test';
import {restoreSave} from '../../app/living-dungeon/journey/engine';
import {CAMPAIGN_SAVE_KEY,SAVE_KEY,SIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,OPENING_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {strandedRiverSave,bankGroundCraftSave} from '../fixtures/room-escape';
import {effect as e,proposal as p} from '../fixtures/journey';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {INTRODUCTION_KEY} from '../../app/living-dungeon/journey/introduction';
import {destinationName} from '../../app/living-dungeon/journey/side-trip';
import {campaignSceneSave,type CampaignSceneCheckpoint} from '../fixtures/campaign';
import {discoverySceneSave,type DiscoveryCheckpoint} from '../fixtures/discovery';

const protectedKeys=[SAVE_KEY,SIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY];
async function readyRoomArt(page:Page){
 await page.getByRole('group',{name:/^Room floor/}).evaluate(async floor=>{
  const sources=Array.from(floor.querySelectorAll<SVGImageElement>('image'),image=>image.href.baseVal);
  const background=getComputedStyle(floor).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  if(background)sources.push(background);
  await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
  await Promise.all(Array.from(floor.querySelectorAll('img'),image=>image.decode()));
 });
}
const current=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY))!))!;
const cases:readonly [CampaignSceneCheckpoint|DiscoveryCheckpoint,number,boolean][]=[
 ['opening',12,false],['stores-repaired',0,false],['archive',1,false],['echo',2,false],
 ['alcove',1,false],['works',3,false],['pens',3,false],['lift',6,false],
 ['foundry',8,false],['office',8,false],['heart',9,false],
 ['undercroft',0,true],['safari-ledge',0,true],['face-passage',0,true],['court',14,true],
];

// Only synthetic saves in fresh test contexts, with every provider blocked.
// These are actual UI departures and reloads, not static room screenshots.
for(const [checkpoint,destination,discovery] of cases)test(`room exit UI: ${checkpoint} -> ${destinationName(destination)}`,async({page},info)=>{
 test.setTimeout(120000);
 const save=discovery?discoverySceneSave(checkpoint as DiscoveryCheckpoint):campaignSceneSave(checkpoint as CampaignSceneCheckpoint);
 const start=restoreSave(save)!;let paidRequests=0;const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/living-dungeon/**',route=>{paidRequests++;return route.abort('blockedbyclient');});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(({save,key,keys,intro})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const k of keys)if(!localStorage.getItem(k))localStorage.setItem(k,'synthetic-original-preserved');
  localStorage.setItem(intro,'seen');localStorage.setItem('delveworn-room-view-v1','room');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
 },{save,key:CAMPAIGN_SAVE_KEY,keys:protectedKeys,intro:INTRODUCTION_KEY});
 await page.goto('/living-dungeon/campaign');await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await page.getByRole('button',{name:'Journey',exact:true}).click();
 const route=page.getByRole('group',{name:`Travel to ${destinationName(destination)}`,exact:true});
 await expect(route).toBeVisible();await route.getByRole('button').click();
 await expect.poll(async()=>(await current(page)).room,{timeout:30000}).toBe(destination);
 const world=await current(page);expect(world.turn).toBeGreaterThan(start.turn);
 expect(world.visited).toContain(destination);expect(world.won).toBe(false);
 await expect(page.locator('[data-room-event]')).toHaveCount(0,{timeout:30000});
 await readyRoomArt(page);await page.screenshot({path:info.outputPath(`exit-${checkpoint}.png`)});
 const raw=await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY);
 await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY)).toBe(raw);
 expect((await current(page)).room).toBe(destination);
 expect(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),protectedKeys)).toEqual(protectedKeys.map(()=>'synthetic-original-preserved'));
 expect(errors).toEqual([]);expect(paidRequests).toBe(0);
});

for(const draw of [0,99])test(`stranded river UI: explicit recovery with controlled draw ${draw}`,async({page},info)=>{
 test.setTimeout(120000);const save=strandedRiverSave(),before=restoreSave(save)!;let providerCalls=0;
 await page.route('**/api/living-dungeon/**',r=>{providerCalls++;return r.abort('blockedbyclient');});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(({save,key,intro,keys,draw})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const k of keys)if(!localStorage.getItem(k))localStorage.setItem(k,'synthetic-original-preserved');
  localStorage.setItem(intro,'seen');localStorage.setItem('delveworn-room-view-v1','room');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(draw===99?0xffffffff:0);return a;}) as typeof crypto.getRandomValues;
 },{save,key:CAMPAIGN_SAVE_KEY,intro:INTRODUCTION_KEY,keys:protectedKeys,draw});
 await page.goto('/living-dungeon/campaign');await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await page.getByRole('button',{name:'Journey',exact:true}).click();
 const route=page.getByRole('group',{name:'Travel to The Watch Room',exact:true});
 await expect(route).toContainText(/risk scrambling up the short ledge/i);
 const recovery=route.getByRole('button',{name:/Risk the climb and return upstairs/});await expect(recovery).toBeVisible();await expect(route.getByRole('button')).toHaveCount(1);
 await readyRoomArt(page);await page.screenshot({path:info.outputPath(`stranded-return-${draw}-before.png`)});
 await recovery.click();await expect.poll(async()=>(await current(page)).turn).toBeGreaterThan(before.turn);
 await expect(page.locator('[data-room-event]')).toHaveCount(0,{timeout:30000});
 const result=await current(page);expect(result.room).toBe(draw===0?0:13);
 expect(result.discovery?.wallNeedsLine).toBe(draw!==0);expect(result.miloWaiting?.room).toBe(0);
 const raw=await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY);
 await readyRoomArt(page);await page.screenshot({path:info.outputPath(`stranded-return-${draw}-after.png`)});
 await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY)).toBe(raw);
 expect(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),protectedKeys)).toEqual(protectedKeys.map(()=>'synthetic-original-preserved'));
 expect(providerCalls).toBe(0);
});

// The only simulated provider reply is a concrete pickup proposal. Crafting,
// contact, turns, departure, browser persistence and replay use the real game.
test('Safari ground output: inspect, pick up, reload and return upstairs with one simulated proposal',async({page},info)=>{
 test.setTimeout(120000);
 info.annotations.push({type:'simulation',description:'Exactly one journey API reply is a simulated Bank raft pickup proposal; all other provider endpoints are blocked. No paid AI or audio.'});
 const save=bankGroundCraftSave(),before=restoreSave(save)!;
 const made=before.things.find(t=>t.name==='Bank raft')!;
 expect(before.room).toBe(13);expect(before.discovery?.riverSide).toBe('bank');
 expect(made.position?.left).toBeGreaterThanOrEqual(69);expect(roomLayout(before).pointFor(made.id)).toEqual(made.position);
 const oldKeys=[...protectedKeys,GUIDE_SAVE_KEY,OPENING_SAVE_KEY];
 const blocked:string[]=[],errors:string[]=[];let simulatedReplies=0;
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/api/living-dungeon/**',route=>{blocked.push(route.request().url());return route.abort('blockedbyclient');});
 await page.route('**/api/living-dungeon/journey',async route=>{
  if(simulatedReplies || route.request().method()!=='POST'){blocked.push(route.request().url());return route.abort('blockedbyclient');}
  const body=route.request().postDataJSON(),world=restoreSave(body.save)!;
  expect(body.text).toBe('Pick up the Bank raft into my satchel.');
  expect(world.room).toBe(13);expect(world.things.find(t=>t.id===made.id)?.position).toEqual(made.position);
  const pickup=p([e({kind:'move',target:made.id,place:'player'})],{understanding:'Pick up the actual Bank raft into your satchel.'});
  simulatedReplies++;
  await route.fulfill({json:{source:'ai',proposal:pickup,revision:world.turn,runId:world.runId,requestId:body.requestId}});
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(({save,key,keys,intro})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const k of keys)if(!localStorage.getItem(k))localStorage.setItem(k,'synthetic-original-preserved');
  localStorage.setItem(intro,'seen');localStorage.setItem('delveworn-room-view-v1','room');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
 },{save,key:CAMPAIGN_SAVE_KEY,keys:oldKeys,intro:INTRODUCTION_KEY});
 await page.goto('/living-dungeon/campaign');
 const room=page.getByLabel('The room as it is now'),raft=room.getByRole('button',{name:'Inspect Bank raft',exact:true});
 await expect(room).toBeVisible();await expect(raft).toBeVisible();
 await expect(raft).toHaveAttribute('style',new RegExp(`left: ${made.position!.left}%`));
 await expect(raft).toHaveAttribute('style',new RegExp(`top: ${made.position!.top}%`));
 await readyRoomArt(page);await page.screenshot({path:info.outputPath('safari-bank-ground-output-before-pickup.png')});
 await raft.click();await expect(page.getByRole('heading',{name:'Bank raft',exact:true,level:3})).toBeVisible();
 expect((await current(page)).turn).toBe(before.turn);
 await page.getByRole('button',{name:'Back to the room',exact:true}).click();
 await page.getByRole('button',{name:'Write',exact:true}).click();
 await page.getByLabel('Describe your action and what you hope it will do.').fill('Pick up the Bank raft into my satchel.');
 await page.getByRole('button',{name:'Try this',exact:true}).click();
 await expect.poll(async()=>(await current(page)).things.find(t=>t.id===made.id)?.place,{timeout:30000}).toBe('player');
 await expect(page.locator('[data-room-event]')).toHaveCount(0,{timeout:30000});
 const collected=await current(page);expect(collected.turn).toBe(before.turn+1);
 expect(collected.things.find(t=>t.id===made.id)?.room).toBe('party');
 expect(collected.things.find(t=>t.id===made.id)?.position).toBeUndefined();
 expect(collected.things.filter(t=>t.id===made.id)).toHaveLength(1);
 await page.getByRole('button',{name:'Things',exact:true}).click();
 await expect(page.getByRole('button',{name:/Bank raft.*Your satchel/})).toBeVisible();
 const raw=await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY);
 await page.reload();await expect(room).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY)).toBe(raw);
 expect(await current(page)).toEqual(collected);
 await page.getByRole('button',{name:'Journey',exact:true}).click();
 const route=page.getByRole('group',{name:'Travel to The Watch Room',exact:true});
 await expect(route).toBeVisible();
 await expect(route).toContainText(/River crossing:.*chance.*2 turns/i);
 await route.getByRole('button',{name:/Risk the crossing and return upstairs/}).click();
 await expect.poll(async()=>(await current(page)).room,{timeout:30000}).toBe(0);
 await expect(page.locator('[data-room-event]')).toHaveCount(0,{timeout:30000});
 const returned=await current(page);expect(returned.things.find(t=>t.id===made.id)?.place).toBe('player');
 expect(returned.miloWaiting).toEqual(before.miloWaiting);
 expect(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),oldKeys)).toEqual(oldKeys.map(()=>'synthetic-original-preserved'));
 expect(simulatedReplies).toBe(1);expect(blocked).toEqual([]);expect(errors).toEqual([]);
});
