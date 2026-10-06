import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import captured from '../fixtures/creative-materials-live.json';
import {HEART_SAVE_KEY,GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,travelProposal,restoreSave,resolve,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../../app/living-dungeon/journey/interaction-staging';
import {beatDuration} from '../../app/living-dungeon/journey/room-events';
import {compose} from './journey-navigation';
import {append} from '../fixtures/journey-memory';
import {effect,proposal,loan,rescue,wait} from '../fixtures/journey';
import {reportSave} from '../fixtures/report-delivery';

type TimingCase={name:string;save:Save;text:string;proposal:Proposal;roll:number;key:string;path:string;historical?:{ms:number;timing:string}};
const cases:TimingCase[]=captured.records.map((record,index)=>({name:`captured action ${index+1}`,save:record.save as unknown as Save,text:record.text,proposal:record.reply.proposal as Proposal,roll:0,key:HEART_SAVE_KEY,path:'/living-dungeon/heart',historical:{ms:record.ms,timing:record.timing}}));
const readyToTravel=newLivingSave();append(readyToTravel,loan);append(readyToTravel,rescue);
const reference=(name:string,save:Save,plan:Proposal,roll=0):TimingCase=>({name,save,text:'Exercise this recorded reference action.',proposal:plan,roll,key:GUIDE_SAVE_KEY,path:'/living-dungeon/learn'});
cases.push(
 reference('short conversation',newLivingSave(),proposal([effect({target:'player',text:'Gary, what do you want?'}),effect({target:'gary',text:'Return my key before you leave.'})])),
 reference('item handover',newLivingSave(),loan),
 reference('failed attempt',newLivingSave(),proposal([effect({kind:'tag',target:'gary',tag:'friendly',enabled:true})],{risk:'uncertain'}),99),
 reference('report delivery',reportSave(true),wait),
 reference('room transition',readyToTravel,travelProposal(restoreSave(readyToTravel)!,1))
);

type Clock={events:{stage:string;ms:number}[];started:number;beats:number;lastBeat:Element|null};
declare global {interface Window {__playbackClock:Clock}}
for(const [index,record] of cases.entries())test(`${record.name} measures actual browser playback without paid calls`,async({page},info)=>{
 test.setTimeout(90_000);
 const before=record.save;
 const world=restoreSave(before)!,proposal=record.proposal,outcome=resolve(world,proposal,record.roll),moment=stageRoomTurn(world,proposal,outcome);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({save,key,other,roll})=>{
  localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(other,'timing-other-preserved');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(Math.ceil(roll/100*4294967296));return a;}) as typeof crypto.getRandomValues;
  const clock:Clock=window.__playbackClock={events:[],started:0,beats:0,lastBeat:null};
  const mark=(stage:string)=>{if(clock.started&&!clock.events.some(e=>e.stage===stage))clock.events.push({stage,ms:performance.now()-clock.started});};
  const originalFetch=window.fetch;
  window.fetch=async(...args)=>{const url=String(args[0]);if(url.includes('/api/living-dungeon/journey')){clock.started=performance.now();mark('send');const response=await originalFetch(...args);mark('response-headers');const json=response.json.bind(response);response.json=async()=>{const value=await json();mark('response-parsed');return value;};return response;}return originalFetch(...args);};
  const setItem=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){setItem.call(this,k,v);if(k===key)mark('save');};
  const observe=()=>{
   if(!clock.started)return;
   const beat=document.querySelector('[data-room-event]');
   if(beat&&beat!==clock.lastBeat){clock.beats++;clock.lastBeat=beat;mark('first-room-frame');requestAnimationFrame(()=>requestAnimationFrame(()=>mark('first-room-paint-opportunity')));}
   if(beat&&beat.getAttribute('data-room-event')!=='approach'&&!beat.textContent?.startsWith('Preparing materials'))mark('first-consequence-frame');
   if(clock.beats&&!beat&&document.querySelector('[aria-label="Room playback"]'))mark('playback-finished');
   const next=document.querySelector<HTMLButtonElement>('[aria-label="Room actions"] button')??document.querySelector<HTMLTextAreaElement>('#journey-words');
   if(clock.beats&&next&&!next.disabled)mark('next-input-available');
  };
  const observer=new MutationObserver(observe);observer.observe(document,{subtree:true,childList:true,attributes:true});
 },{save:before,key:record.key,other:SAVE_KEY,roll:record.roll});
 await page.route('**/api/living-dungeon/**',route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  const body=route.request().postDataJSON();return route.fulfill({json:{source:'ai',proposal,revision:world.turn,runId:body.save.runId,requestId:body.requestId}});
 });
 await page.goto(record.path);await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await compose(page,record.text);
 await expect.poll(()=>page.evaluate(()=>window.__playbackClock.events.some(e=>e.stage==='playback-finished')),{timeout:60_000}).toBe(true);
 const clock=await page.evaluate(()=>({events:window.__playbackClock.events,beats:window.__playbackClock.beats}));
 const at=(stage:string)=>clock.events.find(e=>e.stage===stage)!.ms;
 expect(at('save')).toBeGreaterThanOrEqual(at('response-parsed'));expect(at('first-room-frame')).toBeGreaterThanOrEqual(at('save'));
 const playbackMs=at('playback-finished')-at('first-room-frame');
 const calculatedPlaybackMs=moment.beats.reduce((sum,beat)=>sum+beatDuration(beat),0);
 // The recorded support swap must finish on the shortened browser timeline,
 // not merely compute shorter waits while an older built client still lingers.
 if(index===1){
  expect(calculatedPlaybackMs).toBeLessThanOrEqual(9815.29605327143*.7);
  expect(playbackMs).toBeLessThanOrEqual(calculatedPlaybackMs+750);
 }
 await page.screenshot({path:info.outputPath('playback-finished.png')});
 const raw=await page.evaluate(key=>localStorage.getItem(key),record.key),after=restoreSave(JSON.parse(raw!) as Save)!;
 expect(after.turn).toBe(outcome.world.turn);expect(after.things).toEqual(outcome.world.things);expect(after.agreements).toEqual(outcome.world.agreements);
 const beforeReplay=raw;await page.getByRole('button',{name:'Replay room action',exact:true}).click();await page.getByRole('button',{name:'Done',exact:true}).click();
 expect(await page.evaluate(key=>localStorage.getItem(key),record.key)).toBe(beforeReplay);
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('timing-other-preserved');expect(errors).toEqual([]);
 await writeFile(info.outputPath('timing.json'),JSON.stringify({record:index+1,reference:record.name,project:info.project.name,phase:process.env.LIVING_PLAYBACK_PHASE??'current',source:'Existing captured or synthetic reference proposal with mocked network; actual browser clock, normal motion, 1x. No human thinking, provider or audible voice measured.',historicalRequestMs:record.historical?.ms??null,historicalServerTiming:record.historical?.timing??null,calculatedPlaybackMs,measuredPlaybackMs:playbackMs,events:clock.events,observedBeats:clock.beats,worldHash:createHash('sha256').update(JSON.stringify(after)).digest('hex')},null,2));
});

