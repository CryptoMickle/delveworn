import {test,expect,type Page,type Route} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,openPanel,closePanel,finishAction,onPhone} from './journey-navigation';
import {installVoiceTiming} from '../fixtures/voice-timing';
const field=(page:Page)=>page.getByLabel('Describe your action and what you hope it will do.');
const read=async(page:Page)=>{const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);return raw?restoreSave(JSON.parse(raw)):null;};
const reply=(route:Route,proposal:Proposal)=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return {source:'ai',proposal,runId:w.runId,revision:w.turn,requestId:b.requestId};};
const advice=p([e({kind:'reflect',target:'player',text:'Keep the bell quiet until you are ready. Gary is still watching Milo.'})]);
async function start(page:Page){
 await page.addInitScript(({main,expanded})=>{localStorage.setItem(main,'main-preserved');localStorage.setItem(expanded,'expanded-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{main:SAVE_KEY,expanded:EXPEDITION_SAVE_KEY});
 await page.goto('/living-dungeon/learn');await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function preserved(page:Page){
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('main-preserved');
 expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe('expanded-preserved');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
}

test('a short clarification has an empty answer field and retains the original request through inspection',async({page},info)=>{
 await start(page);const requests:Record<string,unknown>[]=[];
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON();requests.push(b);return route.fulfill({json:reply(route,requests.length===1?p([],{status:'clarify',understanding:'You want to distract Gary.',reason:'Which object should make the sound?'}):p([e({kind:'sound',target:'bell'})],{risk:'uncertain'}))});});
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
 const original='Distract him with something that makes noise.';await compose(page,original);
 await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();await expect(field(page)).toHaveValue('');
 await expect(page.getByText(`Your request: ${original}`,{exact:true})).toBeVisible();expect(await read(page)).toBeNull();
 await closePanel(page);await page.getByRole('button',{name:'Inspect Milo Wrongturn',exact:true}).click();await closePanel(page);await openPanel(page,'rook');
 if(onPhone(page)){await expect(field(page)).not.toBeFocused();await expect(page.getByText('Which object should make the sound?',{exact:true})).toBeInViewport({ratio:1});}
 await expect(page.getByText('You were pointing to Gary.',{exact:true})).toBeVisible();
 await expect(page.getByText('Selected now: Milo Wrongturn.',{exact:true})).toBeVisible();
 await page.screenshot({path:info.outputPath('clarification-references.png'),fullPage:!onPhone(page)});
 await field(page).fill('the bell');await page.getByRole('button',{name:'Try this',exact:true}).click();await finishAction(page);
 expect(requests[1].text).toBe('the bell');expect(requests[1].conversation).toEqual({selected:'milo',turns:[{attempt:original,question:'Which object should make the sound?',selected:'gary'}]});
 expect((await read(page))!.lastSound?.source).toBe('bell');expect((await read(page))!.turn).toBe(1);
 if(onPhone(page))await expect(page.getByLabel('Room outcome',{exact:true})).toBeInViewport({ratio:1});
 await page.screenshot({path:info.outputPath('short-answer.png'),fullPage:!onPhone(page)});await preserved(page);
});


for(const redirect of [false,true])test(`clarification ${redirect?'can explicitly switch to the newly inspected person':'keeps the earlier person after inspecting someone else'}`,async({page})=>{
 await start(page);const requests:Record<string,unknown>[]=[];
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON();requests.push(b);
  // This stub consumes the actual references sent by the browser. It does not
  // test language understanding; the real-provider probe covers that boundary.
  const target=redirect?b.conversation.selected:b.conversation.turns[0]?.selected??b.conversation.selected;
  return route.fulfill({json:reply(route,requests.length===1?p([],{status:'clarify',understanding:'You want to ask a question.',reason:'What would you like to ask?'}):p([e({kind:'say',target:'player',text:b.text}),e({kind:'say',target,text:'I am waiting here.'})]))});
 });
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);await compose(page,'Ask him a question.');
 await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();
 await closePanel(page);await page.getByRole('button',{name:'Inspect Milo Wrongturn',exact:true}).click();await closePanel(page);await openPanel(page,'rook');
 if(redirect)await page.getByRole('button',{name:'Change my approach',exact:true}).click();
 await field(page).fill(redirect?'Ask him what he is waiting for.':'What are you waiting for?');
 await page.getByRole('button',{name:'Try this',exact:true}).click();await finishAction(page);
 const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY),save=JSON.parse(raw!);
 expect(save.entries.at(-1).proposal.effects.filter((x:{kind:string;target:string})=>x.kind==='say'&&x.target!=='player').map((x:{target:string})=>x.target)).toEqual([redirect?'milo':'gary']);
 expect((requests[1].conversation as {turns:unknown[]}).turns).toHaveLength(redirect?0:1);
 expect((await read(page))!.turn).toBe(1);await preserved(page);
});

test('changing approach restores the original idea or keeps an already-written replacement',async({page})=>{
 await start(page);await page.route('**/api/living-dungeon/journey',route=>route.fulfill({json:reply(route,p([],{status:'clarify',reason:'Which object do you mean?'}))}));
 const original='Use it to help Milo.';await compose(page,original);await expect(field(page)).toHaveValue('');
 await page.getByRole('button',{name:'Change my approach',exact:true}).click();await expect(field(page)).toHaveValue(original);
 await page.getByRole('button',{name:'Try this',exact:true}).click();await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();
 await field(page).fill('No, just ask Gary what he wants.');await page.getByRole('button',{name:'Change my approach',exact:true}).click();
 await expect(field(page)).toHaveValue('No, just ask Gary what he wants.');expect(await read(page)).toBeNull();await preserved(page);
});

