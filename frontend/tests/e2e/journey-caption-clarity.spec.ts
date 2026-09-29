import {test,expect,type Page} from '@playwright/test';
import {newLivingSave,GUIDE_SAVE_KEY,SAVE_KEY} from '../../app/living-dungeon/journey/engine';
import {placementStep} from '../fixtures/object-placement';
import {interruptedGatePlan} from '../fixtures/interrupted-plan';
import {closePanel} from './journey-navigation';
import {expandedSave} from '../fixtures/expanded-journey';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
async function start(page:Page){
 const save=placementStep(newLivingSave(),interruptedGatePlan);
 await page.addInitScript(({key,main,save})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'caption-audit-preserved');},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 await page.goto('/living-dungeon/learn');await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function collisions(page:Page){
 return page.getByLabel('The room as it is now').evaluate(room=>{
  const labels=[...room.querySelectorAll('[data-label-for],button>small,[data-room-landmark]')].map(el=>({name:el.textContent?.trim(),rect:el.getBoundingClientRect(),visible:getComputedStyle(el).visibility!=='hidden'})).filter(x=>x.visible&&x.rect.width&&x.rect.height);
  const conflicts:string[]=[];
  for(let a=0;a<labels.length;a++)for(let b=a+1;b<labels.length;b++){
   const x=labels[a],y=labels[b];
   if(Math.min(x.rect.right,y.rect.right)-Math.max(x.rect.left,y.rect.left)>1&&Math.min(x.rect.bottom,y.rect.bottom)-Math.max(x.rect.top,y.rect.top)>1)conflicts.push(`${x.name} overlaps ${y.name}`);
  }
  const people=[...room.querySelectorAll('[data-person-id]')].map(el=>({name:el.getAttribute('data-person-id'),rect:el.getBoundingClientRect()}));
  for(const x of labels.filter(x=>x.name==='CLOSED'||x.name==='OPEN'))for(const y of people){
   if(Math.min(x.rect.right,y.rect.right)-Math.max(x.rect.left,y.rect.left)>1&&Math.min(x.rect.bottom,y.rect.bottom)-Math.max(x.rect.top,y.rect.top)>1)conflicts.push(`${x.name} covers ${y.name}`);
  }
  return conflicts;
 });
}
for(const size of [{width:390,height:844},{width:320,height:568},{width:740,height:360},{width:1365,height:900}])test(`names and gate state remain separate at ${size.width}×${size.height}`,async({page},info)=>{
 await page.setViewportSize(size);await start(page);
 await expect.poll(()=>collisions(page)).toEqual([]);
 const saved=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
 await expect.poll(()=>collisions(page)).toEqual([]);
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('gate-captions.png')});
 expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBe(saved);
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('caption-audit-preserved');
});

test('a selected bench item keeps its label separate from the workspace in a narrow landscape room',async({page},info)=>{
 await page.setViewportSize({width:740,height:360});await start(page);
 const before=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
 await page.getByRole('button',{name:'Inspect Brass bell',exact:true}).click();await closePanel(page);
 await expect(page.locator('[data-object-label="bell"]')).toBeVisible();
 await expect(page.locator('[data-room-landmark="workspace"]')).not.toBeVisible();
 await expect.poll(()=>collisions(page)).toEqual([]);
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('selected-bell.png')});
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
 await expect(page.locator('[data-object-label="bell"]')).not.toBeVisible();
 await expect(page.locator('[data-label-leader="bell"]')).toHaveAttribute('d','');

 expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBe(before);
});
for(const room of ['stores','archive','echo'] as const)test(`captions remain readable in ${room} after earlier travel and actions`,async({page},info)=>{
 const save=expandedSave(room);await page.setViewportSize({width:390,height:844});
 await page.addInitScript(({key,main,save})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'caption-main-preserved');},{key:EXPEDITION_SAVE_KEY,main:SAVE_KEY,save});
 await page.goto('/living-dungeon/adventure');await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await expect.poll(()=>collisions(page)).toEqual([]);
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath(`${room}-captions.png`)});
 expect(await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY)).toBe(JSON.stringify(save));
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('caption-main-preserved');
});
