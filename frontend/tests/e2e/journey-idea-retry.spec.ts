import {test,expect,type Page,type Route} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {effect,proposal} from '../fixtures/journey';
import {installVoiceTiming,voiceTimings,summarizeVoice} from '../fixtures/voice-timing';
import {compose,closePanel,openPanel,finishAction} from './journey-navigation';
import type {ConversationContext} from '../../app/living-dungeon/journey/conversation';
type Sent={text:string;save:Save;requestId:string;conversation:ConversationContext};
const field=(page:Page)=>page.getByLabel('Describe your action and what you hope it will do.');
const bubble=(page:Page)=>page.getByRole('complementary',{name:'Speak with Tilly'});
const saved=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
const outcome=proposal([effect({kind:'sound',target:'bell'})],{risk:'uncertain'});
function reply(route:Route){const b:Sent=route.request().postDataJSON(),world=restoreSave(b.save)!;return {runId:b.save.runId,revision:world.turn,requestId:b.requestId};}
const fail=(route:Route,seconds=0)=>route.fulfill({json:{...reply(route),source:'unavailable',proposal:null,message:'Tilly could not finish considering that idea. Nothing happened. You can edit it or try again.',failureCode:'provider',providerFailure:{status:503,code:'server_is_overloaded',retryAfterSeconds:seconds}}});
const succeed=(route:Route)=>route.fulfill({json:{...reply(route),source:'ai',proposal:outcome}});
async function start(page:Page){
 await page.addInitScript(({main,expanded})=>{localStorage.setItem(main,'preserved');localStorage.setItem(expanded,'preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{main:SAVE_KEY,expanded:EXPEDITION_SAVE_KEY});
 await page.goto('/living-dungeon/learn');await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function preserved(page:Page){for(const key of [SAVE_KEY,EXPEDITION_SAVE_KEY])expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('preserved');}

test('retry keeps the original selected target despite inspection, respects cooldown and commits only once',async({page},info)=>{
 await start(page);const sent:Sent[]=[];let release!:()=>void;
 await page.route('**/api/living-dungeon/journey',async route=>{sent.push(route.request().postDataJSON());if(sent.length===1)return fail(route,3);await new Promise<void>(r=>release=r);await succeed(route);});
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
 await compose(page,'Distract him with the bell.');await expect(page.getByText('No reply this time',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:/^Retry in \ds$/})).toBeDisabled();expect(await saved(page)).toBeNull();expect(sent.length).toBe(1);
 await closePanel(page);await page.getByRole('button',{name:'Inspect Milo Wrongturn',exact:true}).click();await closePanel(page);await openPanel(page,'rook');
 await expect(field(page)).toHaveValue('Distract him with the bell.');await expect(page.getByText('About Gary',{exact:false})).toBeVisible();
 await page.screenshot({path:info.outputPath('written-retry.png'),fullPage:false});
 await page.getByRole('button',{name:'Retry this idea',exact:true}).click();await expect.poll(()=>!!release).toBe(true);
 expect(sent.length).toBe(2);expect(sent[1].text).toBe(sent[0].text);expect(sent[1].conversation).toEqual(sent[0].conversation);expect(sent[1].conversation.selected).toBe('gary');
 expect(sent[1].requestId).not.toBe(sent[0].requestId);expect(await saved(page)).toBeNull();release();await finishAction(page);
 expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(1);expect(sent.length).toBe(2);await preserved(page);
});

test('editing after a network failure starts the new idea using the newly selected reference',async({page})=>{
 await start(page);const sent:Sent[]=[];
 await page.route('**/api/living-dungeon/journey',route=>{sent.push(route.request().postDataJSON());return sent.length===1?route.abort('failed'):succeed(route);});
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);await compose(page,'Talk to him.');
 await expect(page.getByRole('button',{name:'Retry this idea',exact:true})).toBeVisible();expect(await saved(page)).toBeNull();
 await closePanel(page);await page.getByRole('button',{name:'Inspect Milo Wrongturn',exact:true}).click();await closePanel(page);await openPanel(page,'rook');
 await field(page).fill('No, distract Gary with the bell instead.');await expect(page.getByRole('button',{name:'Retry this idea',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Try this',exact:true}).click();await finishAction(page);
 expect(sent[1].text).toBe('No, distract Gary with the bell instead.');expect(sent[1].conversation.selected).toBe('milo');await preserved(page);
});

test('a cancelled retry cannot execute its late reply',async({page})=>{
 await start(page);let calls=0,release!:()=>void,arrived!:()=>void;const late=new Promise<void>(r=>arrived=r);
 await page.route('**/api/living-dungeon/journey',async route=>{if(++calls===1)return fail(route);await new Promise<void>(r=>release=r);await succeed(route).catch(()=>{});arrived();});
 await compose(page,'Ring the bell.');await page.getByRole('button',{name:'Retry this idea',exact:true}).click();await expect.poll(()=>!!release).toBe(true);
 await page.getByRole('button',{name:'Stop waiting',exact:true}).click();await field(page).fill('Wait. Just explain my options.');release();await late;
 await expect(field(page)).toHaveValue('Wait. Just explain my options.');expect(await saved(page)).toBeNull();expect(calls).toBe(2);await preserved(page);
});

for(const channel of ['voice','writing'] as const)test(`a spoken idea retries through ${channel} without recording or transcribing it again`,async({page},info)=>{
 await page.setViewportSize({width:390,height:844});await installVoiceTiming(page,Buffer.alloc(96));
 const sent:Sent[]=[];let transcriptions=0,speech=0;
 await page.route('**/api/living-dungeon/transcribe',r=>{transcriptions++;return r.fulfill({json:{text:'Distract him with the bell.'}});});
 await page.route('**/api/living-dungeon/journey',r=>{sent.push(r.request().postDataJSON());return sent.length===1?fail(r):succeed(r);});
 const pcm=Buffer.alloc(48000);for(let i=0;i<24000;i++)pcm.writeInt16LE(Math.round(Math.sin(i/20)*3000),i*2);
 await page.route('**/api/living-dungeon/speak',r=>{speech++;return r.fulfill({contentType:'audio/pcm',body:pcm});});
 await page.goto('/living-dungeon/learn');await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
 await page.getByRole('button',{name:'Speak with Tilly',exact:true}).click();await bubble(page).getByRole('button',{name:'Start talking',exact:true}).click();
 await bubble(page).getByRole('button',{name:'Send to Tilly',exact:true}).click();await expect(bubble(page).getByText('No reply this time',{exact:true})).toBeVisible();
 await expect(bubble(page).getByRole('button',{name:'Listen',exact:true})).toHaveCount(0);expect(speech).toBe(0);expect(await saved(page)).toBeNull();
 await bubble(page).getByText('Your idea · ready to retry',{exact:true}).click();await expect(bubble(page).getByText('Distract him with the bell.',{exact:true})).toBeVisible();
 await page.screenshot({path:info.outputPath('spoken-retry.png')});
 if(channel==='writing')await bubble(page).getByRole('button',{name:'Write instead',exact:true}).click();
 await page.getByRole('button',{name:'Retry this idea',exact:true}).click();await finishAction(page);
 expect(sent).toHaveLength(2);expect(transcriptions).toBe(1);expect(sent[1].text).toBe(sent[0].text);expect(sent[1].conversation).toEqual(sent[0].conversation);expect(sent[1].conversation.selected).toBe('gary');
 expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(1);
 if(channel==='voice'){
  await expect.poll(async()=>summarizeVoice((await voiceTimings(page))[0]).audioWasRunning).toBe(true);
  expect(summarizeVoice((await voiceTimings(page))[0]).requests).toEqual({transcription:1,interpretation:2,speech:1});
 }else expect(speech).toBe(0);
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('voice-timing-main-preserved');
 expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe('voice-timing-expanded-preserved');
});

test('a failed short answer retains the unresolved conversation and HTTP retry delay',async({page})=>{
 await start(page);const sent:Sent[]=[];
 await page.route('**/api/living-dungeon/journey',route=>{
  sent.push(route.request().postDataJSON());
  if(sent.length===1)return route.fulfill({json:{...reply(route),source:'ai',proposal:proposal([],{status:'clarify',reason:'Which object should make the sound?'})}});
  if(sent.length===2)return route.fulfill({status:503,headers:{'Retry-After':'2'},json:{message:'temporarily unavailable'}});
  return succeed(route);
 });
 await compose(page,'Distract Gary with a noise.');await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();
 await field(page).fill('the bell');await page.getByRole('button',{name:'Try this',exact:true}).click();
 await expect(page.getByRole('button',{name:/^Retry in \ds$/})).toBeDisabled();expect(await saved(page)).toBeNull();
 await page.getByRole('button',{name:'Retry this idea',exact:true}).click();await finishAction(page);
 expect(sent[2].text).toBe('the bell');expect(sent[2].conversation).toEqual(sent[1].conversation);
 expect(sent[2].conversation.turns).toEqual([{attempt:'Distract Gary with a noise.',question:'Which object should make the sound?',selected:null}]);
 expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(1);await preserved(page);
});

test('a direct room action clears the failed idea instead of retrying it in the changed room',async({page})=>{
 await start(page);let calls=0;await page.route('**/api/living-dungeon/journey',r=>{calls++;return fail(r);});
 await compose(page,'Ring the bell.');await expect(page.getByRole('button',{name:'Retry this idea',exact:true})).toBeVisible();
 await closePanel(page);await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();
 await page.getByRole('button',{name:'Attack Gary',exact:true}).click();await finishAction(page);await openPanel(page,'rook');
 await expect(page.getByRole('button',{name:'Retry this idea',exact:true})).toHaveCount(0);await expect(field(page)).toHaveValue('');
 expect(calls).toBe(1);expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(1);await preserved(page);
});
