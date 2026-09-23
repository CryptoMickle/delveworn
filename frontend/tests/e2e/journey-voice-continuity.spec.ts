import {test,expect,type Page} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave} from '../../app/living-dungeon/journey/engine';
import {proposal,effect} from '../fixtures/journey';
const bell=proposal([effect({kind:'move',target:'bell',place:'player'})],{understanding:'Pick up the brass bell.'});
const bubble=(page:Page)=>page.getByRole('complementary',{name:'Speak with Tilly'});
const failure='Audit: Tilly audio is unavailable. You can still read her reply.';
async function setup(page:Page){
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(({save,key,main})=>{
    localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'audit-main-sentinel');
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
    Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}});
    class Recorder{static isTypeSupported(){return true;}state='inactive';mimeType='audio/mp4';ondataavailable?:(event:{data:Blob})=>void;onstop?:()=>void;start(){this.state='recording';}stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable?.({data:new Blob([new Uint8Array(96)],{type:this.mimeType})});this.onstop?.();});}}
    Object.defineProperty(window,'MediaRecorder',{configurable:true,value:Recorder});
  },{save:newLivingSave(),key:GUIDE_SAVE_KEY,main:SAVE_KEY});
  // Every application AI/audio route is mocked; no microphone or provider use.
  await page.route('**/api/living-dungeon/transcribe',route=>route.fulfill({json:{text:'Pick up the brass bell.'}}));
  let speechRequests=0;
  await page.route('**/api/living-dungeon/speak',route=>{speechRequests++;return route.fulfill({status:503,json:{message:failure}});});
  return()=>speechRequests;
}
async function send(page:Page){await page.goto('/living-dungeon/learn',{waitUntil:'networkidle'});await page.getByRole('button',{name:'Speak with Tilly',exact:true}).click();await bubble(page).getByRole('button',{name:'Start talking',exact:true}).click();await expect(bubble(page).getByText('Listening',{exact:true})).toBeVisible();await bubble(page).getByRole('button',{name:'Send to Tilly',exact:true}).click();}
for(const target of ['Things','Journal','Inspect Gary'])test(`a pending spoken action survives ${target} and executes exactly once`,async({page},info)=>{
  const speech=await setup(page);let release!:()=>void;let requests=0;
  await page.route('**/api/living-dungeon/journey',async route=>{requests++;const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await new Promise<void>(r=>release=r);await route.fulfill({json:{source:'ai',proposal:bell,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
  await send(page);await expect(bubble(page).getByText('Tilly is considering your idea…')).toBeVisible();await expect.poll(()=>!!release).toBe(true);
  const control=target==='Inspect Gary'?page.getByRole('button',{name:target,exact:true}):page.getByRole('navigation',{name:'Room actions'}).getByRole('button',{name:target,exact:true});
  await control.click();release();
  await expect(page.getByLabel('Room playback')).toBeVisible();await expect.poll(()=>speech()).toBe(1);
  const saved=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY),w=restoreSave(JSON.parse(saved!))!;
  expect(w.turn).toBe(1);expect(w.things.find(t=>t.id==='bell')!.place).toBe('player');expect(requests).toBe(1);
  expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('audit-main-sentinel');
  await page.screenshot({path:info.outputPath('action-after-inspection.png')});
});
test('failed automatic readback is visible with the portrait closed and retry does not repeat the action',async({page},info)=>{
  const speech=await setup(page);let requests=0;
  await page.route('**/api/living-dungeon/journey',route=>{requests++;const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:bell,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
  await send(page);await expect(page.getByLabel('Room playback')).toBeVisible();await expect(bubble(page).getByRole('region',{name:'Tilly voice conversation'})).toHaveCount(0);
  await expect(bubble(page).getByRole('alert')).toContainText('Voice interrupted');
  const saved=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
  await page.screenshot({path:info.outputPath('visible-readback-retry.png')});
  await page.getByRole('button',{name:'Hear reply again',exact:true}).click();await expect.poll(()=>speech()).toBe(2);
  expect(requests).toBe(1);expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(saved);expect(restoreSave(JSON.parse(saved!))!.turn).toBe(1);
});
