import {test,expect,type Page,type Route} from '@playwright/test';
import {restoreSave,departureProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {CAMPAIGN_SAVE_KEY,SAVE_KEY,SIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,OPENING_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {INTRODUCTION_KEY} from '../../app/living-dungeon/journey/introduction';
import {campaignJourney,campaignSceneSave} from '../fixtures/campaign';
import {strandedRiverSave} from '../fixtures/room-escape';
import {discoveryJourney,discoverySceneSave} from '../fixtures/discovery';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {waitHereProposal} from '../../app/living-dungeon/journey/milo-wait';
import {effect as e,proposal as p,wait} from '../fixtures/journey';

const preserved=[SAVE_KEY,SIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,OPENING_SAVE_KEY];
type RequestBody={text:string;save:Save;requestId:string;sequenceContinuation?:boolean};
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function prepare(page:Page,save:Save,draw=0){
 const unexpected:string[]=[],errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/api/living-dungeon/**',r=>{unexpected.push(r.request().url());return r.abort('blockedbyclient');});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(({save,key,keys,intro,draw})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const k of keys)if(!localStorage.getItem(k))localStorage.setItem(k,`synthetic-preserved:${k}`);
  localStorage.setItem(intro,'seen');localStorage.setItem('delveworn-room-view-v1','room');
  crypto.getRandomValues=((array:Uint32Array)=>{array.fill(draw===99?0xffffffff:Math.ceil(draw*0x100000000/100));return array;})as typeof crypto.getRandomValues;
 },{save,key:CAMPAIGN_SAVE_KEY,keys:preserved,intro:INTRODUCTION_KEY,draw});
 return {unexpected,errors};
}
async function enter(page:Page){await page.goto('/living-dungeon/campaign');await expect(page.getByLabel('The room as it is now')).toBeVisible();}
async function finish(page:Page){
 const playback=page.getByLabel('Room playback'),done=playback.getByRole('button',{name:'Done',exact:true});
 if(await done.isVisible())await done.click();
 await expect(page.locator('[data-room-event]')).toHaveCount(0,{timeout:30000});
}
async function write(page:Page,text:string){
 await page.getByRole('button',{name:'Write',exact:true}).click();
 const another=page.getByRole('button',{name:'Try another idea',exact:true});if(await another.isVisible())await another.click();
 await page.getByLabel('Describe your action and what you hope it will do.').fill(text);
 await page.getByLabel('Describe your action and what you hope it will do.').press('Enter');
}
async function requestsFor(page:Page){
 const bodies:RequestBody[]=[],pending:Route[]=[];
 await page.route('**/api/living-dungeon/journey',route=>{bodies.push(route.request().postDataJSON());pending.push(route);});
 return {bodies,pending};
}
async function answer(route:Route,proposal:Proposal,queuedActions?:string[]){
 const body=route.request().postDataJSON()as RequestBody,before=restoreSave(body.save)!;
 await route.fulfill({json:{source:'ai',proposal,revision:before.turn,runId:before.runId,requestId:body.requestId,...(queuedActions?{queuedActions}:{})}}).catch(()=>{});
}
async function travel(page:Page,destination:string){
 await page.getByRole('button',{name:'Journey',exact:true}).click();
 await page.getByRole('group',{name:`Travel to ${destination}`,exact:true}).getByRole('button').click();
 await finish(page);
}
async function unchangedOthers(page:Page,observed:{unexpected:string[];errors:string[]}){
 expect(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),preserved)).toEqual(preserved.map(k=>`synthetic-preserved:${k}`));
 expect(observed.unexpected).toEqual([]);expect(observed.errors).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
}
async function readyArt(page:Page){
 await page.getByRole('group',{name:/^Room floor/}).evaluate(async floor=>{
  const sources=Array.from(floor.querySelectorAll<SVGImageElement>('image'),node=>node.href.baseVal);
  const background=getComputedStyle(floor).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];if(background)sources.push(background);
  await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
 });
}

