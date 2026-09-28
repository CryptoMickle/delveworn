import {writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {craftSave,buildScreen,buildLure} from '../fixtures/craft-sequence';
import {screened} from '../../app/living-dungeon/journey/living-world';
import {compose,finishAction,closePanel,actionStarted} from './journey-navigation';
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const read=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function setup(page:Page,room:number,plan:Proposal|null,roll=0){
 const save=craftSave(room);
 await page.addInitScript(({key,main,save,roll})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'craft-main-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(Math.ceil(roll / 100 * 4294967296));return a;}) as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save,roll});
 if(plan)await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/learn');await expect(scene(page)).toBeVisible();return save;
}
async function until(page:Page,kind:string,words=''){
 const controls=page.getByLabel('Room playback'),pause=controls.getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.click();
 for(let n=0;n<40;n++){
  if(await scene(page).locator(`[data-room-event="${kind}"]`).count()&&(!words||(await scene(page).getByLabel('Room action').innerText()).includes(words)))return;
  await controls.getByRole('button',{name:'Next',exact:true}).click();
 }
 throw new Error(`Missing ${kind} ${words}`);
}
for(const room of [0,2])test(`one request visibly builds then places a screen in room ${room+1}`,async({page},info)=>{
 const save=await setup(page,room,buildScreen(room===0?'gary':'witness'));
 await compose(page,`Build a screen from planks and cloth, then put it between me and ${room===0?'Gary':'the Witness'}.`);await actionStarted(page);
 await until(page,'craft');await scene(page).screenshot({path:info.outputPath('screen-built.png')});
 await until(page,'transfer','Cloth screen');await scene(page).screenshot({path:info.outputPath('screen-placed.png')});await finishAction(page);await closePanel(page);
 const world=await read(page),item=world.things.find(t=>t.name==='Cloth screen')!;expect(screened(world)).toBe(true);expect(world.turn).toBe(restoreSave(save)!.turn+2);
 await expect(scene(page).getByRole('button',{name:'Inspect Cloth screen',exact:true})).toBeVisible();
 const stored=await raw(page);await page.getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(stored);
 await page.reload();await expect(scene(page)).toBeVisible();expect((await read(page)).things.find(t=>t.id===item.id)!.position).toEqual(item.position);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('craft-main-preserved');
});
test('a completed lure remains placed when its final trigger fails, with no fictional sound',async({page},info)=>{
 await setup(page,0,buildLure(),20);await compose(page,'Make a bell lure, put it beside the gate and ring it.');await finishAction(page);
 const w=await read(page);expect(w.lastSound).toBeNull();expect(w.things.find(t=>t.name==='Bell lure')!.position).toBeTruthy();
 await expect(page.getByLabel('Room outcome',{exact:true})).toContainText('Bell lure remains where you placed it. It did not sound; later steps did not run.');
 await closePanel(page);await page.screenshot({path:info.outputPath('interrupted-lure.png'),fullPage:true});const stored=await raw(page);await page.reload();expect(await raw(page)).toBe(stored);
});
test('real AI builds and uses a screen and a lure in the same request each',async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=='1'||!info.project.name.includes('iphone'),'Authorized isolated live AI test');test.setTimeout(240000);
 await setup(page,2,null);
 for(const [name,words] of [['screen','Build a portable screen from my planks and old cloak, and set it on the floor between me and the Witness.'],['lure','Make a remotely triggered bell lure from my brass bell and rope, put it beside the archive door, then ring it to distract the Witness.']]){
  const response=page.waitForResponse(r=>r.url().endsWith('/api/living-dungeon/journey')&&r.request().method()==='POST');await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(`${name}.json`),JSON.stringify(reply,null,2));expect(reply.source).toBe('ai');expect(reply.proposal.status).toBe('ready');
  expect(reply.proposal.effects.some((e:{kind:string})=>e.kind==='craft')).toBe(true);expect(reply.proposal.effects.some((e:{target:string})=>e.target==='$craft:1')).toBe(true);
  await finishAction(page);await closePanel(page);if(name==='screen')expect(screened(await read(page))).toBe(true);else expect((await read(page)).lastSound?.source).toMatch(/^made-/);
  await expect(scene(page).locator(`[data-prop-shape="${name}"]`).first()).toBeVisible();
  await page.screenshot({path:info.outputPath(`live-${name}.png`),fullPage:true});
 }
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('craft-main-preserved');
});


test('a newly built lure has one visible Witness response while its report stays undelivered',async({page},info)=>{
 await setup(page,2,buildLure('archive-door'));await compose(page,'Make a bell lure, put it beside the archive door and ring it.');await actionStarted(page);
 await until(page,'sound');await scene(page).screenshot({path:info.outputPath('lure-sounds.png')});
 await until(page,'approach','follows the sound');await scene(page).screenshot({path:info.outputPath('witness-follows-lure.png')});await finishAction(page);await closePanel(page);
 const world=await read(page);expect(world.lastSound?.source).toMatch(/^made-/);expect(world.reports.some(r=>r.status==='pending')).toBe(true);expect(world.courier?.phase).toBe('distracted');
});
