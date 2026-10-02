import {test,expect} from '@playwright/test';
import {expandedSave} from '../fixtures/expanded-journey';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {proposal,effect} from '../fixtures/journey';
import {compose,finishAction,closePanel} from './journey-navigation';
for(const [stage,id,name]of [['archive','witness','Miss Morgue (Witness)'],['echo','echo','The Chairman Below (Echo)']] as const){
 test(`${name} keeps identity through inspection, speech and reload`,async({page},info)=>{
  test.setTimeout(120000);const save=expandedSave(stage,false),original=JSON.stringify(save);let calls=0;const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({key,main,value})=>{if(!localStorage.getItem(key))localStorage.setItem(key,value);localStorage.setItem(main,'other-journey-preserved');},{key:EXPEDITION_SAVE_KEY,main:SAVE_KEY,value:original});
  await page.route('**/api/living-dungeon/journey',async route=>{calls++;const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await route.fulfill({json:{source:'ai',runId:w.runId,revision:w.turn,requestId:b.requestId,proposal:proposal([effect({kind:'say',target:id,text:'The gate is still closed. Tell me what you have in mind.'})])}});});
  await page.goto('/living-dungeon/adventure');const room=page.getByRole('group',{name:/^Room floor/}),figure=room.getByRole('button',{name:`Inspect ${name}`,exact:true});
  await expect(figure).toBeVisible();await expect(room.locator(`[data-label-for="${id}"]`)).toContainText(name.split(' (')[0]);
  await expect(room.locator(`[data-label-for="${id}"]`)).toContainText(id==='echo'?'(Echo)':'(Witness)');
  await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY)).toBe(original);
  await room.evaluate(async node=>{const bg=getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];await Promise.all([...new Set([...Array.from(node.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal),...(bg?[bg]:[])])].map(async src=>{const image=new Image();image.src=src;await image.decode();}));await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
  if(id==='echo')await expect(figure.locator('image[href="/monsters/boss-4-chairman-below-sprite-v2.webp"]')).toHaveCount(1);
  await room.screenshot({path:info.outputPath(`${id}-room.png`)});await figure.screenshot({path:info.outputPath(`${id}-cutout.png`)});
  await figure.click();await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();await expect(page.getByRole('img',{name:`Portrait of ${name}`,exact:true})).toBeVisible();
  await closePanel(page);await compose(page,`Ask ${name.split(' (')[0]} about the gate.`);
  const playback=page.getByLabel('Room playback');await playback.getByRole('button',{name:'Pause',exact:true}).click();await closePanel(page);
  for(let step=0;step<8&&!(await room.locator('[data-room-event="speech"]').isVisible());step++)await playback.getByRole('button',{name:'Next',exact:true}).click();
  await expect(room.locator('[data-room-event="speech"] b')).toHaveText(name);await finishAction(page);await closePanel(page);
  expect(calls).toBe(1);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('other-journey-preserved');
  const after=await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY);await page.reload();await expect(figure).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY)).toBe(after);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(errors).toEqual([]);
 });
}