test('a queued absent-companion request pauses; returning and recalling Milo reunites him without reviving the old plan',async({page},info)=>{
 test.setTimeout(180000);
 info.annotations.push({type:'simulation',description:'Three explicit planner replies are simulated; state, contact, turns, controls and replay are real. All other provider endpoints are blocked.'});
 const save=campaignSceneSave('stores-repaired'),before=restoreSave(save)!;
 const observed=await prepare(page,save),{bodies,pending}=await requestsFor(page);
 await enter(page);await write(page,'Milo, wait here, then go to the Listening Archive, ask Milo to follow, and wait for him.');
 await expect.poll(()=>pending.length).toBe(1);
 await answer(pending[0],waitHereProposal(),['Go to the Listening Archive.','Ask Milo to follow me.','Wait for Milo to join me.']);
 await expect.poll(async()=>(await world(page)).miloWaiting?.room).toBe(1);await finish(page);
 await expect.poll(()=>pending.length).toBe(2);
 const waiting=restoreSave(bodies[1].save)!;expect(waiting.room).toBe(1);expect(waiting.miloWaiting?.room).toBe(1);expect(bodies[1].sequenceContinuation).toBe(true);
 await answer(pending[1],departureProposal(waiting,2));
 await expect.poll(async()=>(await world(page)).room).toBe(2);await finish(page);
 await expect.poll(()=>pending.length).toBe(3);
 const away=restoreSave(bodies[2].save)!;expect(away.miloWaiting?.room).toBe(1);expect(away.things.find(t=>t.id==='milo')?.room).toBe(1);
 await answer(pending[2],p([],{status:'clarify',understanding:'You want Milo to follow you.',reason:'Milo is waiting in Kevin’s Stores. Return there to call him; he cannot hear you from here.'}));
 await expect(page.getByLabel('Queue status')).toContainText('Paused');
 expect((await world(page)).turn).toBe(before.turn+2);expect((await world(page)).room).toBe(2);
 await expect(page.getByLabel('The room as it is now').locator('[data-person-id="milo"]')).toHaveCount(0);
 await travel(page,'Kevin’s Stores');
 await expect(page.getByLabel('The room as it is now').locator('[data-person-id="milo"]')).toBeVisible();
 await page.getByLabel("Milo's company").getByRole('button',{name:'Milo, follow me',exact:true}).click();
 await expect.poll(async()=>(await world(page)).miloWaiting).toBeUndefined();await finish(page);
 await travel(page,'The Listening Archive');
 const after=await world(page);expect(after.room).toBe(2);expect(after.turn).toBe(before.turn+5);
 expect(after.things.find(t=>t.id==='milo')?.room).toBe('party');expect(bodies).toHaveLength(3);
 await readyArt(page);await page.screenshot({path:info.outputPath('milo-reunited-after-paused-plan.png')});
 const stored=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await raw(page)).toBe(stored);expect(await world(page)).toEqual(after);expect(bodies).toHaveLength(3);
 await unchangedOthers(page,observed);
});

test('changing rooms while Tilly thinks cancels the old reply and preserves an unrelated queued intention',async({page},info)=>{
 test.setTimeout(120000);
 const save=campaignSceneSave('stores-repaired'),before=restoreSave(save)!;
 const observed=await prepare(page,save),{bodies,pending}=await requestsFor(page);
 await enter(page);await write(page,'Ask Kevin about his hammer.');await expect.poll(()=>pending.length).toBe(1);
 const queue=page.getByRole('region',{name:'Action queue',exact:true});
 if(!await queue.getByLabel('Next idea',{exact:true}).isVisible())await queue.getByRole('button',{name:/^Queue/}).click();
 await queue.getByLabel('Next idea',{exact:true}).fill('Ask Kevin if I can keep the hammer.');
 await queue.getByRole('button',{name:'Add to queue',exact:true}).click();
 await travel(page,'The Listening Archive');
 const departed=await world(page);expect(departed.room).toBe(2);expect(departed.turn).toBe(before.turn+1);
 const stored=await raw(page);
 await answer(pending[0],p([e({target:'kevin',text:'You may keep my hammer.'})],{understanding:'Kevin answers in the room you left.'}));
 await page.getByRole('button',{name:'Write',exact:true}).click();
 await expect(page.getByLabel('Queue status')).toContainText('Paused');
 await expect(queue.locator('li > span')).toHaveText(['Ask Kevin if I can keep the hammer.']);
 expect(await raw(page)).toBe(stored);expect(await world(page)).toEqual(departed);expect(bodies).toHaveLength(1);
 await readyArt(page);await page.screenshot({path:info.outputPath('late-reply-stopped-in-new-room.png')});
 await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await raw(page)).toBe(stored);expect(bodies).toHaveLength(1);await unchangedOthers(page,observed);
});

