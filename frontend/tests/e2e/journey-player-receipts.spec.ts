import {test,expect} from '@playwright/test';
import captured from '../fixtures/player-roles-live.json';
import {restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {OPENING_SAVE_KEY,HEART_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {compose,finishAction,closePanel,travelTo} from './journey-navigation';
for(const role of ['newcomer','changer'])test(`${role}: rescue receipt and available departure match the room`,async({page},info)=>{
 const record=captured.find(r=>r.role===role&&r.reply.proposal.effects.some(e=>e.kind==='unshackle'))!;
 const save=record.request.save as unknown as Save;
 await page.addInitScript(({key,save,other})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  if(!localStorage.getItem(other))localStorage.setItem(other,'protected historical journey');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
 },{key:OPENING_SAVE_KEY,save,other:HEART_SAVE_KEY});
 let requests=0;
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  requests++;const body=route.request().postDataJSON(),w=restoreSave(body.save)!;
  await route.fulfill({json:{source:'ai',proposal:record.reply.proposal,revision:w.turn,runId:w.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/opening');
 await compose(page,record.request.text);await finishAction(page);await closePanel(page);
 const receipt=page.getByLabel('Room outcome');
 await expect(receipt).toContainText('Milo is free');await expect(receipt).toContainText('Gary has the Iron key');
 await expect(receipt).not.toContainText('keep the key');await expect(receipt).not.toContainText('key is now in your satchel');
 await expect(page.getByLabel('Opening situation')).toContainText('Gary will let you open the gate and leave together');
 await receipt.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('rescue-receipt.png')});
 await travelTo(page,'Explore Kevin’s Stores');await finishAction(page);await closePanel(page);
 await expect(page.getByLabel('The room as it is now')).toContainText('Kevin’s Stores');
 await expect(page.getByLabel('Opening situation')).toContainText('collapsed ramp');
 const saved=await page.evaluate(key=>localStorage.getItem(key),OPENING_SAVE_KEY);
 await page.reload();await expect(page.getByLabel('The room as it is now')).toContainText('Kevin’s Stores');
 expect(await page.evaluate(key=>localStorage.getItem(key),OPENING_SAVE_KEY)).toBe(saved);
 expect(await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY)).toBe('protected historical journey');
 expect(requests).toBe(1);
});
