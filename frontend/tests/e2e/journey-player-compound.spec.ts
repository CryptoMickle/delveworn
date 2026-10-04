import {test,expect} from '@playwright/test';
import {restoreSave} from '../../app/living-dungeon/journey/engine';
import {newCampaignSave} from '../../app/living-dungeon/journey/side-trip';
import {CAMPAIGN_SAVE_KEY,HEART_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {planIntegratedSave} from '../fixtures/plan-integrated';
import {effect,proposal} from '../fixtures/journey';
import {compose,finishAction,onPhone} from './journey-navigation';

const refusal='I note the food and the vow, but neither changes my duty. The onward door remains closed.';
const attempt='Give Milo my cheese, promise not to harm anyone here, and ask Miss Morgue to let us pass.';
const plan=proposal([
 effect({kind:'move',target:'cheese',place:'milo'}),
 effect({target:'player',text:'Then witness this: Milo has my cheese. I promise not to harm anyone in your archive. Miss Morgue, will you let us pass on that promise?'}),
 effect({target:'witness',text:refusal}),
]);

test('giving food does not obscure refused passage, then the record reveals the useful clasp clue',async({page},info)=>{
 test.setTimeout(90000);
 const initial={...newCampaignSave(),runId:'player-compound-ui',entries:structuredClone(planIntegratedSave('archive-closed').entries.slice(0,-1))};
 await page.addInitScript(({key,save,older})=>{
  localStorage.setItem(key,JSON.stringify(save));
  localStorage.setItem(older,'protected older journey');
 },{key:CAMPAIGN_SAVE_KEY,save:initial,older:HEART_SAVE_KEY});
 let requests=0;const unexpected:string[]=[];
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey')){unexpected.push(route.request().url());return route.abort();}
  requests++;const body=route.request().postDataJSON(),world=restoreSave(body.save)!;
  await route.fulfill({json:{source:'ai',proposal:plan,revision:world.turn,runId:world.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/campaign');
 await compose(page,attempt);await finishAction(page);
 const receipt=page.getByLabel('Room outcome',{exact:true});
 await expect(receipt).toContainText('Wrapped cheese is now with Milo.');
 await expect(receipt).toContainText(refusal);
 await expect(receipt).not.toContainText('It worked');
 if(onPhone(page)){
  await expect(page.getByRole('button',{name:'Close panel',exact:true})).not.toBeVisible();
  const dock=page.getByRole('navigation',{name:'Room actions'});
  for(const name of ['Write to Tilly','Things','Journal']){
   const box=(await dock.getByRole('button',{name,exact:true}).boundingBox())!;
   expect(box.y).toBeGreaterThanOrEqual(0);
   expect(box.y+box.height).toBeLessThanOrEqual(page.viewportSize()!.height+1);
  }
 }
 else await expect(page.getByRole('region',{name:'Latest result'}).locator('details')).not.toHaveAttribute('open','');
 await receipt.scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('food-and-refusal-closed.png')});
 const clipped=await receipt.evaluate(element=>{
  const text=element.querySelector(':scope > span')??element.querySelector(':scope > p');
  return text ? text.scrollHeight>text.clientHeight+1 : true;
 });
 expect(clipped,'The displayed receipt must not cut the refusal off after the food transfer.').toBe(false);
 const saved=await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY);
 const after=restoreSave(JSON.parse(saved!))!;
 expect(after.things.find(thing=>thing.id==='cheese')!.place).toBe('milo');
 expect(after.things.find(thing=>thing.id==='archive-door')!.tags).not.toContain('open');
 await page.getByRole('button',{name:'Inspect Dated custody record',exact:true}).click();
 await expect(page.getByRole('button',{name:'Ask Milo to hold the gate with this',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Read and keep in journal · no turn',exact:true}).click();
 const knowledge=page.getByLabel('What you learned',{exact:true});
 await expect(knowledge).toContainText('lever clasp, not a key lock');
 await expect(knowledge).toContainText('sturdy metal tool or working lever');
 await knowledge.scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('archive-clasp-clue.png')});
 expect(restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY))!))!.turn).toBe(after.turn);
 expect(requests).toBe(1);expect(unexpected).toEqual([]);
 expect(await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY)).toBe('protected older journey');
});
