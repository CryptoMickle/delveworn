import {test,expect} from '@playwright/test';
import {restoreSave} from '../../app/living-dungeon/journey/engine';
import {CAMPAIGN_SAVE_KEY,HEART_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {effect,proposal} from '../fixtures/journey';
import {campaignSceneSave} from '../fixtures/campaign';
import {compose,finishAction,onPhone,openPanel} from './journey-navigation';

const reply='The key is counted at every shift. It comes back to me, or I answer for it.';
const conversation=proposal([
 effect({target:'player',text:'Gary, why does the key matter so much to you?'}),
 effect({target:'gary',text:reply}),
]);

test('the first desktop idea and submit button fit the player-test screen',async({page},info)=>{
 test.skip(info.project.name!=='desktop-chromium','Desktop layout regression.');
 await page.setViewportSize({width:1265,height:714});
 await page.route('**/api/living-dungeon/**',route=>route.abort());
 await page.goto('/living-dungeon/campaign');
 const input=page.getByLabel('Describe your action and what you hope it will do.');
 const submit=page.getByRole('button',{name:'Try this',exact:true});
 await expect(input).toBeVisible();
 // Do not scroll or focus first: this checks the original reported first screen.
 for(const control of [input,submit]){
  const box=(await control.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y+box.height).toBeLessThanOrEqual(714);
 }
 await expect(page.getByLabel('Your situation')).toContainText('inspector');
 await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:info.outputPath('first-action.png')});
});

test('the substantive reply stays visible while its chronological details stay closed',async({page},info)=>{
 let requests=0;
 await page.addInitScript(({key})=>localStorage.setItem(key,'protected older journey'),{key:HEART_SAVE_KEY});
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  requests++;const body=route.request().postDataJSON(),world=restoreSave(body.save)!;
  await route.fulfill({json:{source:'ai',proposal:conversation,revision:world.turn,runId:world.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/campaign');
 await compose(page,'Gary, why does the key matter so much to you?');
 await finishAction(page);
 const receipt=page.getByLabel('Room outcome',{exact:true});
 await expect(receipt).toContainText(reply);
 if(onPhone(page))await expect(page.getByRole('button',{name:'Close panel',exact:true})).not.toBeVisible();
 await openPanel(page,'rook');
 const latest=page.getByRole('region',{name:'Latest result',exact:true});
 await expect(latest).toContainText(reply);
 await expect(latest.locator('details')).not.toHaveAttribute('open','');
 await expect(latest.locator('details p').first()).not.toBeVisible();
 await expect(latest.locator(':scope > div')).toBeVisible();
 // There is one live receipt, not another announcement from collapsed details.
 const liveReceipts=page.locator('[role="status"]').filter({hasText:reply});
 await expect(liveReceipts).toHaveCount(1);
 await latest.getByText('Last outcome',{exact:true}).click();
 await expect(latest.locator('details')).toContainText('Gary, why does the key matter so much to you?');
 await expect(liveReceipts).toHaveCount(1);
 expect(requests).toBe(1);
 expect(await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY)).toBe('protected older journey');
 const save=await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY);
 expect(restoreSave(JSON.parse(save!))!.turn).toBe(1);
 await page.screenshot({path:info.outputPath('visible-result.png')});
});


test('archive inspection offers reading without recommending the paper as gate support',async({page})=>{
 const initial=campaignSceneSave('archive');
 await page.addInitScript(({key,save,older})=>{
  localStorage.setItem(key,JSON.stringify(save));
  localStorage.setItem(older,'protected older journey');
 },{key:CAMPAIGN_SAVE_KEY,save:initial,older:HEART_SAVE_KEY});
 const requests:string[]=[];
 await page.route('**/api/living-dungeon/**',route=>{requests.push(route.request().url());return route.abort();});
 await page.goto('/living-dungeon/campaign');
 await page.getByRole('button',{name:'Inspect Dated custody record',exact:true}).click();
 await expect(page.getByRole('button',{name:'Read and keep in journal · no turn',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Ask Milo to hold the gate with this',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Ask Milo to hold the sluice with this',exact:true})).toHaveCount(0);
 await openPanel(page,'rook');
 const input=page.getByLabel('Describe your action and what you hope it will do.');
 await input.fill('Could this paper help us find another way through?');
 await expect(page.getByRole('button',{name:'Try this',exact:true})).toBeEnabled();
 expect(requests).toEqual([]);
 expect(await page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_SAVE_KEY)).toBe(JSON.stringify(initial));
 expect(await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY)).toBe('protected older journey');
});
