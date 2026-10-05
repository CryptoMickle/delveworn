import {test,expect,type Page} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {restoreSave,newLivingSave,travelProposal,type Save,type Proposal,type World} from '../../app/living-dungeon/journey/engine';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {OPENING_SAVE_KEY,HEART_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {effect as e,proposal as p} from '../fixtures/journey';
import captured from '../fixtures/social-passage-live.json';
import {compose,finishAction,closePanel,openPanel} from './journey-navigation';
const initial=captured[1].request.save as unknown as Save;
const oldKeys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY];
const preserved=JSON.stringify({...newHeartSave(),runId:'untouched-sword-custody-original'});
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const actor=(page:Page)=>scene(page).locator('[data-person-id="player"]');
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),OPENING_SAVE_KEY);
const sword=(name:string)=>p([e({kind:'sword',target:name==='pledge'||name==='reclaim'?'echo':'player',name,materials:name==='pledge'?['equipped-sword','echo-door']:['equipped-sword']})],{risk:name==='pledge'?'uncertain':'safe'});
async function prepare(page:Page,fail=false){
 await page.addInitScript(({initial,key,oldKeys,preserved,fail})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(initial));
  for(const k of oldKeys)if(!localStorage.getItem(k))localStorage.setItem(k,preserved);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(fail?4294967295:0);return a;}) as typeof crypto.getRandomValues;
 },{initial,key:OPENING_SAVE_KEY,oldKeys,preserved,fail});
}
test('sword pledge animates contact before unarmed custody, actual travel return and floor collection survive reload',async({page},info)=>{
 test.setTimeout(180_000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await prepare(page);
 const plans:Array<(w:World)=>Proposal>=[()=>sword('pledge'),w=>travelProposal(w,7),w=>travelProposal(w,3),()=>sword('reclaim'),()=>sword('drop'),()=>sword('collect')];let calls=0;
 await page.route('**/api/living-dungeon/**',async route=>{if(!route.request().url().endsWith('/journey'))return route.abort();const body=route.request().postDataJSON();writeFileSync(info.outputPath(`synthetic-request-${calls+1}.json`),JSON.stringify(body));const w=restoreSave(body.save)!,next=plans[calls++];expect(next).toBeTruthy();await route.fulfill({json:{source:'ai',proposal:next(w),revision:w.turn,runId:w.runId,requestId:body.requestId}});});
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();
 await compose(page,'Hold my sword while I go below, and return it when I come back.');
 const controls=page.getByLabel('Room playback');await expect(controls).toBeVisible();const pause=controls.getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.click();await closePanel(page);
 let contact=false,handed=false;
 for(let i=0;i<30&&await scene(page).locator('[data-room-event]').count();i++){
  const event=scene(page).locator('[data-room-event]');
  if(await event.getAttribute('data-room-event')==='approach'){
   if(await actor(page).getAttribute('data-reaction')==='approach')contact=true;
   await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toHaveCount(0);
  }
  if(await event.getAttribute('data-room-event')==='transfer'){
   handed=true;await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toBeVisible();const roomBox=await event.boundingBox(),labelBox=await event.locator('[class*="momentLabel"]').boundingBox();expect(labelBox!.y+labelBox!.height).toBeLessThanOrEqual(roomBox!.y+roomBox!.height+1);await scene(page).screenshot({path:info.outputPath('sword-handover-unarmed.png')});
  }
  await controls.getByRole('button',{name:'Next',exact:true}).click();
 }
 expect(contact).toBe(true);expect(handed).toBe(true);
 await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toBeVisible();
 await expect(scene(page).locator('[data-label-for="echo"]')).toContainText('Holding your sword');
 const pledgedRaw=await raw(page),pledged=restoreSave(JSON.parse(pledgedRaw!))!;expect(pledged.swordCustody?.holder).toBe('echo');expect(pledged.swordCustody?.owner).toBe('player');expect(pledged.things.find(t=>t.id==='hammer')!.place).toBe('player');
 await openPanel(page,'things');await page.getByRole('button',{name:/^Your sword /}).click();await expect(page.getByText(/still belongs to you/).first()).toBeVisible();await expect(page.getByRole('button',{name:'Ask Milo to bring this',exact:true})).toHaveCount(0);await closePanel(page);
 await page.reload();await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toBeVisible();expect(await raw(page)).toBe(pledgedRaw);
 for(const words of ['Go below to the Beast Pens.','Return to Chairman at the threshold.','Reclaim my sword under our agreement.']){await compose(page,words);await finishAction(page);await closePanel(page);}
 await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toHaveCount(0);expect(restoreSave(JSON.parse((await raw(page))!))!.swordCustody?.pledge?.status).toBe('returned');
 await compose(page,'Set my sword on the floor.');await finishAction(page);await closePanel(page);
 const floorSword=scene(page).getByRole('button',{name:'Inspect Your sword',exact:true});await expect(floorSword).toBeVisible();await expect(floorSword).toHaveAccessibleDescription(/sword lies on the floor/);await expect(scene(page).locator('[data-label-for="echo"]')).not.toContainText('Holding your sword');await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toBeVisible();await scene(page).screenshot({path:info.outputPath('actual-sword-on-floor.png')});
 await floorSword.click();await expect(page.getByRole('button',{name:'Ask Milo to bring this',exact:true})).toHaveCount(0);await closePanel(page);
 await compose(page,'Pick my sword back up.');await finishAction(page);await closePanel(page);await expect(floorSword).toHaveCount(0);await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toHaveCount(0);
 const doneRaw=await raw(page),done=restoreSave(JSON.parse(doneRaw!))!;expect(done.swordCustody?.holder).toBe('player');expect(done.things.filter(t=>t.id==='equipped-sword')).toHaveLength(0);await page.reload();await expect(scene(page)).toBeVisible();expect(await raw(page)).toBe(doneRaw);
 expect(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),oldKeys)).toEqual(oldKeys.map(()=>preserved));expect(calls).toBe(6);expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('refused sword pledge never animates transfer or removes the player sword',async({page})=>{
 test.setTimeout(90_000);await prepare(page,true);let calls=0;
 await page.route('**/api/living-dungeon/**',async route=>{if(!route.request().url().endsWith('/journey'))return route.abort();const body=route.request().postDataJSON(),w=restoreSave(body.save)!;calls++;await route.fulfill({json:{source:'ai',proposal:sword('pledge'),revision:w.turn,runId:w.runId,requestId:body.requestId}});});
 await page.goto('/living-dungeon/opening');await compose(page,'Offer my sword as security for passage below.');await finishAction(page);await closePanel(page);const after=restoreSave(JSON.parse((await raw(page))!))!;
 expect(after.swordCustody).toBeUndefined();expect(after.things.find(t=>t.id==='echo-door')!.tags).not.toContain('open');await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toHaveCount(0);expect(calls).toBe(1);
});
test('historical journeys still offer real sword combat with no new custody state',async({page})=>{
 test.setTimeout(90_000);const save=newHeartSave();await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{key:HEART_SAVE_KEY,save});
 await page.route('**/api/living-dungeon/**',route=>route.abort());
 await page.goto('/living-dungeon/heart');await scene(page).getByRole('button',{name:'Inspect Gary',exact:true}).click();const attack=page.getByRole('button',{name:'Attack Gary',exact:true});await expect(attack).toBeEnabled();await attack.click();await finishAction(page);await closePanel(page);
 const after=restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY))!))!;expect(after.combat?.health.gary).toBe(7);expect(after.swordCustody).toBeUndefined();
});


