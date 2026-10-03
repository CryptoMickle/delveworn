import {test,expect,type Page} from '@playwright/test';
import {newOpeningSave} from '../../app/living-dungeon/journey/side-trip';
import {restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {OPENING_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,closePanel,finishAction} from './journey-navigation';
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const player=(page:Page)=>scene(page).locator('[data-person-id="player"]');
test('sheathing is visible while walking both ways and a sword attack actually draws again',async({page},info)=>{
 test.setTimeout(140_000);const save={...newOpeningSave(),runId:'stance-browser-'+info.project.name},errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const plans:Proposal[]=[p([e({kind:'sword',target:'player',name:'sheathe'})]),p([e({kind:'strike',target:'gary'})],{risk:'uncertain'})];
 await page.addInitScript(({save,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{save,key:OPENING_SAVE_KEY});
 await page.route('**/api/living-dungeon/**',async route=>{if(!route.request().url().endsWith('/journey'))return route.abort();const b=route.request().postDataJSON(),proposal=plans.shift();expect(proposal).toBeTruthy();await route.fulfill({json:{source:'ai',proposal,revision:restoreSave(b.save)!.turn,runId:b.save.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();await compose(page,'Sheathe my sword.');await finishAction(page);await closePanel(page);
 await expect(player(page).locator('[data-sword-stance="sheathed"]')).toBeVisible();await expect(page.getByRole('region',{name:'Your health and combat'})).toContainText('Sword sheathed');
 const floor=scene(page).getByRole('group',{name:'Room floor. Tap clear floor to walk. Use arrow keys or WASD when focused.',exact:true});
 const box=await floor.boundingBox();expect(box).toBeTruthy();
 for(const [label,x,y] of [['south',.45,.83],['north',.23,.30]] as const){
  await floor.click({position:{x:box!.width*x,y:box!.height*y}});
  await expect(player(page)).toHaveAttribute('data-walking','true');
  await expect(player(page).locator('[data-sword-stance="sheathed"]')).toBeVisible();
  await scene(page).screenshot({path:info.outputPath(`sheathed-walking-${label}.png`)});
  await expect(player(page)).not.toHaveAttribute('data-walking','true',{timeout:15_000});
 }
 const raw=await page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY);expect(restoreSave(JSON.parse(raw!))!.swordSheathed).toBe(true);await page.reload();await expect(player(page).locator('[data-sword-stance="sheathed"]')).toBeVisible();
 await compose(page,'Draw my sword and strike Gary.');await finishAction(page);await closePanel(page);
 await expect(player(page).locator('[data-sword-stance="sheathed"]')).toHaveCount(0);const after=restoreSave(JSON.parse((await page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY))!))!;expect(after.swordSheathed).toBeUndefined();expect(after.combat?.health.gary).toBe(7);expect(after.turn).toBe(2);expect(errors).toEqual([]);await scene(page).screenshot({path:info.outputPath('sword-drawn-for-strike.png')});
});
