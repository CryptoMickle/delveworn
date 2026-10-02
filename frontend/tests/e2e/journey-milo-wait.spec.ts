import {test,expect} from '@playwright/test';
import {miloWaitSave,waitThenArchive} from '../fixtures/milo-wait';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {compose,finishAction,closePanel,travelTo} from './journey-navigation';

test('Milo waits in the stores while you explore, survives reload, and rejoins when called locally',async({page},info)=>{
 test.setTimeout(120000);const save=miloWaitSave(),before=restoreSave(save)!,spot=roomLayout(before).pointFor('milo');let calls=0;const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({key,value,main})=>{if(!localStorage.getItem(key))localStorage.setItem(key,value);localStorage.setItem(main,'unrelated-journey-untouched');},{key:EXPEDITION_SAVE_KEY,value:JSON.stringify(save),main:SAVE_KEY});
 await page.route('**/api/living-dungeon/journey',async route=>{calls++;const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await route.fulfill({json:{source:'ai',runId:w.runId,revision:w.turn,requestId:b.requestId,proposal:waitThenArchive}});});
 await page.goto('/living-dungeon/adventure');const room=page.getByRole('group',{name:/^Room floor/}),milo=room.locator('[data-person-id="milo"]');await expect(milo).toBeVisible();
 await compose(page,'Milo, wait here while I go to the Listening Archive.');await finishAction(page);await closePanel(page);await expect(room.getByRole('button',{name:'Inspect Miss Morgue (Witness)',exact:true})).toBeVisible();await expect(milo).toHaveCount(0);
 await expect(page.getByLabel("Milo's company")).toContainText('Milo is waiting in Kevin');await expect(page.getByRole('button',{name:'Milo, follow me',exact:true})).toHaveCount(0);
 let value=await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY);expect(restoreSave(JSON.parse(value!))!.turn).toBe(before.turn+2);await page.reload();await expect(milo).toHaveCount(0);await expect(page.getByLabel("Milo's company")).toContainText('Milo is waiting in Kevin');expect(await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY)).toBe(value);
 await travelTo(page,"Return to Kevin’s Stores");await finishAction(page);await closePanel(page);await expect(milo).toBeVisible();await expect(page.getByLabel("Milo's company")).toContainText('Milo is waiting here.');value=await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY);expect(roomLayout(restoreSave(JSON.parse(value!))!).pointFor('milo')).toEqual(spot);
 await room.evaluate(async node=>{const bg=getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];await Promise.all([...new Set([...Array.from(node.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal),...(bg?[bg]:[])])].map(async src=>{const image=new Image();image.src=src;await image.decode();}));await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
 await page.screenshot({path:info.outputPath('milo-still-waiting.png'),fullPage:false});
 await page.getByLabel("Milo's company").getByRole('button',{name:'Milo, follow me',exact:true}).click();await finishAction(page);await closePanel(page);await expect(page.getByLabel("Milo's company")).toContainText('Milo is following you.');
 // The visible Wait here control uses the new independent waiting order too.
 await page.getByLabel("Milo's company").getByRole('button',{name:'Milo, wait here',exact:true}).click();await finishAction(page);await closePanel(page);value=await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY);expect(restoreSave(JSON.parse(value!))!.miloWaiting?.room).toBe(1);
 expect(calls).toBe(1);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('unrelated-journey-untouched');expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
