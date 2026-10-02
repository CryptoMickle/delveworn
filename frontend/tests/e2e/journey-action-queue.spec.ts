import {test,expect,type Page,type Route} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {effect as e,proposal as p,wait} from '../fixtures/journey';
import {compose,openPanel,closePanel,finishAction,onPhone} from './journey-navigation';

const region=(page:Page)=>page.getByRole('region',{name:'Action queue',exact:true});
async function start(page:Page){
  await page.addInitScript(key=>{localStorage.setItem(key,'production-kept');},SAVE_KEY);
  await page.goto('/living-dungeon/learn');
  await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function openQueue(page:Page){
  await openPanel(page,'rook');
  const queue=region(page);
  if(!await queue.getByLabel('Next idea',{exact:true}).isVisible())await queue.getByRole('button',{name:/^Queue/}).click();
  return queue;
}
const reply=(route:Route,proposal:Proposal)=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return {source:'ai',proposal,runId:w.runId,revision:w.turn,requestId:b.requestId};};
test('ideas wait for current reply and playback, then use fresh state and their original reference',async({page},info)=>{
  test.setTimeout(90_000);await start(page);
  const requests:ReturnType<Route['request']>[]=[],bodies: {text:string;save:Parameters<typeof restoreSave>[0];conversation:{selected:string|null}}[]=[];
  let release!:()=>void;
  await page.route('**/api/living-dungeon/journey',async route=>{
    requests.push(route.request());bodies.push(route.request().postDataJSON());
    const json=reply(route,wait);
    if(requests.length===1)await new Promise<void>(r=>release=r);
    await route.fulfill({json});
  });
  await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
  await compose(page,'Wait a moment.');
  await expect.poll(()=>!!release).toBe(true);
  const queue=await openQueue(page);
  if(onPhone(page))await expect(queue.getByLabel('Next idea',{exact:true})).not.toBeFocused();
  await queue.getByLabel('Next idea',{exact:true}).fill('Wait and keep watching him.');
  await queue.getByRole('button',{name:'Add to queue',exact:true}).click();
  await queue.getByLabel('Next idea',{exact:true}).fill('Ask about the bell later.');
  expect(requests.length).toBe(1);
  await page.screenshot({path:info.outputPath('queue-while-thinking.png'),fullPage:!onPhone(page)});
  await closePanel(page);
  await page.getByRole('button',{name:'Inspect Milo Wrongturn',exact:true}).click();await closePanel(page);
  release();
  const playback=page.getByLabel('Room playback');
  await expect(playback.getByRole('button',{name:'Done',exact:true})).toBeVisible();
  await playback.getByRole('button',{name:'Pause',exact:true}).click();
  expect(requests.length).toBe(1);
  await playback.getByRole('button',{name:'Done',exact:true}).click();
  await expect.poll(()=>requests.length).toBe(2);
  await expect.poll(async()=>{const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);return raw&&restoreSave(JSON.parse(raw))?.turn;}).toBe(2);
  expect(restoreSave(bodies[1].save)!.turn).toBe(1);
  expect(bodies[1].conversation.selected).toBe('gary');
  expect(bodies[1].text).toBe('Wait and keep watching him.');
  await finishAction(page);
  await openQueue(page);await expect(region(page).getByLabel('Next idea',{exact:true})).toHaveValue('Ask about the bell later.');
  await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
  await openQueue(page);await expect(region(page).getByLabel('Next idea',{exact:true})).toHaveValue('');
  expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('production-kept');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

for(const failure of ['clarification','network','cancel'] as const)test(`queue pauses on ${failure} and keeps editable unsent ideas`,async({page})=>{
  test.setTimeout(90_000);await start(page);let release!:()=>void,calls=0;
  await page.route('**/api/living-dungeon/journey',async route=>{
    calls++;const json=reply(route,p([],{status:'clarify',understanding:'You want to use the bell.',reason:'What would you like to do with it?'}));
    await new Promise<void>(r=>release=r);
    await route.fulfill(failure==='network'?{status:503,json:{}}:{json}).catch(()=>{});
  });
  await compose(page,'Use the bell.');await expect.poll(()=>!!release).toBe(true);
  const queue=await openQueue(page);
  await queue.getByLabel('Next idea',{exact:true}).fill('Then ask Gary what he wants.');
  await queue.getByRole('button',{name:'Add to queue',exact:true}).click();
  if(failure==='cancel')await page.getByRole('button',{name:'Stop waiting',exact:true}).click();
  release();
  if(failure==='clarification')await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();
  if(failure==='network')await expect(page.getByRole('heading',{name:'No reply this time'})).toBeVisible();
  await openQueue(page);await expect(page.getByLabel('Queue status')).toContainText('Paused');
  await queue.getByRole('button',{name:'Edit queued idea 1'}).click();
  await queue.getByLabel('Edit queued idea',{exact:true}).fill('Wait for now.');
  await queue.getByRole('button',{name:'Save queued idea',exact:true}).click();
  await expect(queue.locator('li')).toContainText('Wait for now.');expect(calls).toBe(1);
  expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBeNull();
  await queue.getByRole('button',{name:'Remove queued idea 1'}).click();
  await expect(page.getByLabel('Queue status')).toHaveCount(0);
});

test('an interrupted room attempt pauses the queue instead of sending the next idea',async({page})=>{
  await start(page);let release!:()=>void,calls=0;
  await page.evaluate(()=>{crypto.getRandomValues=((a:Uint32Array)=>{a.fill(4294967295);return a;})as typeof crypto.getRandomValues;});
  await page.route('**/api/living-dungeon/journey',async route=>{calls++;const json=reply(route,p([e({kind:'sound',target:'bell'})],{risk:'bold'}));await new Promise<void>(r=>release=r);await route.fulfill({json});});
  await compose(page,'Ring the bell to distract Gary.');await expect.poll(()=>!!release).toBe(true);
  const queue=await openQueue(page);await queue.getByLabel('Next idea',{exact:true}).fill('Then wait.');await queue.getByRole('button',{name:'Add to queue',exact:true}).click();
  await closePanel(page);release();await finishAction(page);
  await expect(page.getByLabel('Queue status')).toContainText('Paused');expect(calls).toBe(1);
});

test('five-item limit, editing, reference clearing, pause and clear leave the current action intact',async({page})=>{
  test.setTimeout(90_000);await start(page);let release!:()=>void;
  const texts:string[]=[],references:unknown[]=[];
  await page.route('**/api/living-dungeon/journey',async route=>{
    const body=route.request().postDataJSON();texts.push(body.text);references.push(body.conversation.selected);
    const json=reply(route,wait);await new Promise<void>(r=>release=r);await route.fulfill({json});
  });
  await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
  await compose(page,'Wait once.');await expect.poll(()=>!!release).toBe(true);
  const queue=await openQueue(page);
  for(let i=1;i<=5;i++){await queue.getByLabel('Next idea',{exact:true}).fill(`Wait ${i}.`);await queue.getByRole('button',{name:'Add to queue',exact:true}).click();}
  await queue.getByLabel('Next idea',{exact:true}).fill('A sixth idea.');
  await expect(queue.getByRole('button',{name:'Add to queue',exact:true})).toBeDisabled();
  await queue.getByRole('button',{name:'Edit queued idea 2',exact:true}).click();
  await queue.getByLabel('Edit queued idea',{exact:true}).fill('Watch the door for a moment.');
  await queue.getByRole('button',{name:'Save queued idea',exact:true}).click();
  await queue.getByRole('button',{name:'Clear queued reference 2',exact:true}).click();
  await queue.getByRole('button',{name:'Remove queued idea 1',exact:true}).click();
  await closePanel(page);release();await finishAction(page);
  expect(texts).toHaveLength(1);await openQueue(page);
  await queue.getByRole('button',{name:'Resume queue',exact:true}).click();
  await expect.poll(()=>texts.length).toBe(2);
  expect(texts[1]).toBe('Watch the door for a moment.');expect(references[1]).toBeNull();
  await queue.getByRole('button',{name:'Clear queue',exact:true}).click();
  await closePanel(page);release();await finishAction(page);
  expect(texts).toHaveLength(2);
  await expect(page.getByLabel('Queue status')).toHaveCount(0);
  const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
  expect(restoreSave(JSON.parse(raw!))!.turn).toBe(2);
});

test('a changed save stops the pending reply and all queued actions',async({page})=>{
  await start(page);let release!:()=>void,calls=0;
  await page.route('**/api/living-dungeon/journey',async route=>{calls++;const json=reply(route,wait);await new Promise<void>(r=>release=r);await route.fulfill({json}).catch(()=>{});});
  await compose(page,'Wait.');await expect.poll(()=>!!release).toBe(true);
  const queue=await openQueue(page);await queue.getByLabel('Next idea',{exact:true}).fill('Wait again.');await queue.getByRole('button',{name:'Add to queue',exact:true}).click();
  await page.evaluate(key=>window.dispatchEvent(new StorageEvent('storage',{key})),GUIDE_SAVE_KEY);
  release();await closePanel(page);
  await expect(page.getByRole('button',{name:'Reload the updated room'})).toBeVisible();
  await expect(page.getByLabel('Queue status')).toContainText('Paused');
  expect(calls).toBe(1);expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBeNull();
});

test('a reply does not close the queue draft or steal its typing focus',async({page})=>{
  await start(page);let release!:()=>void;
  await page.route('**/api/living-dungeon/journey',async route=>{const json=reply(route,wait);await new Promise<void>(r=>release=r);await route.fulfill({json});});
  await compose(page,'Wait for a moment.');await expect.poll(()=>!!release).toBe(true);
  const queue=await openQueue(page),draft=queue.getByLabel('Next idea',{exact:true});
  await draft.fill('Now ask Gary about his');
  release();
  await expect.poll(async()=>{const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);return raw&&restoreSave(JSON.parse(raw))?.turn;}).toBe(1);
  await expect(draft).toBeVisible();await expect(draft).toBeFocused();
  await draft.press('End');await draft.pressSequentially(' key.');
  await expect(draft).toHaveValue('Now ask Gary about his key.');
});
