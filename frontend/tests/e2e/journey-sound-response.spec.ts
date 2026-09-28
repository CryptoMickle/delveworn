import {test,expect,type Page} from '@playwright/test';
import historical from '../fixtures/journey-v9-sound.json';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../../app/living-dungeon/journey/navigation';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,actionStarted,finishAction,closePanel} from './journey-navigation';
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const feet=(page:Page)=>scene(page).locator('[data-person-id="witness"]').evaluate(el=>({left:parseFloat((el as HTMLElement).style.left),top:parseFloat((el as HTMLElement).style.top)}));
for(const kind of ['trigger','sound'] as const)test(`standalone ${kind} has one Witness route, kept after playback and reload`,async({page},info)=>{
 const save=historical.find(f=>f.name==='corrected-lure')!.save as unknown as Save,before=restoreSave(save)!,from=roomLayout(before).pointFor('witness'),id=before.things.find(t=>t.name==='Bell lure')!.id;
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'sound-main-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:p([e({kind,target:id})],{risk:'uncertain'}),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/learn');await expect(scene(page)).toBeVisible();expect(await raw(page)).toBe(JSON.stringify(save));
 await compose(page,'Ring den.');await actionStarted(page);const controls=page.getByLabel('Room playback');await controls.getByRole('button',{name:'Pause',exact:true}).click();
 for(let i=0;i<30;i++){
  if(await scene(page).locator('[data-room-event="approach"]').count() && (await scene(page).getByLabel('Room action').innerText()).includes('follows the sound'))break;
  await controls.getByRole('button',{name:'Next',exact:true}).click();
 }
 await expect(scene(page).getByLabel('Room action')).toContainText('follows the sound');await scene(page).screenshot({path:info.outputPath('witness-follows.png')});
 await finishAction(page);await closePanel(page);const saved=(await raw(page))!,up=JSON.parse(saved) as Save,w=restoreSave(up)!,to=roomLayout(w).pointFor('witness');
 expect(up.version).toBe(11);expect(up.soundEntries).toBe(save.entries.length);expect(up.entries.slice(0,save.entries.length)).toEqual(save.entries);expect(floorDistance(from,to)).toBeGreaterThan(1);expect(floorDistance(from,to)).toBeLessThanOrEqual(18.1);expect(w.courier?.phase).toBe('distracted');expect(w.reports[0].status).toBe('pending');
 await expect.poll(async()=>floorDistance(await feet(page),to)).toBeLessThan(.001);await scene(page).screenshot({path:info.outputPath('witness-stays.png')});
 await page.getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(saved);await expect.poll(async()=>floorDistance(await feet(page),to)).toBeLessThan(.001);
 await page.reload();await expect(scene(page)).toBeVisible();expect(await raw(page)).toBe(saved);expect(floorDistance(await feet(page),to)).toBeLessThan(.001);
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('sound-main-preserved');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