function unsupportedBankSave(){
 const run=discoveryJourney(strandedRiverSave());
 run.take('safari-bait');run.act('safari-crocodile','distract','',['safari-bait']);run.act('safari-river','cross');run.step(wait);
 expect(run.world().discovery?.riverSide).toBe('bank');expect(run.world().discovery?.wallNeedsLine).toBe(true);
 expect(run.world().discovery?.crocodilesDistracted).not.toBe(true);
 return run.save();
}
for(const draw of [0,30])test(`a return with both supports missing is discoverable without panel scrolling and stops at the actual failed step (draw ${draw})`,async({page},info)=>{
 test.setTimeout(150000);
 const save=unsupportedBankSave(),before=restoreSave(save)!,observed=await prepare(page,save,draw);
 await enter(page);await page.getByRole('button',{name:'Journey',exact:true}).click();
 const route=page.getByRole('group',{name:'Travel to The Watch Room',exact:true});
 await expect(route).toContainText(/3 turns if completed/i);
 const button=route.getByRole('button',{name:/Risk the crossing and climb upstairs/});
 await expect(button).toBeVisible();await expect(button).toContainText('35% chance');await expect(button).toContainText('3 turns if completed');await readyArt(page);
 await page.screenshot({path:info.outputPath(`compound-return-${draw}-before.png`)});
 const fullyVisible=await button.evaluate(node=>{
  const rect=node.getBoundingClientRect();let top=0,bottom=innerHeight;
  for(let parent=node.parentElement;parent;parent=parent.parentElement){if(['auto','scroll','hidden'].includes(getComputedStyle(parent).overflowY)){const bounds=parent.getBoundingClientRect();top=Math.max(top,bounds.top);bottom=Math.min(bottom,bounds.bottom);}}
  return rect.top>=top-1&&rect.bottom<=bottom+1;
 });
 expect(fullyVisible,'The entire actual return control must be visible before any automatic click or panel scroll.').toBe(true);
 if(draw===30){
  const details=route.locator('details');await details.getByText('Return details',{exact:true}).click();
  await expect(details.locator('p').last()).toBeVisible();await expect(details.locator('p').last()).toContainText('River crossing: 80% chance. Climb upstairs: 55% chance.');
  await details.locator('p').last().scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('compound-return-explained.png')});
  await details.getByText('Return details',{exact:true}).click();
 }
 await button.click();await expect.poll(async()=>(await world(page)).turn).toBeGreaterThan(before.turn);await finish(page);
 const after=await world(page);
 expect(after.room).toBe(draw===0?0:13);expect(after.turn-before.turn).toBe(draw===0?3:2);
 if(draw===30){expect(after.discovery?.riverSide).toBe('ledge');expect(after.discovery?.wallNeedsLine).toBe(true);await expect(page.getByLabel('The room as it is now')).toContainText('Plan stopped');}
 expect(after.miloWaiting).toEqual(before.miloWaiting);
 await readyArt(page);await page.screenshot({path:info.outputPath(`compound-return-${draw}-after.png`)});
 const stored=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await raw(page)).toBe(stored);expect(await world(page)).toEqual(after);await unchangedOthers(page,observed);
});


