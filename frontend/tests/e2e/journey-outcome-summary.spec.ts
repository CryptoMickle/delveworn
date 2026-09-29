import {test,expect} from '@playwright/test';
import {newLivingSave,GUIDE_SAVE_KEY,SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {interruptedGatePlan,correctedGatePlan} from '../fixtures/interrupted-plan';
import {effect,proposal} from '../fixtures/journey';
import {compose,finishAction,closePanel} from './journey-navigation';
test('the compact outcome shows the final consequence and then the answer, while full details keep the sequence',async({page},info)=>{
 const save=newLivingSave(),plans=[interruptedGatePlan,correctedGatePlan,proposal([
  effect({kind:'say',target:'player',text:'Gary, what do you want in exchange for freeing Milo?'}),
  effect({kind:'say',target:'gary',text:'Bring me cheese and return my key.'})])];
 await page.addInitScript(({save,key,main})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'summary-main-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{save,key:GUIDE_SAVE_KEY,main:SAVE_KEY});
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/learn');
 await compose(page,'Open the gate, wait, then brace it.');await finishAction(page);
 const receipt=page.getByLabel('Room outcome',{exact:true});
 await expect(receipt).toContainText('Plan stopped. Gary closed the gate again.');await expect(receipt).not.toContainText('now open');
 await expect.poll(()=>page.getByLabel('The room as it is now').evaluate(room=>{
  const a=room.querySelector('[data-label-for="player"]')!.getBoundingClientRect(),b=room.querySelector('[data-object-label="door"]')!.getBoundingClientRect();
  return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
 })).toBe(false);

 await page.screenshot({path:info.outputPath('stopped-receipt.png')});
 if(await receipt.getByRole('button',{name:'Full details',exact:true}).count())await receipt.getByRole('button',{name:'Full details',exact:true}).click();else await receipt.click();
 const details=page.locator('details').filter({has:page.locator('summary',{hasText:'Last outcome'})});
 await expect(details).toContainText('Exit gate: now open.');await expect(details).toContainText('Gary shuts the unbraced gate.');
 await closePanel(page);
 await compose(page,'Open the gate and support it immediately.');await finishAction(page);
 await expect(receipt).toContainText('Exit gate is now open.');await expect(receipt).not.toContainText('Plan stopped');
 await compose(page,'Gary, what do you want in exchange for freeing Milo?');await finishAction(page);
 await expect(receipt).toContainText('Gary: “Bring me cheese and return my key.”');await expect(receipt).not.toContainText('what do you want');
 await page.screenshot({path:info.outputPath('answer-receipt.png')});
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('summary-main-preserved');
 const stored=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBe(stored);
});
