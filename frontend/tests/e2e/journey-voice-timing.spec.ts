import {readFile,writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {SAVE_KEY,GUIDE_SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {proposal,effect} from '../fixtures/journey';
import {installVoiceTiming,voiceTimings,summarizeVoice} from '../fixtures/voice-timing';
const bubble=(page:Page)=>page.getByRole('complementary',{name:'Speak with Tilly'});
const question='Ask Gary why he is guarding Milo.';
const plan=proposal([effect({target:'player',text:'Gary, why are you guarding Milo?'}),effect({target:'gary',text:'He was measuring the exits. I am keeping him here until I know why.'})]);
const pcm=Buffer.alloc(48000);for(let i=0;i<24000;i++)pcm.writeInt16LE(Math.round(Math.sin(i/20)*3000),i*2);
const fixture=()=>Buffer.concat([Buffer.from('RIFF'),Buffer.alloc(4),Buffer.from('WAVE'),pcm]);
const saved=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
async function preserved(page:Page){expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('voice-timing-main-preserved');expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe('voice-timing-expanded-preserved');}
async function open(page:Page){await page.goto('/living-dungeon/learn');await page.getByRole('button',{name:'Speak with Tilly',exact:true}).click();}
async function send(page:Page){await bubble(page).getByRole('button',{name:/^(Start talking|Speak again)$/}).click();await expect(bubble(page).getByRole('button',{name:'Send to Tilly',exact:true})).toBeVisible();await bubble(page).getByRole('button',{name:'Send to Tilly',exact:true}).click();}
async function finished(page:Page,index=0){await expect.poll(async()=>{const c=(await voiceTimings(page))[index];return !!c&&c.blocks>0&&c.ended===c.blocks&&c.events.some(e=>e.stage==='speak:done');},{timeout:40000}).toBe(true);}
async function mocked(page:Page){
 await installVoiceTiming(page,fixture());
 await page.route('**/api/living-dungeon/transcribe',async r=>{await new Promise(resolve=>setTimeout(resolve,120));await r.fulfill({json:{text:question}});});
 await page.route('**/api/living-dungeon/journey',async r=>{const b=r.request().postDataJSON(),w=restoreSave(b.save)!;await new Promise(resolve=>setTimeout(resolve,180));await r.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId},headers:{'Server-Timing':'journey;dur=180, provider_1;dur=140'}});});
 await page.route('**/api/living-dungeon/speak',async r=>{await new Promise(resolve=>setTimeout(resolve,100));await r.fulfill({body:pcm,contentType:'audio/pcm',headers:{'Server-Timing':'voice_response;dur=100','x-voice-attempts':'1'}});});
}
test('voice clock follows send, transcription, interpretation, room and scheduled sound without storing content',async({page},info)=>{
 await mocked(page);await open(page);await send(page);await finished(page);
 const [chain]=await voiceTimings(page),summary=summarizeVoice(chain);
 expect(summary.requests).toEqual({transcription:1,interpretation:1,speech:1});expect(summary.commits).toBe(1);expect(summary.audioWasRunning).toBe(true);
 const at=(stage:string)=>chain.events.find(e=>e.stage===stage)!.ms;
 for(const [a,b] of [['send','transcribe:start'],['transcribe:ready','journey:start'],['journey:ready','save'],['save','speak:start'],['speak:first-chunk','audio:first-sound']])expect(at(b)).toBeGreaterThanOrEqual(at(a));
 expect(summary.transcriptionMs).toBeGreaterThanOrEqual(110);expect(summary.interpretationMs).toBeGreaterThanOrEqual(170);
 // Room painting and sound start run in parallel on separate browser clocks.
 // Both follow the commit; the room must be visible before readback finishes.
 expect(summary.sendToRoomMs).toBeGreaterThanOrEqual(at('save'));
 expect(summary.sendToRoomMs).toBeLessThan(at('audio:finished'));
 expect(JSON.stringify(chain)).not.toMatch(/Gary|Milo|guarding|transcript|satchel|base64/);expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(1);
 await writeFile(info.outputPath('timing.json'),JSON.stringify({summary,chain},null,2));await preserved(page);
});
test('cancelled speech interpretation has no save or audio; the next recording gets its own clock',async({page})=>{
 await mocked(page);let release!:()=>void;
 await page.route('**/api/living-dungeon/journey',async r=>{const b=r.request().postDataJSON(),w=restoreSave(b.save)!;await new Promise<void>(resolve=>release=resolve);await r.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}}).catch(()=>{});});
 await open(page);await send(page);await expect.poll(()=>!!release).toBe(true);await bubble(page).getByRole('button',{name:'Cancel',exact:true}).click();release();
 await expect(bubble(page).getByRole('button',{name:'Speak again',exact:true})).toBeVisible();expect(await saved(page)).toBeNull();
 await page.unroute('**/api/living-dungeon/journey');await page.route('**/api/living-dungeon/journey',r=>{const b=r.request().postDataJSON(),w=restoreSave(b.save)!;return r.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await send(page);await finished(page,1);const [cancelled,current]=await voiceTimings(page);
 expect(cancelled.events.some(e=>e.stage==='cancel')).toBe(true);expect(cancelled.events.some(e=>e.stage==='save'||e.stage.startsWith('audio:'))).toBe(false);expect(summarizeVoice(current).commits).toBe(1);expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(1);await preserved(page);
});
test('readback retry adds only a speech request to the original clock',async({page},info)=>{
 await mocked(page);let calls=0;await page.route('**/api/living-dungeon/speak',r=>++calls===1?r.fulfill({status:503,json:{message:'Voice is unavailable. Retry reading this reply.'}}):r.fulfill({body:pcm,contentType:'audio/pcm'}));
 await open(page);await send(page);await expect(page.getByRole('button',{name:'Hear reply again',exact:true})).toBeVisible();const before=await saved(page);
 await page.getByRole('button',{name:'Hear reply again',exact:true}).click();await finished(page);const [chain]=await voiceTimings(page),summary=summarizeVoice(chain);
 expect(summary.requests).toEqual({transcription:1,interpretation:1,speech:2});expect(summary.commits).toBe(1);expect(chain.events.some(e=>e.stage==='retry-audio')).toBe(true);expect(await saved(page)).toBe(before);
 await writeFile(info.outputPath('retry-timing.json'),JSON.stringify({summary,chain},null,2));await preserved(page);
});
test('real voice chain measures first visit and a second round in the same browser',async({page},info)=>{
 test.skip(process.env.LIVING_REAL_VOICE_CHAIN!=='true'||!process.env.LIVING_VOICE_INPUT,'Explicitly authorized real STT, interpretation and Marin in isolated practice');test.setTimeout(180000);
 await installVoiceTiming(page,await readFile(process.env.LIVING_VOICE_INPUT!));await open(page);
 try{
  for(let i=0;i<2;i++){
   if(i){await page.getByRole('button',{name:'Speak with Tilly',exact:true}).click();}
   await send(page);await finished(page,i);
   const state=restoreSave(JSON.parse((await saved(page))!))!;expect(state.turn).toBe(i+1);expect(state.room).toBe(0);expect(state.things.find(t=>t.id==='milo')!.tags).toContain('bound');
   const chain=(await voiceTimings(page))[i],summary=summarizeVoice(chain);expect(summary.requests).toEqual({transcription:1,interpretation:1,speech:1});expect(summary.commits).toBe(1);expect(summary.audioWasRunning).toBe(true);
   expect(chain.events.filter(e=>e.stage.endsWith(':headers')).every(e=>e.status===200)).toBe(true);
   await page.screenshot({path:info.outputPath(`voice-round-${i+1}.png`),fullPage:false});
   if(!i)await page.waitForTimeout(12000);
  }
  await preserved(page);
 }finally{const chains=await voiceTimings(page);await writeFile(info.outputPath('real-chain-timing.json'),JSON.stringify({measurement:'Synthetic prerecorded input through production STT, interpretation and PCM; scheduled first non-silent samples, not acoustic phone latency. First browser visit is not a proven cold provider.',summaries:chains.map(summarizeVoice),chains},null,2));}
});
