import {test,expect,type Page} from '../../frontend/node_modules/@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave} from '../../frontend/app/living-dungeon/journey/engine';
import {proposal,effect} from '../../frontend/tests/fixtures/journey';
const bell=proposal([effect({kind:'move',target:'bell',place:'player'})],{understanding:'Pick up the brass bell.'});
const bubble=(page:Page)=>page.getByRole('complementary',{name:'Speak with Tilly'});
const failure='Audit: Tilly audio is unavailable. You can still read her reply.';
async function setup(page:Page){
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
for(const target of ['Things','Journal','Inspect Gary'])test(`audit: pending voice then physical ${target} click`,async({page},info)=>{
  const speech=await setup(page);let release:(()=>void)|undefined;let requestCount=0;
  await page.route('**/api/living-dungeon/journey',async route=>{requestCount++;const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await new Promise<void>(resolve=>{release=resolve;});await route.fulfill({json:{source:'ai',proposal:bell,revision:w.turn,runId:w.runId,requestId:b.requestId}}).catch(()=>{});});
  await send(page);await expect(bubble(page).getByText('Tilly is considering your idea…')).toBeVisible();await expect.poll(()=>Boolean(release)).toBe(true);
  const before=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  const control=target==='Inspect Gary'?page.getByRole('button',{name:target,exact:true}):page.getByRole('navigation',{name:'Room actions'}).getByRole('button',{name:target,exact:true});
  await page.screenshot({path:info.outputPath('pending-before-navigation.png')});
  const inViewport=await control.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight;});
  let clickable=true;let reason='';
  try{await control.click({trial:true,timeout:2000});}catch(e){clickable=false;reason=String(e).slice(0,600);}
  if(!clickable){release!();console.log(JSON.stringify({target,inViewport,clickable,reason,reproduction:'Not reachable; do not report this path as reproduced.'}));await info.attach('navigation-observation',{body:JSON.stringify({target,inViewport,clickable,reason},null,2),contentType:'application/json'});return;}
  // A standard hit-tested click on the visible actual control. No force click.
  await control.click();release!();await page.waitForTimeout(800);
  const after=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  const finding={target,inViewport,clickable,requestCount,speechRequests:speech(),saveUnchanged:before===after,turn:restoreSave(JSON.parse(after!))!.turn,playbackCount:await page.getByLabel('Room playback').count(),panelOpen:await page.getByRole('button',{name:'Close panel',exact:true}).isVisible()};
  console.log(JSON.stringify(finding));await info.attach('navigation-observation',{body:JSON.stringify(finding,null,2),contentType:'application/json'});await page.screenshot({path:info.outputPath('after-navigation-and-response.png')});
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('audit-main-sentinel');
  // Observation assertions: green means the reported cancellation is reproduced.
  expect(finding.requestCount).toBe(1);expect(finding.saveUnchanged).toBe(true);expect(finding.turn).toBe(0);expect(finding.speechRequests).toBe(0);expect(finding.playbackCount).toBe(0);expect(finding.panelOpen).toBe(true);
});
test('audit: committed voice action hides a readback failure until bubble reopened',async({page},info)=>{
  const speech=await setup(page);let requestCount=0;
  await page.route('**/api/living-dungeon/journey',route=>{requestCount++;const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:bell,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
  await send(page);await expect(page.getByLabel('Room playback')).toBeVisible();await expect.poll(()=>speech()).toBe(1);await page.waitForTimeout(300);
  const saved=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  const before={turn:restoreSave(JSON.parse(saved!))!.turn,bubbleOpen:await bubble(page).getByRole('region',{name:'Tilly voice conversation'}).count(),visibleError:await page.getByText(failure,{exact:true}).count(),alertText:await page.getByRole('alert').allTextContents()};
  await page.screenshot({path:info.outputPath('readback-failure-hidden.png')});
  await page.getByRole('button',{name:'Speak with Tilly',exact:true}).click();await expect(bubble(page).getByRole('alert')).toContainText(failure);
  const finding={before,after:{errorVisible:await bubble(page).getByRole('alert').isVisible(),saveUnchanged:saved===await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)},requestCount,speechRequests:speech()};
  console.log(JSON.stringify(finding));await info.attach('readback-error-observation',{body:JSON.stringify(finding,null,2),contentType:'application/json'});await page.screenshot({path:info.outputPath('readback-failure-reopened.png')});
  // The framework's route-announcement alert may exist; only a voice error is relevant.
  expect(before).toMatchObject({turn:1,bubbleOpen:0,visibleError:0});expect(before.alertText.join(' ')).not.toContain(failure);expect(finding.after.saveUnchanged).toBe(true);expect(requestCount).toBe(1);expect(speech()).toBe(1);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('audit-main-sentinel');
});
