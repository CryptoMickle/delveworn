import {test,expect} from '@playwright/test';
import {heartSave} from '../fixtures/heart-journey';
import {HEART_SAVE_KEY,SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {sealAuthority} from '../../app/living-dungeon/journey/heart-rules';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,closePanel,openPanel} from './journey-navigation';
test('Overseer hands over the seal, inventory and reload agree, original saves remain intact',async({page},info)=>{
 test.setTimeout(240000);const save=heartSave(10),raw=JSON.stringify(save),before=restoreSave(save)!;const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));let calls=0;
 await page.addInitScript(({key,raw,other})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);localStorage.setItem(other,'preserved-independent-journey');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:HEART_SAVE_KEY,raw,other:SAVE_KEY});
 await page.route('**/api/living-dungeon/journey',async route=>{
  calls++;const b=route.request().postDataJSON();expect(b.text).toBe('take seal from overseer');
  await route.fulfill({json:{source:'ai',runId:before.runId,revision:before.turn,requestId:b.requestId,proposal:p([e({kind:'agreement',target:'overseer',name:'handover',materials:['control-seal']})],{risk:'uncertain',understanding:'Ask the Overseer to hand over the control seal.',assumption:'He keeps ownership and may refuse.',reason:'If he agrees, the seal goes into your satchel.'})}});
 });
 await page.goto('/living-dungeon/heart');const room=page.getByRole('group',{name:/^Room floor/});await expect(room.locator('[data-person-id="overseer"]')).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY)).toBe(raw);
 await compose(page,'take seal from overseer');await finishAction(page);await closePanel(page);
 const saved=await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY),next=JSON.parse(saved!),world=restoreSave(next)!;
 expect(world.turn).toBe(before.turn+1);expect(next.entries.slice(0,save.entries.length)).toEqual(save.entries);expect(world.things.find(t=>t.id==='control-seal')!.place).toBe('player');expect(itemOwner(world,'control-seal')).toBe('overseer');expect(sealAuthority(world)).toBe(true);expect(world.combat).toEqual(before.combat);
 await openPanel(page,'things');const item=page.getByRole('button',{name:/^Control seal Your satchel/});await expect(item).toBeVisible();await expect(item).toContainText('Belongs to The Overseer.');await item.screenshot({path:info.outputPath('seal-in-satchel.png')});await closePanel(page);
 await page.reload();await expect(room.locator('[data-person-id="overseer"]')).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY)).toBe(saved);
 await room.evaluate(async floor=>{const bg=getComputedStyle(floor).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];await Promise.all([...new Set([...Array.from(floor.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal),...(bg?[bg]:[])])].map(async src=>{const image=new Image();image.src=src;await image.decode();}));await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('seal-handover-room.png')});
 expect(calls).toBe(1);expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('preserved-independent-journey');
});