test('a refused safekeeping return leaves the seal with its holder; a later negotiated return keeps player ownership',async({page},info)=>{
 test.setTimeout(150000);
 info.annotations.push({type:'simulation',description:'Two specified custody-return planner replies are simulated. Both actual risk outcomes, contact, inventory, turns and reload use the game; other provider endpoints are blocked.'});
 const run=campaignJourney(campaignSceneSave('office-authorized'));
 run.step(p([e({kind:'move',target:'control-seal',place:'overseer'})]));run.go(8);run.go(10);
 const save=run.save(),before=restoreSave(save)!;
 expect(itemOwner(before,'control-seal')).toBe('player');
 const observed=await prepare(page,save,99),{bodies,pending}=await requestsFor(page);
 const request='Ask the Overseer to return my control seal from safekeeping.';
 const custody=p([e({kind:'agreement',target:'overseer',name:'return-held',materials:['control-seal']})],{risk:'uncertain',understanding:'Ask for your own control seal back.'});
 await enter(page);await write(page,request);await expect.poll(()=>pending.length).toBe(1);await answer(pending[0],custody);
 await expect.poll(async()=>(await world(page)).turn).toBe(before.turn+1);await finish(page);
 const refused=await world(page);expect(refused.things.find(t=>t.id==='control-seal')?.place).toBe('overseer');expect(itemOwner(refused,'control-seal')).toBe('player');
 await readyArt(page);await page.screenshot({path:info.outputPath('seal-return-refused.png')});
 await page.evaluate(()=>{crypto.getRandomValues=((array:Uint32Array)=>{array.fill(0);return array;})as typeof crypto.getRandomValues;});
 await write(page,request);await expect.poll(()=>pending.length).toBe(2);await answer(pending[1],custody);
 await expect.poll(async()=>(await world(page)).things.find(t=>t.id==='control-seal')?.place).toBe('player');await finish(page);
 const after=await world(page);expect(after.turn).toBe(before.turn+2);expect(itemOwner(after,'control-seal')).toBe('player');
 expect(after.living?.gifts).toEqual(before.living?.gifts);expect(after.living?.debts).toEqual(before.living?.debts);
 expect(after.things.find(t=>t.id==='overseer')?.tags.includes('friendly')).toBe(false);expect(bodies).toHaveLength(2);
 await readyArt(page);await page.screenshot({path:info.outputPath('seal-returned-with-owner-intact.png')});
 const stored=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await raw(page)).toBe(stored);expect(await world(page)).toEqual(after);await unchangedOthers(page,observed);
});

test('the ridden wildebeest stays where it stopped after going upstairs and revisiting the river',async({page},info)=>{
 test.setTimeout(150000);
 const save=discoverySceneSave('safari-riding'),before=restoreSave(save)!;
 expect(before.discovery?.wildebeestPoint).toEqual({left:82,top:72});
 const observed=await prepare(page,save);await enter(page);
 await page.getByRole('button',{name:'Journey',exact:true}).click();
 await page.getByRole('group',{name:'Travel to The Watch Room',exact:true}).getByRole('button').click();
 await expect.poll(async()=>(await world(page)).room).toBe(0);await finish(page);
 expect((await world(page)).discovery?.wildebeestPoint).toEqual(before.discovery?.wildebeestPoint);
 await travel(page,'The River Crossing');
 const after=await world(page),animal=page.getByLabel('The room as it is now').locator('[data-person-id="safari-wildebeest"]');
 expect(after.discovery?.wildebeestPoint).toEqual({left:82,top:72});expect(after.actors?.['safari-wildebeest']).toEqual({left:82,top:72});
 await expect(animal).toBeVisible();await expect(animal).toHaveAttribute('style',/top: 72%/);
 expect(after.discovery?.riding).toBe(false);await readyArt(page);await page.screenshot({path:info.outputPath('ridden-animal-stays-after-revisit.png')});
 const stored=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await raw(page)).toBe(stored);expect(await world(page)).toEqual(after);await unchangedOthers(page,observed);
});
