import {test,expect,type Page} from '@playwright/test';
import captured from '../fixtures/social-correction-live.json';
import {restoreSave,upgradeLivingSave,type Save} from '../../app/living-dungeon/journey/engine';
import {readJourney,groundedContext} from '../../app/living-dungeon/journey/journal-memory';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {OPENING_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {compose,finishAction,closePanel,openPanel,onPhone} from './journey-navigation';

const protectedKeys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY];
const protectedSave=JSON.stringify({...newHeartSave(),runId:'protected-social-correction'});
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),OPENING_SAVE_KEY);
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const playerAdmission=captured[0].reply.proposal.effects.find(e=>e.target==='player')!.text;
const followupReply=captured[1].reply.proposal.effects.find(e=>e.target==='gary')!.text;

// Continuing the historical captured run explicitly enables future repair
// support rules. Compare the full current world after that existing migration;
// do not drop marker fields or weaken ownership, dialogue or save assertions.
const expectedWorld=(save:Save)=>restoreSave(upgradeLivingSave(save));

function noDeal(save:Save) {
 const world=restoreSave(save)!;
 expect(world.garyPermission).toBe(false);expect(world.agreements).toEqual([]);
 expect(world.things.find(t=>t.id==='key')!.place).toBe('gary');
 expect(world.things.find(t=>t.id==='milo')!.tags).toContain('bound');
 expect(world.things.find(t=>t.id==='door')!.tags).not.toContain('open');
 expect(world.things.find(t=>t.id==='gary')!.tags).not.toContain('friendly');
}

async function words(page:Page) {
 await openPanel(page,'journal');
 const memory=page.getByRole('region',{name:'Journey memories'});
 const detail=memory.locator('details').filter({has:page.locator('summary').getByText('Words and advice',{exact:true})});
 if(await detail.getAttribute('open')===null)await detail.locator('summary').click();
 return detail;
}

test('captured admission stays visible through reload and reaches the next request without creating a loan',async({page},info)=>{
 test.setTimeout(120_000);
 await page.addInitScript(({key,save,others,protectedSave})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const other of others)if(!localStorage.getItem(other))localStorage.setItem(other,protectedSave);
  crypto.getRandomValues=((array:Uint32Array)=>{array.fill(0);return array;})as typeof crypto.getRandomValues;
 },{key:OPENING_SAVE_KEY,save:captured[0].request.save,others:protectedKeys,protectedSave});
 let requests=0;
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  const record=captured[requests++];expect(record).toBeTruthy();
  const body=route.request().postDataJSON(),world=restoreSave(body.save)!;
  expect(body.text).toBe(record.request.text);
  expect(world).toEqual(expectedWorld(record.request.save as Save));
  if(requests===2){
   const read=readJourney(body.save)!;
   const context=groundedContext(read.world,read.memory,body.text);
   expect(context.history.words.some(w=>w.speaker==='player'&&w.text===playerAdmission)).toBe(true);
   expect(body.save.entries.at(-1).proposal.effects.some((e:{kind:string;target:string;text:string})=>e.kind==='say'&&e.target==='player'&&e.text===playerAdmission)).toBe(true);
   noDeal(body.save);
  }
  await route.fulfill({json:{...record.reply,revision:world.turn,runId:world.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();
 await compose(page,captured[0].request.text);await finishAction(page);
 expect(captured[0].reply.proposal.garyDecision).toBe('counteroffer');
 const firstRaw=(await saved(page))!;noDeal(JSON.parse(firstRaw));
 expect(restoreSave(JSON.parse(firstRaw))).toEqual(expectedWorld(captured[0].after as Save));
 await closePanel(page);
 const receipt=page.getByLabel('Room outcome',{exact:true});
 if(onPhone(page))await receipt.click();else await receipt.getByRole('button',{name:'Full details',exact:true}).click();
 const last=page.locator('details').filter({has:page.locator('summary',{hasText:'Last outcome'})});
 const admission=last.getByText(`You: “${playerAdmission}”`,{exact:true});
 await admission.scrollIntoViewIfNeeded();await expect(admission).toBeInViewport();
 await page.screenshot({path:info.outputPath('admission-full-dialogue.png')});
 await closePanel(page);
 let journal=await words(page);
 const recordedAdmission=journal.locator('p').filter({hasText:playerAdmission});
 await recordedAdmission.scrollIntoViewIfNeeded();await expect(recordedAdmission).toBeInViewport();
 await expect(recordedAdmission).toContainText('You said');
 await page.reload();await expect(scene(page)).toBeVisible();expect(await saved(page)).toBe(firstRaw);
 journal=await words(page);
 await expect(journal).toContainText(playerAdmission);
 await journal.locator('p').filter({hasText:playerAdmission}).scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('admission-journal-after-reload.png')});
 await compose(page,captured[1].request.text);await finishAction(page);
 await expect(page.getByLabel('Room outcome',{exact:true})).toContainText('better than pretending');
 await closePanel(page);journal=await words(page);
 const response=journal.locator('p').filter({hasText:followupReply});
 await response.scrollIntoViewIfNeeded();await expect(response).toBeInViewport();
 await expect(response).toContainText('Gary said');
 await page.screenshot({path:info.outputPath('gary-remembers-the-admission.png')});
 const finalRaw=(await saved(page))!;noDeal(JSON.parse(finalRaw));
 expect(restoreSave(JSON.parse(finalRaw))).toEqual(expectedWorld(captured[1].after as Save));
 await page.reload();await expect(scene(page)).toBeVisible();expect(await saved(page)).toBe(finalRaw);
 expect(requests).toBe(2);
 expect(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),protectedKeys)).toEqual(protectedKeys.map(()=>protectedSave));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
