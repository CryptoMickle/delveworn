import {test,expect,type Page} from '@playwright/test';
import captured from '../fixtures/social-passage-live.json';
import {restoreSave,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {groundedGateToll} from '../../app/living-dungeon/journey/gate-toll-interpretation';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {OPENING_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {compose,finishAction,closePanel,openPanel} from './journey-navigation';
const record=captured[1],initial=record.request.save as unknown as Save;
const plan=groundedGateToll(restoreSave(initial)!,record.reply.proposal as Proposal,record.request.text);
const oldKeys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY];
const oldRaw=JSON.stringify({...newHeartSave(),runId:'protected-gate-toll'});
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),OPENING_SAVE_KEY);
const scene=(page:Page)=>page.getByLabel('The room as it is now');
for(const success of [false,true])test(`conditional gate payment ${success?'succeeds together':'refuses without losing the item'}`,async({page},info)=>{
 test.setTimeout(120_000);
 await page.addInitScript(({key,initial,oldKeys,oldRaw,success})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(initial));
  for(const k of oldKeys)if(!localStorage.getItem(k))localStorage.setItem(k,oldRaw);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(success?0:4294967295);return a;}) as typeof crypto.getRandomValues;
 },{key:OPENING_SAVE_KEY,initial,oldKeys,oldRaw,success});
 let requests=0;
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  const body=route.request().postDataJSON(),world=restoreSave(body.save)!;requests++;
  expect(body.text).toBe(record.request.text);
  await route.fulfill({json:{source:'ai',proposal:plan,revision:world.turn,runId:world.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();
 await compose(page,record.request.text);
 if(success){
  const controls=page.getByLabel('Room playback'),pause=controls.getByRole('button',{name:'Pause',exact:true});
  if(await pause.isVisible())await pause.click();await closePanel(page);
  const action=scene(page).locator('[data-room-event]');let echoApproached=false;
  for(let step=0;step<40&&await action.count();step++){
   const echo=scene(page).locator('[data-person-id="echo"][data-reaction="approach"]');
   if(await echo.count()){
    echoApproached=true;
    await page.screenshot({path:info.outputPath('echo-opens-paid-gate.png')});
   }
   await controls.getByRole('button',{name:'Next',exact:true}).click();
  }
  expect(echoApproached,'Echo must visibly go to operate his gate').toBe(true);
  await expect(action).toHaveCount(0);
 }else await finishAction(page);
 await closePanel(page);
 const raw=(await saved(page))!,after=restoreSave(JSON.parse(raw))!;
 expect(after.won).toBe(success);
 expect(after.things.find(t=>t.id==='hammer')!.place).toBe(success?'echo':'player');
 expect(itemOwner(after,'hammer')).toBe(success?'echo':'player');
 expect(after.things.find(t=>t.id==='echo-door')!.tags.includes('open')).toBe(success);
 expect(after.things.find(t=>t.id==='echo')!.tags).not.toContain('friendly');
 await openPanel(page,'things');
 const item=page.getByRole('button',{name:/^Kevin’s spare hammer /});
 await expect(item).toContainText(success?'Echo':'Your satchel');
 if(success){
  await expect(item).toContainText(/Belongs to/i);await expect(item).not.toContainText('Yours to keep');
 }
 await item.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath(success?'paid-for-passage.png':'refused-payment-kept.png')});
 if(success){await openPanel(page,'rook');await expect(page.getByRole('region',{name:'How your journey ended'})).not.toContainText('you keep the tool');}
 await page.reload();await expect(scene(page)).toBeVisible();expect(await saved(page)).toBe(raw);
 expect(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),oldKeys)).toEqual(oldKeys.map(()=>oldRaw));
 expect(requests).toBe(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