test('preparation keeps physical routes, pause, speed, skip and reduced-motion replay',async({page},info)=>{
 test.setTimeout(90_000);const record=captured.records[2];
 await page.addInitScript(({save,key})=>{localStorage.setItem(key,JSON.stringify(save));crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{save:record.save,key:HEART_SAVE_KEY});
 await page.route('**/api/living-dungeon/**',route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  const body=route.request().postDataJSON();return route.fulfill({json:{...record.reply,runId:body.save.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/heart');await compose(page,record.text);
 const controls=page.getByLabel('Room playback'),action=page.locator('[data-room-event]');
 await controls.getByRole('button',{name:'Pause',exact:true}).click();
 const paused=await action.textContent();await page.waitForTimeout(300);expect(await action.textContent()).toBe(paused);
 for(let i=0;i<12&&await action.getAttribute('data-room-event')!=='transfer';i++)await controls.getByRole('button',{name:'Next',exact:true}).click();
 await expect(action).toContainText('Preparing materials');
 const item=action.locator('[data-interaction-material]').first();expect(await item.evaluate(el=>getComputedStyle(el).animationPlayState)).toBe('paused');
 await controls.getByRole('button',{name:'Playback speed',exact:true}).click();
 await expect(controls.getByRole('button',{name:'Playback speed',exact:true})).toHaveText('2×');
 expect(await item.evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeLessThanOrEqual(.25);
 await page.screenshot({path:info.outputPath('preparing-paused.png')});
 const committed=await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY);
 await controls.getByRole('button',{name:'Done',exact:true}).click();await expect(action).toHaveCount(0);
 const afterSkip=await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY);expect(afterSkip).toBe(committed);
 await page.emulateMedia({reducedMotion:'reduce'});await controls.getByRole('button',{name:'Replay room action',exact:true}).click();
 await expect(controls.getByRole('button',{name:'Replay room action',exact:true})).toBeVisible({timeout:15_000});
 expect(await page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY)).toBe(committed);
 await page.screenshot({path:info.outputPath('prepared-final.png')});
});
