import {test,expect} from '@playwright/test';
import live from '../fixtures/milo-home-live.json';
import {miloHomeSave} from '../fixtures/milo-home';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {compose,finishAction,closePanel} from './journey-navigation';

test('Milo leaves visibly before the player returns alone; reload keeps him safely home',async({page},info)=>{
 test.setTimeout(120000);const save=miloHomeSave(),before=restoreSave(save)!;let calls=0;const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({key,value,main})=>{if(!localStorage.getItem(key))localStorage.setItem(key,value);localStorage.setItem(main,'unrelated-journey-untouched');},{key:EXPEDITION_SAVE_KEY,value:JSON.stringify(save),main:SAVE_KEY});
 await page.route('**/api/living-dungeon/journey',async route=>{calls++;const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await route.fulfill({json:{source:'ai',runId:w.runId,revision:w.turn,requestId:b.requestId,proposal:live.proposal}});});
 await page.goto('/living-dungeon/adventure');const room=page.getByRole('group',{name:/^Room floor/}),milo=room.locator('[data-person-id="milo"]');
 await expect(milo).toBeVisible();await compose(page,'tell milo to go home and return to witness');
 const controls=page.getByLabel('Room playback');await controls.getByRole('button',{name:'Pause',exact:true}).click();await closePanel(page);
 await expect(milo).toBeVisible();await expect(room.locator('[data-room-event="approach"]')).toContainText('Milo');
 await controls.getByRole('button',{name:'Next',exact:true}).click();await expect(room).toContainText('Milo reaches the surface safely.');await expect(milo).toHaveCount(0);
 await expect(room.getByRole('button',{name:"Inspect The Chairman Below (Echo)",exact:true})).toBeVisible();
 await room.evaluate(async node=>{const bg=getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];await Promise.all([...new Set([...Array.from(node.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal),...(bg?[bg]:[])])].map(async src=>{const image=new Image();image.src=src;await image.decode();}));await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
 await room.screenshot({path:info.outputPath('milo-home-player-stays.png')});
 await finishAction(page);await closePanel(page);await expect(room.getByRole('button',{name:"Inspect Miss Morgue (Witness)",exact:true})).toBeVisible();await expect(milo).toHaveCount(0);
 const value=await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY),after=restoreSave(JSON.parse(value!))!;expect(after.room).toBe(2);expect(after.turn).toBe(before.turn+2);expect(after.miloHome).toBeTruthy();expect(after.won).toBe(false);expect(calls).toBe(1);
 await page.reload();await expect(room.getByRole('button',{name:"Inspect Miss Morgue (Witness)",exact:true})).toBeVisible();await expect(milo).toHaveCount(0);
 await expect(page.getByLabel('Room conditions')).toContainText('Milo is safe at home.');
 expect(await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY)).toBe(value);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('unrelated-journey-untouched');expect(errors).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await room.screenshot({path:info.outputPath('returned-alone-to-witness.png')});
});
