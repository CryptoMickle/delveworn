import {test,expect,type Page,type Locator,type Route} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {INTRODUCTION_KEY} from '../../app/living-dungeon/journey/introduction';
import {effect,proposal} from '../fixtures/journey';
import {interruptedGatePlan} from '../fixtures/interrupted-plan';
const mode=(page:Page)=>page.locator('[data-room-mode="immersive"]');
const intro=(page:Page)=>page.getByRole('region',{name:'How to play',exact:true});
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const field=(page:Page)=>page.getByLabel('Describe your action and what you hope it will do.');
async function install(page:Page,save=newLivingSave(),seen=false){
 await page.addInitScript(({raw,key,main,introKey,seen})=>{
  if(!localStorage.getItem('room-mode-test-seeded')) {
   localStorage.setItem('room-mode-test-seeded','1');localStorage.setItem(key,raw);localStorage.setItem(main,'room-mode-main-preserved');
   localStorage.setItem('delveworn-room-view-v1','room');if(seen)localStorage.setItem(introKey,'seen');
  }
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
 },{raw:JSON.stringify(save),key:GUIDE_SAVE_KEY,main:SAVE_KEY,introKey:INTRODUCTION_KEY,seen});
 await page.route('**/api/living-dungeon/speak',route=>route.abort('blockedbyclient'));
 await page.route('**/api/living-dungeon/transcribe',route=>route.abort('blockedbyclient'));
 await page.goto('/living-dungeon/learn');await expect(mode(page)).toBeVisible();
}
async function inViewport(page:Page,locator:Locator){
 await expect(locator).toBeVisible();const rect=await locator.boundingBox(),vp=page.viewportSize()!;expect(rect).not.toBeNull();
 expect(rect!.x).toBeGreaterThanOrEqual(-1);expect(rect!.y).toBeGreaterThanOrEqual(-1);expect(rect!.x+rect!.width).toBeLessThanOrEqual(vp.width+1);expect(rect!.y+rect!.height).toBeLessThanOrEqual(vp.height+1);
}
async function openView(page:Page){const toggle=page.getByRole('button',{name:'View controls',exact:true});if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();}
async function close(page:Page){const back=page.getByRole('button',{name:'Back to the room',exact:true});if(await back.count())await back.click();}
async function write(page:Page,text:string){
 await page.getByRole('button',{name:'Write',exact:true}).click();const another=page.getByRole('button',{name:'Try another idea',exact:true});if(await another.isVisible())await another.click();
 await field(page).fill(text);await field(page).press('Enter');
}
async function reply(route:Route,p:Proposal){const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await route.fulfill({json:{source:'ai',proposal:p,revision:w.turn,runId:w.runId,requestId:b.requestId}});}
async function finish(page:Page){const playback=page.getByLabel('Room playback');await expect(playback).toBeVisible();const done=playback.getByRole('button',{name:'Done',exact:true});if(await done.isVisible())await done.click();}

test('new-player explanation can be skipped, reopened and completed without changing any saved world',async({page},info)=>{
 if(info.project.name==='desktop-chromium')await page.setViewportSize({width:1265,height:714});
 await install(page);const original=await saved(page);
 await expect(intro(page)).toContainText('People can refuse, plans can fail');await inViewport(page,intro(page));
 for(const name of ['Continue introduction','Skip introduction'])await inViewport(page,intro(page).getByRole('button',{name,exact:true}));
 expect(await intro(page).locator('[class*=introductionContent]').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'normal-size first explanation should fit without scrolling').toBe(true);
 await page.screenshot({path:info.outputPath('first-introduction.png')});
 await intro(page).getByRole('button',{name:'Skip introduction',exact:true}).click();await expect(intro(page)).toHaveCount(0);expect(await saved(page)).toBe(original);
 await page.getByRole('button',{name:'Help and options',exact:true}).click();await page.getByRole('button',{name:'How to play',exact:true}).click();
 await expect(intro(page)).toBeVisible();await intro(page).getByRole('button',{name:'Continue introduction',exact:true}).click();await expect(intro(page)).toContainText('sending it starts the attempt');await expect(intro(page)).toContainText('Start voice play');
 expect(await intro(page).locator('[class*=introductionContent]').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'normal-size input explanation should fit without scrolling').toBe(true);
 await page.screenshot({path:info.outputPath('input-introduction.png')});
 await intro(page).getByRole('button',{name:'Continue introduction',exact:true}).click();await expect(intro(page)).toContainText('Try something of your own.');
 expect(await intro(page).locator('[class*=introductionContent]').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'normal-size final explanation should fit without scrolling').toBe(true);
 await intro(page).getByRole('button',{name:'Start playing',exact:true}).click();expect(await saved(page)).toBe(original);
 await page.reload();await expect(mode(page)).toBeVisible();await expect(intro(page)).toHaveCount(0);expect(await saved(page)).toBe(original);
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('room-mode-main-preserved');
});

