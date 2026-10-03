import {test,expect,type Page} from '@playwright/test';
import {restoreSave,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {vitality} from '../../app/living-dungeon/journey/combat';
import {burningPerson} from '../../app/living-dungeon/journey/projectiles';
import {OPENING_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {echoReserveSave} from '../fixtures/echo-reserve';
import {wait} from '../fixtures/journey';
import {torchThrow} from '../fixtures/projectiles';
import {compose,finishAction,closePanel,openPanel,travelTo} from './journey-navigation';
const keys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY];
const oldRaw=JSON.stringify({...newHeartSave(),runId:'reserve-historical-preserved'});
const raw=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY);
const read=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const scene=(page:Page)=>page.getByLabel('The room as it is now');
async function seed(page:Page,initial:Save,plans:Proposal[]){
 await page.addInitScript(({initial,keys,key,oldRaw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(initial));for(const k of keys)if(!localStorage.getItem(k))localStorage.setItem(k,oldRaw);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{initial,keys,key:OPENING_SAVE_KEY,oldRaw});
 await page.route('**/api/living-dungeon/**',async route=>{if(!route.request().url().endsWith('/journey'))return route.abort();const b=route.request().postDataJSON(),w=restoreSave(b.save)!;const proposal=plans.shift();expect(proposal).toBeTruthy();await route.fulfill({json:{source:'ai',proposal,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();
 if(restoreSave(initial)!.reports.some(r=>r.kind==='fire'&&r.status==='sent')){await openPanel(page,'journal');const knowledge=page.getByRole('region',{name:'What Echo knows'});await expect(knowledge).toContainText('response has not been seen');await expect(knowledge).not.toContainText('jug');await closePanel(page);}
 await travelTo(page,'Explore Echo’s Threshold');await finishAction(page);await closePanel(page);
 expect((await read(page)).room).toBe(3);
}
async function preserve(page:Page){const saved=await raw(page);await page.reload();await expect(scene(page)).toBeVisible();expect(await raw(page)).toBe(saved);expect(await page.evaluate(ks=>ks.map(k=>localStorage.getItem(k)),keys)).toEqual(keys.map(()=>oldRaw));expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}
test('delivered fire report leads to visible finite preparation and one actual extinguishing',async({page},info)=>{
 test.setTimeout(150_000);await seed(page,echoReserveSave('delivered'),[wait,torchThrow]);
 await expect(scene(page).locator('[data-scene-target="echo-water"]')).toBeVisible();
 await expect(page.getByLabel('Echo’s preparations')).not.toContainText('Smoke-proof');
 const first=await read(page),point=first.things.find(t=>t.id==='echo-water')!.position;
 expect(first.things.find(t=>t.id==='echo-water')!.water).toBe(1);
 await compose(page,'Wait and watch what Echo does.');
 const controls=page.getByLabel('Room playback');await expect(controls).toBeVisible();const pause=controls.getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.click();await closePanel(page);
 let moved=false;for(let n=0;n<40&&await scene(page).locator('[data-room-event]').count();n++){if(await scene(page).locator('[data-person-id="echo"][data-reaction="approach"]').count()){moved=true;await scene(page).screenshot({path:info.outputPath('echo-prepares-reserve.png')});}await controls.getByRole('button',{name:'Next',exact:true}).click();}
 expect(moved,'Echo must visibly approach his finite jug').toBe(true);
 const prepared=await read(page);expect(prepared.things.find(t=>t.id==='echo-water')!.water).toBe(1);expect(prepared.things.find(t=>t.id==='echo-water')!.position).not.toEqual(point);
 await openPanel(page,'journal');const knowledge=page.getByRole('region',{name:'What Echo knows'});await expect(knowledge).toContainText(/report|water/i);await expect(knowledge).not.toContainText('Smoke gives no extra cover');await closePanel(page);
 await compose(page,'Grab the wall torch and throw it at Echo.');await expect(controls).toBeVisible();if(await pause.isVisible())await pause.click();await closePanel(page);
 let burningShown=false,quenchShown=false;
 for(let n=0;n<50&&await scene(page).locator('[data-room-event]').count();n++){
  if(await scene(page).locator('[data-room-event="fire"]').count()&&await scene(page).locator('[data-burning-person="echo"]').count())burningShown=true;
  if(await scene(page).locator('[data-room-event="wet"]').count()){quenchShown=true;await expect(scene(page).locator('[data-burning-person="echo"]')).toHaveCount(0);await expect(scene(page).locator('[data-object-label="echo-water"]')).toContainText('EMPTY RESERVE');await expect.poll(async()=>{
    const badge=await page.getByLabel('Echo’s preparations').boundingBox(),name=await scene(page).locator('[data-label-for="player"]').boundingBox();
    return !!badge&&!!name&&badge.x<name.x+name.width&&badge.x+badge.width>name.x&&badge.y<name.y+name.height&&badge.y+badge.height>name.y;
   },{message:'The reserve badge must not cover the player name'}).toBe(false);
   await scene(page).screenshot({path:info.outputPath('echo-uses-water-within-reach.png')});}
  await controls.getByRole('button',{name:'Next',exact:true}).click();
 }
 expect(burningShown,'The flame must visibly catch before Echo quenches it').toBe(true);expect(quenchShown,'Water use must be shown before retaliation').toBe(true);
 const after=await read(page);expect(after.things.find(t=>t.id==='echo-water')!.water).toBe(0);expect(vitality(after,'echo').health).toBe(vitality(prepared,'echo').health-4);expect(burningPerson(after,'echo')).toBe(false);expect(after.things.find(t=>t.id==='echo')!.tags).not.toContain('wet');
 await expect(scene(page).locator('[data-object-label="echo-water"]')).toContainText('EMPTY RESERVE');await expect(page.getByLabel('Echo’s preparations')).not.toContainText('Smoke-proof');
 await scene(page).screenshot({path:info.outputPath('reserve-spent.png')});await preserve(page);
});
test('stopped fire report leaves the same jug without giving Echo report knowledge',async({page},info)=>{
 test.setTimeout(120_000);await seed(page,echoReserveSave('stopped'),[wait]);const before=await read(page);expect(before.reports.some(r=>r.kind==='fire'&&r.status==='stopped')).toBe(true);expect(before.reports.some(r=>r.kind==='fire'&&r.status==='sent')).toBe(false);
 await expect(scene(page).locator('[data-scene-target="echo-water"]')).toBeVisible();await expect(page.getByLabel('Echo’s preparations')).not.toBeVisible();
 await compose(page,'Wait one turn.');await finishAction(page);await closePanel(page);const after=await read(page);expect(after.things.find(t=>t.id==='echo-water')).toEqual(before.things.find(t=>t.id==='echo-water'));
 await scene(page).screenshot({path:info.outputPath('report-stopped-reserve-untouched.png')});await preserve(page);
});
