import {test,expect,type Page} from '@playwright/test';
import {newExpandedSave,EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {SAVE_KEY,GUIDE_SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,closePanel,openPanel,onPhone} from './journey-navigation';
const trade=p([e({kind:'agreement',target:'gary',name:'trade',materials:['cheese','key']})],{risk:'uncertain',understanding:'Trade your cheese for Gary’s key.'});
const advice=p([e({kind:'reflect',target:'player',text:'Gary declined the trade. You still have your cheese; he still has the key. Try another offer or a distraction.'})]);
const read=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY))!))!;
test('a refused trade keeps both items; advice is free; retry visibly exchanges them and survives reload',async({page},info)=>{
 test.setTimeout(90000);
 await page.addInitScript(({save,key,main,practice})=>{
  if(!sessionStorage.getItem('freeplay-seeded')){localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'main-preserved');localStorage.setItem(practice,'practice-preserved');sessionStorage.setItem('freeplay-seeded','yes');}
  (window as unknown as {testRoll:number}).testRoll=99;
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill((window as unknown as {testRoll:number}).testRoll===99?0xffffffff:0);return a;}) as typeof crypto.getRandomValues;
 },{save:newExpandedSave(),key:EXPEDITION_SAVE_KEY,main:SAVE_KEY,practice:GUIDE_SAVE_KEY});
 let i=0;await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:[trade,advice,trade][i++],revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/adventure');await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await compose(page,'My cheese for his key.');await finishAction(page);expect((await read(page)).turn).toBe(1);expect(itemOwner(await read(page),'key')).toBe('gary');expect((await read(page)).things.find(t=>t.id==='cheese')!.place).toBe('player');
 await compose(page,'What happened? Just explain.');await finishAction(page);expect((await read(page)).turn).toBe(1);
 await openPanel(page,'rook');await expect(page.getByLabel('Describe your action and what you hope it will do.')).toHaveValue('');await expect(page.getByText('TILLY NEEDS A DETAIL · NOTHING HAS HAPPENED',{exact:true})).toHaveCount(0);
 await page.evaluate(()=>{(window as unknown as {testRoll:number}).testRoll=0;});
 await compose(page,'Try that trade again.');await finishAction(page);await closePanel(page);const w=await read(page);expect(w.turn).toBe(2);expect(itemOwner(w,'key')).toBe('player');expect(itemOwner(w,'cheese')).toBe('gary');
 await page.screenshot({path:info.outputPath('trade-room.png'),fullPage:!onPhone(page)});
 await openPanel(page,'journal');await page.getByText('Important events',{exact:true}).click();await expect(page.getByRole('region',{name:'Journey memories'})).toContainText('You traded Wrapped cheese');
 await page.getByRole('region',{name:'Journey memories'}).locator('details').filter({has:page.getByText('Important events',{exact:true})}).getByText(/You traded Wrapped cheese/).scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('trade-journal.png'),fullPage:!onPhone(page)});
 const saved=await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY);await page.reload();expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe(saved);expect(itemOwner(await read(page),'key')).toBe('player');
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('main-preserved');expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe('practice-preserved');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