test('room view retains drafts and world state through panels, camera, enlarged text and reduced motion',async({page},info)=>{
 if(info.project.name==='desktop-chromium')await page.setViewportSize({width:1265,height:714});
 await page.emulateMedia({reducedMotion:'reduce'});await install(page,undefined,true);const original=await saved(page);
 await page.getByRole('button',{name:'Write',exact:true}).click();await field(page).fill('Could I make a quiet screen from the cloak?');await close(page);
 for(const name of ['Things','Journal','Journey']){await page.getByRole('button',{name,exact:true}).click();await inViewport(page,page.getByRole('button',{name:'Back to the room',exact:true}));await close(page);}
 await page.getByRole('button',{name:'Write',exact:true}).click();await expect(field(page)).toHaveValue('Could I make a quiet screen from the cloak?');await close(page);
 await openView(page);await page.getByRole('button',{name:'Page view',exact:true}).click();await expect(mode(page)).toHaveCount(0);if(!(await page.getByRole('button',{name:'Enter room view',exact:true}).isVisible()))await page.getByRole('button',{name:'Help and options',exact:true}).click();await page.getByRole('button',{name:'Enter room view',exact:true}).click();await expect(mode(page)).toBeVisible();
 await page.getByRole('button',{name:'Write',exact:true}).click();await expect(field(page)).toHaveValue('Could I make a quiet screen from the cloak?');await close(page);
 for(const name of ['Start voice play','Write','Things','Journal','Journey'])await inViewport(page,page.getByRole('button',{name,exact:true}));
 await openView(page);await inViewport(page,page.getByRole('button',{name:'Show the whole room',exact:true}));
 await page.getByRole('button',{name:'Zoom in',exact:true}).click();await expect(mode(page)).toHaveCSS('--room-zoom','1.25');
 await page.screenshot({path:info.outputPath('room-zoomed.png')});
 await page.getByRole('button',{name:'Show the whole room',exact:true}).click();await expect(mode(page)).toHaveCSS('--room-zoom','1');
 if(await page.getByRole('button',{name:'View controls',exact:true}).isVisible())await page.keyboard.press('Escape');
 const painting=page.locator('[data-room-painting]');await inViewport(page,painting);expect((await painting.boundingBox())!.height).toBeGreaterThan(150);
 await page.screenshot({path:info.outputPath('room-fitted.png')});
 await page.addStyleTag({content:'html { font-size: 200% !important; }'});
 for(const name of ['Start voice play','Write','Things','Journal','Journey']){const button=page.getByRole('button',{name,exact:true});await inViewport(page,button);expect(await button.evaluate(el=>el.scrollWidth<=el.clientWidth+1),`${name} must remain readable at 200% text size`).toBe(true);}
 expect((await painting.boundingBox())!.width).toBeGreaterThanOrEqual(239);await painting.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('room-large-text-closed.png')});
 await page.getByRole('button',{name:'Write',exact:true}).click();await inViewport(page,page.getByRole('button',{name:'Back to the room',exact:true}));await expect(field(page)).toHaveValue('Could I make a quiet screen from the cloak?');
 await field(page).scrollIntoViewIfNeeded();await inViewport(page,field(page));await page.screenshot({path:info.outputPath('room-large-text.png')});await close(page);
 expect(await saved(page)).toBe(original);expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('room-mode-main-preserved');
});

test('continuing a journey skips forced onboarding and keeps refusal and partial outcome readable in the room',async({page},info)=>{
 if(info.project.name==='desktop-chromium')await page.setViewportSize({width:1265,height:714});
 const save:Save=newLivingSave();save.entries.push({proposal:proposal([effect({kind:'reflect',text:'There is more than one way through.'})]),roll:0});
 let calls=0;await page.route('**/api/living-dungeon/journey',r=>reply(r,++calls===1?proposal([effect({target:'gary',text:'No. Keep the cheese; I am not lending you my key for that.'})]):interruptedGatePlan));
 await install(page,save);await expect(intro(page)).toHaveCount(0);
 await write(page,'Will you lend me the key for the cheese?');await finish(page);
 const receipt=page.getByRole('region',{name:'What matters now',exact:true});await expect(receipt).toContainText('No. Keep the cheese');await expect(receipt).not.toContainText('It worked.');await inViewport(page,receipt);
 await page.screenshot({path:info.outputPath('room-refusal.png')});
 await write(page,'Open the gate, wait, then brace it.');await finish(page);await expect(receipt).toContainText('Plan stopped. Gary closed the gate again.');await expect(receipt).not.toContainText('now open');
 await inViewport(page,receipt);await page.screenshot({path:info.outputPath('room-partial-outcome.png')});
 const committed=await saved(page);await page.reload();await expect(mode(page)).toBeVisible();await expect(intro(page)).toHaveCount(0);expect(await saved(page)).toBe(committed);expect(calls).toBe(2);
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('room-mode-main-preserved');
});
