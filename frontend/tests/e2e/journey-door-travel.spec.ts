import {test,expect,type Page} from '@playwright/test';
import {SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {SIDE_SAVE_KEY,newSideSave} from '../../app/living-dungeon/journey/side-trip';
import {doorTravelSave} from '../fixtures/door-travel';
import live from '../fixtures/door-travel-live.json';
import {effect,proposal} from '../fixtures/journey';
import {compose,finishAction,travelTo,closePanel} from './journey-navigation';
const read=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),SIDE_SAVE_KEY))!))!;
async function setup(page:Page,save:Save){
 await page.addInitScript(({key,save,main})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'another-journey-untouched');},{key:SIDE_SAVE_KEY,save,main:SAVE_KEY});
 await page.goto('/living-dungeon/side-trip');
}
test('one request opens and enters; navigation opens the return latch without another question',async({page},info)=>{
 test.setTimeout(120000);const save=doorTravelSave(),before=restoreSave(save)!;let calls=0;const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/living-dungeon/journey',async route=>{
  const b=route.request().postDataJSON(),w=restoreSave(b.save)!;calls++;
  await route.fulfill({json:{source:'ai',proposal:calls===1?live[0].proposal:proposal([effect({kind:'tag',target:'alcove-return',tag:'open',enabled:false})]),runId:w.runId,revision:w.turn,requestId:b.requestId,message:''}});
 });
 await setup(page,save);await compose(page,'open and enter alcove');
 const controls=page.getByLabel('Room playback'),room=page.getByRole('group',{name:/^Room floor/});
 await controls.getByRole('button',{name:'Pause',exact:true}).click();await closePanel(page);
 await expect(page.getByRole('button',{name:'Inspect Supply hatch',exact:true})).toBeVisible();
 await controls.getByRole('button',{name:'Next',exact:true}).click();await expect(room).toContainText('Opened');
 await expect(page.getByRole('button',{name:'Inspect Supply hatch',exact:true})).toBeVisible();
 await room.screenshot({path:info.outputPath('hatch-opens-before-leaving.png')});
 await controls.getByRole('button',{name:'Next',exact:true}).click();await expect(room).toContainText('Milo Wrongturn approaches Supply hatch.');
 await finishAction(page);await expect(page.getByRole('button',{name:'Inspect Hatch to Kevin’s stores',exact:true})).toBeVisible();
 expect((await read(page)).room).toBe(5);expect((await read(page)).turn).toBe(before.turn+2);expect(calls).toBe(1);
 await room.evaluate(async node=>{
  const background=getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const sources=[...Array.from(node.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal),...(background?[background]:[])];
  await Promise.all([...new Set(sources)].map(async src=>{const i=new Image();i.src=src;await i.decode();}));
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
 });
 await room.screenshot({path:info.outputPath('arrived-in-alcove.png')});
 const arrived=await read(page);await page.reload();expect(await read(page)).toEqual(arrived);
 await compose(page,'Close the hatch.');await finishAction(page);await travelTo(page,'Return to Kevin’s Stores');await finishAction(page);await closePanel(page);
 expect((await read(page)).room).toBe(1);expect((await read(page)).turn).toBe(before.turn+5);expect(calls).toBe(2);
 const final=await read(page);await page.reload();expect(await read(page)).toEqual(final);
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('another-journey-untouched');expect(errors).toEqual([]);
});
test('a locked hatch without a key explains the obstacle and spends no turn',async({page})=>{
 const save=newSideSave();let calls=0;await page.route('**/api/living-dungeon/journey',route=>{calls++;return route.abort();});
 await setup(page,save);await travelTo(page,'Visit the supply alcove');
 await expect(page.getByText('The supply hatch needs Kevin’s supply key, or an intact metal tool or crafted lever that you or Milo carry.',{exact:true}).first()).toBeVisible();
 expect((await read(page)).turn).toBe(0);expect((await read(page)).room).toBe(1);expect(calls).toBe(0);
});
