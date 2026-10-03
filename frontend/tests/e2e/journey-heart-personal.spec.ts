import {test,expect,type Page} from '@playwright/test';
import {restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {OPENING_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {planIntegratedSave} from '../fixtures/plan-integrated';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,closePanel,travelTo,openPanel} from './journey-navigation';
const keys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY],old='protected-synthetic-slot';
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const read=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY))!))!;
test('a real Heart choice becomes Thud’s visible departure and a truthful personal ending',async({page},info)=>{
 test.setTimeout(240_000);const save=planIntegratedSave('heart'),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const plans:Proposal[]=[p([e({kind:'tag',target:'heart-manifold',tag:'open',enabled:true})]),p([e({kind:'help',target:'thud',name:'home',place:'player'})])];
 await page.addInitScript(({save,key,keys,old})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));for(const k of keys)localStorage.setItem(k,old);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{save,key:OPENING_SAVE_KEY,keys,old});
 await page.route('**/api/living-dungeon/**',async route=>{if(!route.request().url().endsWith('/journey'))return route.abort();const b=route.request().postDataJSON(),proposal=plans.shift();expect(proposal).toBeTruthy();await route.fulfill({json:{source:'ai',proposal,revision:restoreSave(b.save)!.turn,runId:b.save.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();
 await compose(page,'Open the emergency escape routes.');await finishAction(page);await closePanel(page);
 expect((await read(page)).thudHome).toBeUndefined();expect((await read(page)).things.find(t=>t.id==='thud')!.room).toBe(7);
 await scene(page).screenshot({path:info.outputPath('heart-opens-route-not-automatic-rescue.png')});
 for(const name of ['Return to The Overseer’s Office','Return to The Old Lift','Return to The Beast Pens']){await travelTo(page,name);await finishAction(page);await closePanel(page);}
 await expect(scene(page).getByRole('button',{name:'Inspect Thud',exact:true})).toBeVisible();
 await compose(page,'Thud, the emergency passage is open. You can head home now.');await finishAction(page);await closePanel(page);const controls=page.getByLabel('Room playback');await controls.getByRole('button',{name:'Replay room action',exact:true}).click();await controls.getByRole('button',{name:'Pause',exact:true}).click();
 let walking=false,departure=false;
 for(let n=0;n<45&&await scene(page).locator('[data-room-event]').count();n++){
  if(await scene(page).locator('[data-person-id="thud"][data-reaction="approach"]').count()){walking=true;await scene(page).screenshot({path:info.outputPath('thud-walks-to-real-passage.png')});}
  if((await scene(page).locator('[data-room-event]').innerText()).includes('Thud chooses')){departure=true;expect(walking).toBe(true);await expect(scene(page).locator('[data-person-id="thud"]')).toHaveCount(0);}
  await controls.getByRole('button',{name:'Next',exact:true}).click();
 }
 expect(walking).toBe(true);expect(departure).toBe(true);const after=await read(page);expect(after.thudHome?.route).toBe('emergency');expect(after.won).toBe(false);expect(after.room).toBe(7);expect(after.things.find(t=>t.id==='pens-harness')!.room).toBe(8);
 const saved=await page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY);await page.reload();await expect(scene(page)).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY)).toBe(saved);await expect(scene(page).locator('[data-person-id="thud"]')).toHaveCount(0);
 const exit=scene(page).getByRole('region',{name:'Emergency exit'});await exit.getByRole('button',{name:'Leave via emergency route',exact:true}).click();await finishAction(page);await openPanel(page,'rook');
 const ending=page.getByRole('region',{name:'How your journey ended'});await expect(ending).toBeVisible();await expect(ending).toContainText('Thud is safe at the surface.');await expect(ending).toContainText('Milo unfolds his map');await page.screenshot({path:info.outputPath('literal-personal-ending-viewport.png')});if(info.project.name==='desktop-chromium')await ending.screenshot({path:info.outputPath('literal-personal-ending.png')});
 expect((await read(page)).won).toBe(true);expect(await page.evaluate(ks=>ks.map(k=>localStorage.getItem(k)),keys)).toEqual(keys.map(()=>old));expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(errors).toEqual([]);
});
