import {test,expect,type Page} from '@playwright/test';
import {restoreSave,HEART_SAVE_KEY,DEEPER_SAVE_KEY,GUIDE_SAVE_KEY,SAVE_KEY,type Save} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {heartSave} from '../fixtures/heart-journey';
import {expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p} from '../fixtures/journey';
import {closePanel} from './journey-navigation';

test.use({actionTimeout:15_000});
let repaired:Save|undefined;
function repairedForge(){
 if(!repaired){
  repaired=heartSave(9);
  for(const action of [
   p([e({kind:'move',target:'foundry-tongs',place:'player'})]),
   p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]),
   p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]),
  ])repaired=expandedStep(repaired,action);
 }
 return structuredClone(repaired);
}
const protectedSlots=Object.fromEntries([DEEPER_SAVE_KEY,GUIDE_SAVE_KEY,SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY].map(key=>[key,`overlap-preserve-${key}`]));
const floor=(page:Page)=>page.getByRole('group',{name:/^Room floor/});
const choice=(page:Page)=>page.getByRole('group',{name:'Choose what to inspect',exact:true});
const prop=(page:Page,id:string)=>floor(page).locator(`button[data-scene-target="${id}"]`);
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY);
async function seed(page:Page){
 await page.addInitScript(({save,key,protectedSlots})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const [slot,value]of Object.entries(protectedSlots))if(!localStorage.getItem(slot))localStorage.setItem(slot,value);
 },{save:repairedForge(),key:HEART_SAVE_KEY,protectedSlots});
 await page.route('**/api/living-dungeon/journey',route=>route.fulfill({status:503,json:{error:'This inspection test makes no AI calls.'}}));
 await page.goto('/living-dungeon/heart');await expect(floor(page)).toBeVisible();
 await floor(page).evaluate(async el=>{
  const background=getComputedStyle(el).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const sources=[background,...Array.from(el.querySelectorAll<SVGImageElement>('image'),image=>image.href.baseVal)].filter((src):src is string=>!!src);
  await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
 });
}
async function tap(page:Page,x:number,y:number){
 if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
}
async function tapForge(page:Page){
 await floor(page).scrollIntoViewIfNeeded();const r=(await prop(page,'foundry-forge').boundingBox())!;
 const point={x:r.x+r.width/2,y:r.y+r.height/2};
 // This is the actual recorded near-contact position, not forced test geometry.
 expect(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-scene-target]')?.getAttribute('data-scene-target'),point)).toBe('player');
 await tap(page,point.x,point.y);
 await expect(choice(page)).toBeVisible();
 await expect(choice(page).getByRole('button',{name:'Inspect Working forge',exact:true})).toBeVisible();
 await expect(choice(page).getByRole('button',{name:'Inspect You',exact:true})).toBeVisible();
}
async function preserved(page:Page){
 for(const [key,value]of Object.entries(protectedSlots))expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(value);
}

test('tapping artwork behind the adventurer offers both targets and inspection spends no turn',async({page},info)=>{
 test.setTimeout(180_000);await seed(page);const before=await raw(page);
 await tapForge(page);await page.screenshot({path:info.outputPath('overlap-choice.png')});
 await choice(page).getByRole('button',{name:'Inspect Working forge',exact:true}).click();
 await expect(choice(page)).toHaveCount(0);await expect(page.getByRole('heading',{name:'Working forge',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Working forge',exact:true}).locator('..')).toContainText('Fitted with Forge patch plate');
 expect(await raw(page)).toBe(before);await preserved(page);await closePanel(page);
 await page.reload();await expect(floor(page)).toBeVisible();expect(await raw(page)).toBe(before);
 await tapForge(page);await choice(page).getByRole('button',{name:'Inspect You',exact:true}).click();
 await expect(page.getByRole('heading',{name:'You',exact:true})).toBeVisible();expect(await raw(page)).toBe(before);
});

test('keyboard inspection is exact and overlap choices dismiss without movement or saved changes',async({page})=>{
 test.setTimeout(180_000);await seed(page);const before=await raw(page);
 await tapForge(page);await page.keyboard.press('Escape');await expect(choice(page)).toHaveCount(0);
 await expect(prop(page,'player')).toBeFocused();expect(await raw(page)).toBe(before);
 await prop(page,'foundry-forge').focus();await page.keyboard.press('Enter');
 await expect(page.getByRole('heading',{name:'Working forge',exact:true})).toBeVisible();await expect(choice(page)).toHaveCount(0);
 await closePanel(page);await tapForge(page);
 await choice(page).getByRole('button',{name:'Cancel inspection choice'}).click();await expect(choice(page)).toHaveCount(0);
 expect(await raw(page)).toBe(before);
 await prop(page,'foundry-exit').click();await expect(page.getByRole('heading',{name:'Passage to the Heart',exact:true})).toBeVisible();
 await expect(choice(page)).toHaveCount(0);await closePanel(page);
 await tapForge(page);await choice(page).getByText('Look closer',{exact:true}).click();
 await expect(choice(page)).toBeVisible();expect(await raw(page)).toBe(before);
 await page.emulateMedia({reducedMotion:'reduce'});const r=(await floor(page).boundingBox())!;
 const clear={x:r.x+r.width*.60,y:r.y+r.height*.26};
 expect(await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('button'),clear)).toBe(false);
 await tap(page,clear.x,clear.y);await expect(choice(page)).toHaveCount(0);
 await expect.poll(async()=>restoreSave(JSON.parse((await raw(page))!))?.navigation?.point.left).toBeCloseTo(60,0);
 const after=restoreSave(JSON.parse((await raw(page))!))!;expect(after.turn).toBe(restoreSave(JSON.parse(before!))!.turn);
 expect(after.navigation!.point.top).toBeCloseTo(26,0);await preserved(page);
});

test('overlap choices stay readable and tappable on narrow and landscape screens',async({page},info)=>{
 test.setTimeout(180_000);await seed(page);const before=await raw(page);
 for(const size of [{width:320,height:700},{width:390,height:844},{width:844,height:390},{width:932,height:430}]){
  await page.setViewportSize(size);await tapForge(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  for(const button of await choice(page).getByRole('button').all()){
   const box=(await button.boundingBox())!;expect(box.height).toBeGreaterThanOrEqual(44);
   await expect(button).toBeInViewport({ratio:1});
   expect(await button.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&(el===hit||el.contains(hit));})).toBe(true);
  }
  await page.screenshot({path:info.outputPath(`overlap-${size.width}x${size.height}.png`)});
  await choice(page).getByRole('button',{name:'Cancel inspection choice'}).click();
 }
 expect(await raw(page)).toBe(before);await preserved(page);
});
