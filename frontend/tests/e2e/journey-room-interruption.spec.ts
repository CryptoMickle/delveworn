import {test,expect,type Page} from '@playwright/test';
import {newLivingSave,restoreSave,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {GUIDE_SAVE_KEY,SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {interruptedGatePlan,correctedGatePlan,blockedGateReason} from '../fixtures/interrupted-plan';
import {craftSave,buildLure} from '../fixtures/craft-sequence';
import {compose,actionStarted,finishAction,closePanel} from './journey-navigation';
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const controls=(page:Page)=>page.getByLabel('Room playback');
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const protectedKeys=[SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY];
async function setup(page:Page,plans:Proposal[],save:Save=newLivingSave(),roll=0){
 await page.addInitScript(({save,key,protectedKeys,roll})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const slot of protectedKeys)if(!localStorage.getItem(slot))localStorage.setItem(slot,'interruption-audit-preserved');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(Math.ceil(roll/100*4294967296));return a;}) as typeof crypto.getRandomValues;
 },{save,key:GUIDE_SAVE_KEY,protectedKeys,roll});
 await page.route('**/api/living-dungeon/journey',route=>{const body=route.request().postDataJSON(),w=restoreSave(body.save)!;return route.fulfill({json:{source:'ai',proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:body.requestId}});});
 await page.goto('/living-dungeon/learn');await expect(scene(page)).toBeVisible();
}
async function reachStop(page:Page){
 await actionStarted(page);const pause=controls(page).getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.click();
 for(let n=0;n<40;n++){
  if(await scene(page).locator('[data-room-event="interrupted"]').count())return;
  await controls(page).getByRole('button',{name:'Next',exact:true}).click();
 }
 throw new Error('The interruption never appeared in the room');
}
async function preserved(page:Page){
 expect(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),protectedKeys)).toEqual(protectedKeys.map(()=>'interruption-audit-preserved'));
}
test('a blocked later step appears in the room, survives Done, and clears after a corrected plan',async({page},info)=>{
 await setup(page,[interruptedGatePlan,correctedGatePlan]);
 await compose(page,'Open the gate, wait, then support it with the planks.');await reachStop(page);
 await expect(scene(page).getByLabel('Room action')).toContainText(blockedGateReason);
 await expect(scene(page).getByRole('button',{name:'Inspect Exit gate',exact:true})).toHaveText('CLOSED');
 await page.screenshot({path:info.outputPath('room-stopped.png')});
 const stored=(await saved(page))!,world=restoreSave(JSON.parse(stored))!;
 expect(world.turn).toBe(2);expect(world.attachments).toEqual([]);
 expect(world.things.find(t=>t.id==='planks')).toBeTruthy();
 await finishAction(page);
 await expect(controls(page)).toContainText('Turn 2 · Plan stopped');await expect(controls(page)).toContainText(blockedGateReason);
 await page.screenshot({path:info.outputPath('finished-explanation.png')});
 await controls(page).getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);
 expect(await saved(page)).toBe(stored);await preserved(page);
 await page.reload();await expect(scene(page)).toBeVisible();expect(await saved(page)).toBe(stored);
 await compose(page,'Open the gate and immediately support it with the planks.');await finishAction(page);
 const corrected=restoreSave(JSON.parse((await saved(page))!))!;
 expect(corrected.turn).toBe(4);expect(corrected.attachments.some(a=>a.material==='planks')).toBe(true);
 await expect(controls(page)).toContainText('Turn 4 · Finished');await expect(controls(page)).not.toContainText('Plan stopped');
 await preserved(page);
});
for(const [roll,where] of [[50,'in your satchel'],[20,'where you placed it']] as const)test(`failed lure playback explains that the lure stays ${where}`,async({page},info)=>{
 const start=craftSave();await setup(page,[buildLure()],start,roll);
 await compose(page,'Make a bell lure, place it beside the gate and ring it.');await reachStop(page);
 await expect(scene(page).getByLabel('Room action')).toContainText(`Bell lure remains ${where}`);
 await finishAction(page);await closePanel(page);
 await expect(controls(page)).toContainText(`Bell lure remains ${where}`);
 const stored=(await saved(page))!,world=restoreSave(JSON.parse(stored))!,item=world.things.find(t=>t.name==='Bell lure')!;
 expect(world.lastSound).toBeNull();expect(world.turn).toBe(restoreSave(start)!.turn+(roll===50?2:3));
 if(roll===50)expect(item.place).toBe('player');else expect(item.position).toBeTruthy();
 await page.screenshot({path:info.outputPath('lure-stopped.png')});
 await page.reload();await expect(scene(page)).toBeVisible();expect(await saved(page)).toBe(stored);await preserved(page);
});
for(const viewport of [{width:320,height:568},{width:740,height:360}])test(`stopped-plan explanation is unclipped at ${viewport.width}×${viewport.height} with larger text`,async({page},info)=>{
 await page.setViewportSize(viewport);await page.emulateMedia({reducedMotion:'reduce'});
 await setup(page,[interruptedGatePlan]);await page.addStyleTag({content:'html{font-size:20px !important}'});
 await compose(page,'Open the gate, wait, then support it.');await reachStop(page);
 const label=scene(page).locator('[data-room-event="interrupted"] [data-interrupted]');
 const room=(await scene(page).locator('[data-light]').boundingBox())!,message=(await label.boundingBox())!;
 expect(message.x).toBeGreaterThanOrEqual(room.x);expect(message.x+message.width).toBeLessThanOrEqual(room.x+room.width+1);
 expect(message.y+message.height).toBeLessThanOrEqual(room.y+room.height+1);
 await finishAction(page);const receipt=controls(page).locator(':scope > span');
 await expect(receipt).toContainText(blockedGateReason);
 expect(await receipt.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await controls(page).scrollIntoViewIfNeeded();
 const material=await scene(page).locator('summary').filter({hasText:'Materials'}).boundingBox(),dock=await page.getByRole('navigation',{name:'Room actions'}).boundingBox();
 if(material&&dock){
  const x=material.x+material.width/2,y=material.y+material.height/2;
  if(x>dock.x&&x<dock.x+dock.width&&y>dock.y&&y<dock.y+dock.height){
   expect(await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('nav[aria-label="Room actions"]'),{x,y})).toBe(true);
  }
 }
 const stored=await saved(page);
 await controls(page).getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);
 expect(await saved(page)).toBe(stored);
 await page.screenshot({path:info.outputPath('narrow-receipt.png')});await preserved(page);
});