test('inspecting while Tilly thinks keeps the sent reference and commits the reply only once',async({page})=>{
 await start(page);let release!:()=>void;let selected:unknown;
 await page.route('**/api/living-dungeon/journey',async route=>{selected=route.request().postDataJSON().conversation.selected;const json=reply(route,advice);await new Promise<void>(r=>release=r);await route.fulfill({json});});
 await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);await compose(page,'What should I do about him? Just give advice.');
 await expect.poll(()=>!!release).toBe(true);await closePanel(page);await page.getByRole('button',{name:'Inspect Milo Wrongturn',exact:true}).click();await closePanel(page);
 release();await finishAction(page);expect(selected).toBe('gary');expect((await read(page))!.turn).toBe(0);
 const before=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
 await page.getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);
 expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(before);await preserved(page);
});

test('a cancelled late reply cannot replace the new idea or spend a turn',async({page})=>{
 await start(page);let release!:()=>void,arrived!:()=>void,calls=0;const late=new Promise<void>(r=>arrived=r);
 await page.route('**/api/living-dungeon/journey',async route=>{
  const first=++calls===1;const json=reply(route,first?p([e({kind:'sound',target:'bell'})],{risk:'uncertain'}):advice);
  if(first)await new Promise<void>(r=>release=r);
  await route.fulfill({json}).catch(()=>{});if(first)arrived();
 });
 const original='Ring the bell now.';await compose(page,original);await expect.poll(()=>!!release).toBe(true);
 await page.getByRole('button',{name:'Stop waiting',exact:true}).click();await expect(field(page)).toHaveValue(original);
 await field(page).fill('No, just give me advice.');await page.getByRole('button',{name:'Try this',exact:true}).click();await finishAction(page);
 release();await late;expect((await read(page))!.turn).toBe(0);expect((await read(page))!.lastSound).toBeNull();
 await expect(page.getByLabel('Room outcome',{exact:true})).toContainText('Keep the bell quiet');expect(calls).toBe(2);await preserved(page);
});

for(const [width,height,large] of [[320,568,false],[390,844,false],[844,390,false],[932,430,true]] as const)test(`latest reply stays visible at ${width}×${height}${large?' with large text':''}`,async({page},info)=>{
 await page.setViewportSize({width,height});await start(page);if(large)await page.addStyleTag({content:'html,main{font-size:24px!important}'});
 await page.route('**/api/living-dungeon/journey',route=>route.fulfill({json:reply(route,advice)}));await compose(page,'What should I do now?');await finishAction(page);
 const outcome=page.getByRole('button',{name:'Room outcome',exact:true});await expect(outcome).toBeInViewport({ratio:1});
 for(const name of ['Write to Tilly','Things','Journal','Speak with Tilly'])await expect(page.getByRole('button',{name,exact:true})).toBeInViewport({ratio:1});
 const before=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
 // The resize assertions finish before the room/portrait art may reach WebKit.
 await page.waitForLoadState('networkidle');await page.screenshot({path:info.outputPath(`visible-${width}.png`)});
 await outcome.click();await expect(page.getByText('Keep the bell quiet until you are ready. Gary is still watching Milo.',{exact:false}).last()).toBeVisible();
 await expect(field(page)).toHaveValue('');await closePanel(page);await expect(outcome).toBeInViewport({ratio:1});
 expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(before);await preserved(page);
});


test('a spoken clarification keeps the earlier written reference after inspecting someone else',async({page})=>{
 await page.setViewportSize({width:390,height:844});await installVoiceTiming(page,Buffer.alloc(96));
 const requests:Record<string,unknown>[]=[];let speech=0,transcriptions=0;
 await page.route('**/api/living-dungeon/transcribe',route=>{transcriptions++;return route.fulfill({json:{text:'The bell.'}});});
 await page.route('**/api/living-dungeon/speak',route=>{speech++;return route.fulfill({contentType:'audio/pcm',body:Buffer.alloc(48000)});});
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON();requests.push(b);return route.fulfill({json:reply(route,requests.length===1?p([],{status:'clarify',reason:'What should make the noise?'}):p([e({kind:'sound',target:'bell'})],{risk:'uncertain'}))});});
 await page.goto('/living-dungeon/learn');await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);await compose(page,'Distract him with a noise.');
 await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();await closePanel(page);
 await page.getByRole('button',{name:'Inspect Milo Wrongturn',exact:true}).click();await closePanel(page);
 await page.getByRole('button',{name:'Speak with Tilly',exact:true}).click();
 const bubble=page.getByRole('complementary',{name:'Speak with Tilly'});
 await bubble.getByRole('button',{name:'Start talking',exact:true}).click();await bubble.getByRole('button',{name:'Send to Tilly',exact:true}).click();await finishAction(page);
 expect(requests).toHaveLength(2);expect(requests[1].text).toBe('The bell.');
 expect(requests[1].conversation).toEqual({selected:'milo',turns:[{attempt:'Distract him with a noise.',question:'What should make the noise?',selected:'gary'}]});
 await expect.poll(()=>speech).toBe(1);expect(transcriptions).toBe(1);expect((await read(page))!.turn).toBe(1);
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('voice-timing-main-preserved');
 expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe('voice-timing-expanded-preserved');
});
