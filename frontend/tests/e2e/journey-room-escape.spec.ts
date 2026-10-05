import {test,expect,type Page} from '@playwright/test';
import {restoreSave} from '../../app/living-dungeon/journey/engine';
import {CAMPAIGN_SAVE_KEY,SAVE_KEY,SIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {strandedRiverSave} from '../fixtures/room-escape';
import {INTRODUCTION_KEY} from '../../app/living-dungeon/journey/introduction';
import {destinationName} from '../../app/living-dungeon/journey/side-trip';
import {campaignSceneSave,type CampaignSceneCheckpoint} from '../fixtures/campaign';
import {discoverySceneSave,type DiscoveryCheckpoint} from '../fixtures/discovery';

const protectedKeys=[SAVE_KEY,SIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY];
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
 await page.screenshot({path:info.outputPath(`exit-${checkpoint}.png`)});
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
 await page.screenshot({path:info.outputPath(`stranded-return-${draw}-before.png`)});
 await recovery.click();await expect.poll(async()=>(await current(page)).turn).toBeGreaterThan(before.turn);
 await expect(page.locator('[data-room-event]')).toHaveCount(0,{timeout:30000});
 const result=await current(page);expect(result.room).toBe(draw===0?0:13);
 expect(result.discovery?.wallNeedsLine).toBe(draw!==0);expect(result.miloWaiting?.room).toBe(0);
 const raw=await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY);
 await page.screenshot({path:info.outputPath(`stranded-return-${draw}-after.png`)});
 await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY)).toBe(raw);
 expect(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),protectedKeys)).toEqual(protectedKeys.map(()=>'synthetic-original-preserved'));
 expect(providerCalls).toBe(0);
});
