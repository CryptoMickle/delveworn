import {test,expect,type Page} from '@playwright/test';
import recorded from '../fixtures/ownership-followup.json';
import {expandedSave,expandedStep,unlock} from '../fixtures/expanded-journey';
import {effect as e,proposal as p} from '../fixtures/journey';
import {restoreSave,SAVE_KEY,GUIDE_SAVE_KEY,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {compose,finishAction,openPanel,closePanel,travelTo,onPhone} from './journey-navigation';
async function roomArtReady(page:Page){
 await page.getByLabel('The room as it is now').evaluate(async room=>{
  await Promise.all([...room.querySelectorAll('img')].map(img=>img.decode()));
  const painting=room.querySelector('[data-light]');
  const url=painting&&getComputedStyle(painting).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
  if(url){const image=new Image();image.src=url;await image.decode();}
 });
}
const read=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY))!))!;
test('changing a returned hammer loan into a key gift preserves both histories through the alcove and reload',async({page},info)=>{
 test.setTimeout(90000);
 const initial=expandedStep(expandedSave('stores'),p([e({kind:'promise',target:'kevin',name:'return-item',materials:['hammer'],text:'I will return your hammer.'}),e({kind:'move',target:'hammer',place:'player'})],{risk:'uncertain'}));
 await page.addInitScript(({save,key,other})=>{
  if(!sessionStorage.getItem('ownership-seeded')){localStorage.setItem(key,JSON.stringify(save));for(const k of other)localStorage.setItem(k,'preserved-'+k);sessionStorage.setItem('ownership-seeded','yes');}
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{save:initial,key:EXPEDITION_SAVE_KEY,other:[SAVE_KEY,GUIDE_SAVE_KEY,SIDE_SAVE_KEY]});
 // Captured real English AI replies; browser replay makes no new model requests.
 const actions=[...recorded.map(r=>r.proposal as Proposal),unlock];let calls=0;
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
  return route.fulfill({json:{source:'ai',proposal:actions[calls++],revision:w.turn,runId:w.runId,requestId:b.requestId}});
 });
 await page.goto('/living-dungeon/adventure');await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await compose(page,recorded[0].text);await finishAction(page);
 let w=await read(page);expect(w.things.find(t=>t.id==='hammer')!.place).toBe('kevin');expect(w.living!.debts.find(d=>d.item==='hammer')!.status).toBe('kept');expect(w.living!.debts.find(d=>d.item==='supply-key')!.status).toBe('active');
 await compose(page,recorded[1].text);await finishAction(page);w=await read(page);expect(itemOwner(w,'supply-key')).toBe('player');expect(w.living!.debts.find(d=>d.item==='supply-key')!.status).toBe('released');
 await openPanel(page,'things');
 if(onPhone(page))await page.getByRole('button',{name:/^Supply key /}).last().click();
 else await page.getByLabel('Find a person or object').selectOption('supply-key');
 await expect(page.getByRole('heading',{name:'Supply key',exact:true})).toBeVisible();
 await expect(page.getByText(/Kevin is willing to lend it; a return promise still matters/)).toHaveCount(0);
 await expect(page.getByText(/Gift from Quartermaster Kevin. Yours to keep./).last()).toBeVisible();await page.screenshot({path:info.outputPath('key-gift.png'),fullPage:!onPhone(page)});
 await compose(page,'Open the supply hatch with my key.');await finishAction(page);
 await travelTo(page,'Visit the supply alcove');await finishAction(page);expect((await read(page)).room).toBe(5);
 await travelTo(page,'Return to Kevin’s Stores');await finishAction(page);await closePanel(page);
 w=await read(page);expect(w.room).toBe(1);expect(itemOwner(w,'supply-key')).toBe('player');expect(w.things.find(t=>t.id==='supply-key')!.place).toBe('player');expect(w.living!.debts.find(d=>d.item==='supply-key')!.status).toBe('released');expect(w.living!.debts.find(d=>d.item==='hammer')!.status).toBe('kept');
 expect(w.things.find(t=>t.id==='hammer')!.place).toBe('kevin');expect(itemOwner(w,'hammer')).toBe('kevin');
 const stored=await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe(stored);
 await roomArtReady(page);await openPanel(page,'journal');const memories=page.getByRole('region',{name:'Tilly’s lasting memories'});await expect(memories).toContainText('Released by agreement');await memories.getByText('Promises to people',{exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('returned-and-released.png'),fullPage:!onPhone(page)});
 for(const key of [SAVE_KEY,GUIDE_SAVE_KEY,SIDE_SAVE_KEY])expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('preserved-'+key);
 expect(calls).toBe(3);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