test('main four-room journey accepts new explicit custody and restores combat only after collection',async({page})=>{
 test.setTimeout(90_000);const save=newLivingSave();let calls=0;
 await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));},{key:SAVE_KEY,save});
 await page.route('**/api/living-dungeon/**',async route=>{if(!route.request().url().endsWith('/journey'))return route.abort();const body=route.request().postDataJSON(),w=restoreSave(body.save)!;await route.fulfill({json:{source:'ai',proposal:sword(calls++?'collect':'drop'),revision:w.turn,runId:w.runId,requestId:body.requestId}});});
 await page.goto('/living-dungeon/archive/original');await expect(scene(page)).toBeVisible();
 await compose(page,'Set my sword down here.');await finishAction(page);await closePanel(page);await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toBeVisible();
 const inspect=scene(page).getByRole('button',{name:'Inspect Your sword',exact:true});await expect(inspect).toBeVisible();await expect(inspect).toHaveAccessibleDescription(/sword lies on the floor/);
 await scene(page).getByRole('button',{name:'Inspect Gary',exact:true}).click();await expect(page.getByRole('button',{name:'Attack Gary',exact:true})).toBeDisabled();await closePanel(page);
 await compose(page,'Pick up my sword.');await finishAction(page);await closePanel(page);await expect(actor(page).locator('[data-sword-stance="unarmed"]')).toHaveCount(0);
 await scene(page).getByRole('button',{name:'Inspect Gary',exact:true}).click();await expect(page.getByRole('button',{name:'Attack Gary',exact:true})).toBeEnabled();await closePanel(page);
 const raw=await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);await page.reload();await expect(scene(page)).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe(raw);expect(calls).toBe(2);
});
