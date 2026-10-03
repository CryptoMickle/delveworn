import {test,expect,type Page} from '@playwright/test';
import captured from '../fixtures/creative-materials-live.json';
import {HEART_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {machineArtState} from '../../app/living-dungeon/journey/machine-art-state';
import {compose,finishAction,closePanel} from './journey-navigation';
const room=(page:Page)=>page.getByRole('group',{name:/^Room floor/});
async function install(page:Page,save:Save){
 await page.addInitScript(({key,raw,main,practice})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,raw);
  localStorage.setItem(main,'production-kept');localStorage.setItem(practice,'practice-kept');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{key:HEART_SAVE_KEY,raw:JSON.stringify(save),main:SAVE_KEY,practice:GUIDE_SAVE_KEY});
 await page.goto('/living-dungeon/heart');await expect(room(page)).toBeVisible();
}
async function decoded(page:Page){await room(page).evaluate(async floor=>{
 const bg=getComputedStyle(floor).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
 const sources=[bg,...Array.from(floor.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal)].filter((s):s is string=>!!s);
 await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
 await Promise.all(Array.from(floor.querySelectorAll('img'),i=>i.decode()));
 await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
});}
async function preserved(page:Page){
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('production-kept');
 expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe('practice-kept');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
}
for(const [start,end,name]of [[0,2,'waterworks'],[2,4,'foundry'],[4,6,'heart']] as const)test(`painted ${name} follows captured creative play, changed minds and exact reload`,async({page},info)=>{
 test.setTimeout(240_000);let call=start;
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON(),record=captured.records[call++];
  expect(b.text).toBe(record.text);const w=restoreSave(b.save)!;
  return route.fulfill({json:{...record.reply,revision:w.turn,runId:w.runId,requestId:b.requestId}});
 });
 const initial=captured.records[start].save as unknown as Save;await install(page,initial);
 const errors:string[]=[];page.on('pageerror',err=>errors.push(err.message));
 await decoded(page);await room(page).screenshot({path:info.outputPath(`${name}-before.png`)});
 for(let i=start;i<end;i++){
  await compose(page,captured.records[i].text);await finishAction(page);await closePanel(page);
  const raw=await page.evaluate(k=>localStorage.getItem(k),HEART_SAVE_KEY),save=JSON.parse(raw!)as Save,w=restoreSave(save)!;
  for(const t of w.things.filter(t=>t.room===w.room)){
   const state=machineArtState(t,w);if(!state)continue;
   const art=room(page).locator(`[data-scene-target="${t.id}"] [data-machine-state]`);
   await expect(art).toHaveAttribute('data-machine-state',state.state);
   await expect(art.locator('image').first()).toHaveAttribute('href',`/living-dungeon/items/${state.asset}-v1.webp`);
   await expect(room(page).locator(`[data-machine-label="${t.id}"]`)).toHaveText(state.label);
   await expect(room(page).locator(`[data-machine-label="${t.id}"]`)).toBeVisible();
  }
  expect(save.entries.slice(0,initial.entries.length)).toEqual(initial.entries);
  await decoded(page);await room(page).screenshot({path:info.outputPath(`${name}-${i+1}.png`)});
  await page.reload();await expect(room(page)).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),HEART_SAVE_KEY)).toBe(raw);
 }
 expect(call).toBe(end);expect(errors).toEqual([]);await preserved(page);
});

test('manual winch and registered seal retain distinct painted states in their actual rooms',async({page},info)=>{
 test.setTimeout(240_000);
 const {heartSave}=await import('../fixtures/heart-journey');
 const {expandedStep}=await import('../fixtures/expanded-journey');
 const {effect:e,proposal:p}=await import('../fixtures/journey');
 const scenes=[{name:'manual-winch',save:heartSave(8),id:'lift-winch',asset:'lift-winch'},
  {name:'registered-seal',save:expandedStep(expandedStep(heartSave(10),p([e({kind:'agreement',name:'handover',target:'overseer',materials:['control-seal']})],{risk:'uncertain'})),p([e({kind:'brace',target:'office-register',materials:['control-seal']})])),id:'office-register',asset:'emergency-register-active'}];
 await install(page,scenes[0].save);
 for(const scene of scenes){
  await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key:HEART_SAVE_KEY,save:scene.save});await page.reload();await expect(room(page)).toBeVisible();
  const item=room(page).locator(`[data-scene-target="${scene.id}"]`);await expect(item.locator(`[data-item-art="${scene.asset}"]`)).toBeVisible();
  await decoded(page);await room(page).screenshot({path:info.outputPath(`${scene.name}.png`)});
  const name=restoreSave(scene.save)!.things.find(t=>t.id===scene.id)!.name;
  // Tap the actual visible scene; a nearby actor may legitimately overlap the machine.
  // Exercise the existing target choice instead of asking Playwright to click through it.
  await room(page).scrollIntoViewIfNeeded();const box=(await item.boundingBox())!;
  if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  else await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  const choice=page.getByRole('group',{name:'Choose what to inspect',exact:true});
  if(await choice.isVisible())await choice.getByRole('button',{name:`Inspect ${name}`,exact:true}).click();
  await expect(page.getByRole('img',{name,exact:true}).locator(`[data-item-art="${scene.asset}"]`)).toBeVisible();
  await page.screenshot({path:info.outputPath(`${scene.name}-inspection.png`)});await closePanel(page);
 }
 await preserved(page);
});
