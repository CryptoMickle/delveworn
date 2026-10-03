import {test,expect,type Page,type TestInfo} from '@playwright/test';
import {restoreSave,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {OPENING_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {openingSavedGoal} from '../../app/living-dungeon/journey/opening-story';
import {openingStatus} from '../../app/living-dungeon/journey/opening-rules';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {openingAgendaSave,openingRevisitSave,failedOpeningPlan,distractGaryOpening,type OpeningPerson} from '../fixtures/opening-agenda';
import {wait} from '../fixtures/journey';
import {compose,openPanel,closePanel,finishAction,onPhone} from './journey-navigation';

const protectedKeys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY];
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const controls=(page:Page)=>page.getByLabel('Room playback');
const action=(page:Page)=>scene(page).locator('[data-room-event]');
const queue=(page:Page)=>page.getByRole('region',{name:'Action queue',exact:true});
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),OPENING_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await saved(page))!))!;
const oldSave=JSON.stringify({...newHeartSave(),runId:'protected-v15-opening-browser'});
async function seed(page:Page,save:Save,roll=99){
 await page.addInitScript(({save,key,other,oldSave,roll})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const k of other)if(!localStorage.getItem(k))localStorage.setItem(k,oldSave);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(roll===99?4294967295:0);return a;}) as typeof crypto.getRandomValues;
 },{save,key:OPENING_SAVE_KEY,other:protectedKeys,oldSave,roll});
}
async function protectedSaves(page:Page){expect(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),protectedKeys)).toEqual(protectedKeys.map(()=>oldSave));}
async function start(page:Page,save:Save,plans:Proposal[],roll=99){
 await seed(page,save,roll);const requests:{text:string;save:Save}[]=[];
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  const body=route.request().postDataJSON(),current=restoreSave(body.save)!;requests.push(body);
  const proposal=plans.shift();expect(proposal,'Every request must have a recorded test response').toBeTruthy();
  await route.fulfill({json:{source:'ai',proposal,revision:current.turn,runId:current.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();return requests;
}
async function drainFrames(page:Page,info:TestInfo,person:OpeningPerson){
 await expect(controls(page)).toBeVisible();
 const pause=controls(page).getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.click();
 await closePanel(page);const frames:{kind:string|null;text:string;actor:string|null}[]=[];
 for(let i=0;i<50&&await action(page).count();i++){
  const kind=await action(page).getAttribute('data-room-event'),text=await action(page).innerText();
  const actor=scene(page).locator('[data-person-id][data-reaction="approach"]');
  frames.push({kind,text,actor:await actor.count()?await actor.getAttribute('data-person-id'):null});
  if(text.includes('approaches the workbench.')){
   await expect(scene(page).locator(`[data-person-id="${person}"]`)).toHaveAttribute('data-reaction','approach');
   await expect(scene(page).locator('[data-person-id="player"]')).not.toHaveAttribute('data-reaction','approach');
   await page.screenshot({path:info.outputPath(`${person}-acts-on-warning.png`)});
  }
  await controls(page).getByRole('button',{name:'Next',exact:true}).click();
 }
 await expect(action(page)).toHaveCount(0);return frames;
}
async function replayUnchanged(page:Page,raw:string){
 await controls(page).getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);
 expect(await saved(page)).toBe(raw);await page.reload();await expect(scene(page)).toBeVisible();expect(await saved(page)).toBe(raw);await protectedSaves(page);
}
async function visiblePendingWarning(page:Page,person:OpeningPerson){
 if(!onPhone(page))return;
 const note=page.getByRole('navigation',{name:'Room actions'}).getByRole('note',{name:'Pending warning',exact:true});
 await expect(note).toContainText(person==='gary'?'Gary will inspect the workbench':'Kevin will guard the unused hammer and boards');
 await expect(note).toContainText('after your next attempt');
 const box=(await note.boundingBox())!,viewport=page.viewportSize()!;
 expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);
 expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);expect(box.y+box.height).toBeLessThanOrEqual(viewport.height+1);
 expect(await note.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
}
async function finalActorMatchesSave(page:Page,person:OpeningPerson){
 const point=roomLayout(await world(page)).pointFor(person);
 const actual=await scene(page).locator(`[data-person-id="${person}"]`).evaluate(el=>({left:parseFloat((el as HTMLElement).style.left),top:parseFloat((el as HTMLElement).style.top)}));
 expect(actual.left).toBeCloseTo(point.left,3);expect(actual.top).toBeCloseTo(point.top,3);
}

test('the opt-in opening is shown once and keeps every earlier save unchanged',async({page},info)=>{
 const requests=await start(page,openingAgendaSave(),[wait],0);
 const intro=page.getByLabel('Opening situation');await expect(intro).toContainText('The inspector. Finally. Please look disappointed.');
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
 await expect(intro).toContainText('The inspector. Finally. Please look disappointed.');
 expect(requests).toHaveLength(0);await protectedSaves(page);await page.screenshot({path:info.outputPath('fresh-opening.png')});
 await compose(page,'Wait and watch the room.');await finishAction(page);await expect(intro).not.toContainText('The inspector. Finally. Please look disappointed.');
 const raw=(await saved(page))!;expect((await world(page)).turn).toBe(1);await replayUnchanged(page,raw);
 await expect(intro).not.toContainText('The inspector. Finally. Please look disappointed.');await expect(page.getByLabel('Your test journey so far')).toBeVisible();expect(requests).toHaveLength(1);
});

for(const person of ['gary','kevin'] as const)test(`${person} warns after the whole attempt and acts once after the next request`,async({page},info)=>{
 test.setTimeout(90_000);const initial=openingAgendaSave(person),before=restoreSave(initial)!,failed=failedOpeningPlan(person);
 const requests=await start(page,initial,[failed,wait,failed]);
 await compose(page,failed.understanding);await expect.poll(async()=>(await world(page)).turn).toBeGreaterThan(before.turn);
 const warned=await world(page),warning=openingStatus(warned)[0];
 expect(warned.opening?.[person]).toEqual({state:'warned',warnedAt:warned.turn});
 expect(warned.turn-before.turn).toBe(person==='gary'?2:1);expect(warned.opening?.[person].resolution).toBeUndefined();
 const frames=await drainFrames(page,info,person),warningIndex=frames.findIndex(f=>f.text.includes(warning));
 expect(warningIndex).toBeGreaterThan(frames.findIndex(f=>f.kind==='miss'));expect(warningIndex).toBe(frames.length-1);
 expect(frames.filter(f=>f.text.includes('warns:'))).toHaveLength(1);expect(frames.filter(f=>f.actor===person)).toHaveLength(0);
 await expect(page.getByLabel('What may happen next')).toContainText(warning);await visiblePendingWarning(page,person);
 if(person==='gary'){expect(warned.things.find(t=>t.id==='bell')!.place).toBe('player');expect(warned.things.find(t=>t.id==='key')!.place).toBe('gary');}
 await page.getByRole('button',{name:person==='gary'?'Inspect Gary':'Inspect Quartermaster Kevin',exact:true}).click();await closePanel(page);
 expect((await world(page)).opening?.[person].state).toBe('warned');
 await compose(page,'Wait and let them carry out the warning.');await expect.poll(async()=>(await world(page)).turn).toBe(warned.turn+1);
 const actedFrames=await drainFrames(page,info,person),after=await world(page);
 expect(after.opening?.[person].resolution).toBe('acted');expect(after.turn).toBe(warned.turn+1);
 expect(actedFrames.filter(f=>f.kind==='approach'&&f.actor===person)).toHaveLength(1);
 expect(actedFrames.filter(f=>f.kind==='approach'&&f.actor==='player')).toHaveLength(0);
 expect(roomLayout(after).pointFor('player')).toEqual(roomLayout(warned).pointFor('player'));
 await finalActorMatchesSave(page,person);
 const raw=(await saved(page))!;await replayUnchanged(page,raw);await finalActorMatchesSave(page,person);
 await compose(page,failed.understanding);await expect.poll(async()=>(await world(page)).turn).toBeGreaterThan(after.turn);await finishAction(page);
 const again=await world(page);expect(again.opening?.[person]).toEqual(after.opening?.[person]);
 await expect(page.getByLabel('What may happen next')).not.toContainText('warns:');expect(requests).toHaveLength(3);await protectedSaves(page);
});

test('a successful response prevents Gary’s pending inspection and survives reload',async({page},info)=>{
 const initial=openingAgendaSave('gary',true),before=restoreSave(initial)!;
 await start(page,initial,[distractGaryOpening,wait],0);await expect(page.getByLabel('Opening situation')).not.toContainText('The inspector. Finally. Please look disappointed.');
 await compose(page,distractGaryOpening.understanding);const frames=await drainFrames(page,info,'gary'),after=await world(page);
 expect(after.opening?.gary.resolution).toBe('prevented');expect(after.turn).toBe(before.turn+1);
 expect(frames.some(f=>f.actor==='gary')).toBe(false);expect(roomLayout(after).pointFor('gary')).toEqual(roomLayout(before).pointFor('gary'));
 const raw=(await saved(page))!;await replayUnchanged(page,raw);
 await compose(page,'Wait after preventing the inspection.');await expect.poll(async()=>(await world(page)).turn).toBe(after.turn+1);await finishAction(page);expect((await world(page)).opening?.gary.resolution).toBe('prevented');
 await protectedSaves(page);
});

test('a fresh warning pauses queued ideas before any next request and reload repeats no effects',async({page},info)=>{
 test.setTimeout(90_000);await seed(page,openingAgendaSave());let calls=0,release!:()=>void;
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  calls++;const body=route.request().postDataJSON(),before=restoreSave(body.save)!;
  await new Promise<void>(done=>release=done);
  await route.fulfill({json:{source:'ai',proposal:failedOpeningPlan('gary'),revision:before.turn,runId:before.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();
 await compose(page,'Collect the bell, then force the gate.');await expect.poll(()=>!!release).toBe(true);
 await openPanel(page,'rook');if(!await queue(page).getByLabel('Next idea',{exact:true}).isVisible())await queue(page).getByRole('button',{name:/^Queue/}).click();
 await queue(page).getByLabel('Next idea',{exact:true}).fill('Wait automatically after that.');await queue(page).getByRole('button',{name:'Add to queue',exact:true}).click();
 await closePanel(page);release();await finishAction(page);
 const after=await world(page),warning=openingStatus(after)[0],status=page.getByLabel('Queue status');
 await expect(status).toContainText(`Paused: ${warning}`);await expect(status).toContainText('1 idea waiting');expect(calls).toBe(1);await visiblePendingWarning(page,'gary');
 await page.screenshot({path:info.outputPath('warning-pauses-queue.png')});
 const raw=(await saved(page))!;await replayUnchanged(page,raw);
 expect(calls).toBe(1);expect((await world(page)).opening?.gary.state).toBe('warned');await expect(status).toHaveCount(0);await visiblePendingWarning(page,'gary');
});

for(const withoutMilo of [false,true])test(`revisiting the opening ${withoutMilo?'without Milo':'with Milo'} does not restart his introduction`,async({page})=>{
 const initial=openingRevisitSave(withoutMilo),requests=await start(page,initial,[],0);
 const intro=page.getByLabel('Opening situation');await expect(intro).not.toContainText('The inspector. Finally. Please look disappointed.');
 if(withoutMilo){await expect(scene(page).locator('[data-person-id="milo"]')).toHaveCount(0);await expect(intro).not.toContainText('Milo whispers');}
 const raw=(await saved(page))!;await page.reload();await expect(scene(page)).toBeVisible();
 expect(await saved(page)).toBe(raw);await expect(intro).not.toContainText('The inspector. Finally. Please look disappointed.');
 expect(requests).toHaveLength(0);await protectedSaves(page);
});

test('a personal goal can be saved, replaced and cleared without advancing a pending warning',async({page})=>{
 const initial=openingAgendaSave('gary',true),before=restoreSave(initial)!,requests=await start(page,initial,[],0);
 await openPanel(page,'journal');const field=page.getByRole('textbox',{name:'Your goal',exact:true});
 for(const goal of ['Find a way through without fighting.','Bring Milo and his map out safely.']){
  await field.fill(goal);await page.getByRole('button',{name:'Save goal · no turn',exact:true}).click();
  await expect.poll(async()=>openingSavedGoal(await world(page))).toBe(goal);
  expect((await world(page)).turn).toBe(before.turn);expect((await world(page)).opening).toEqual(before.opening);
  expect((await world(page)).living!.notes.filter(n=>/^My goal:/.test(n.text))).toHaveLength(1);
 }
 await page.reload();await expect(scene(page)).toBeVisible();await openPanel(page,'journal');await expect(field).toHaveValue('Bring Milo and his map out safely.');
 await page.getByRole('button',{name:'Clear goal · no turn',exact:true}).click();
 await expect.poll(async()=>openingSavedGoal(await world(page))).toBeNull();await expect(field).toHaveValue('');
 const cleared=(await saved(page))!;await page.reload();await expect(scene(page)).toBeVisible();
 expect(await saved(page)).toBe(cleared);expect((await world(page)).turn).toBe(before.turn);expect((await world(page)).opening).toEqual(before.opening);expect((await world(page)).things).toEqual(before.things);
 expect(requests).toHaveLength(0);await protectedSaves(page);
});
