import {writeFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {CAMPAIGN_SCENE_CHECKPOINTS,campaignSceneSave} from '../fixtures/campaign';
import {CAMPAIGN_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {restoreSave} from '../../app/living-dungeon/journey/engine';
import {wait} from '../fixtures/journey';
import {openPanel} from './journey-navigation';

for(const checkpoint of CAMPAIGN_SCENE_CHECKPOINTS)test(`campaign room gallery: ${checkpoint}`,async({page},info)=>{
 test.setTimeout(120000);const save=campaignSceneSave(checkpoint),errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key:CAMPAIGN_SAVE_KEY,save});
 await page.route('**/api/living-dungeon/**',route=>route.abort());
 await page.goto('/living-dungeon/campaign');const room=page.getByLabel('The room as it is now');await expect(room).toBeVisible();
 await expect(room.getByText(`Turn ${restoreSave(save)!.turn} · Suspicion`,{exact:false})).toBeVisible();
 if(checkpoint.startsWith('archive')) await expect(room.getByRole('button',{name:'Inspect Dated custody record',exact:true})).toBeVisible();
 if(checkpoint.startsWith('lift')) {
  const plan=room.getByRole('button',{name:'Inspect Emergency route plan',exact:true});
  await expect(plan).toBeVisible(); await plan.click({trial:true});
  await expect(plan.locator('small')).toBeVisible();
 }
 const sources=await room.locator('image').evaluateAll(images=>images.map(image=>image.getAttribute('href')).filter((src):src is string=>!!src));
 for(const source of new Set(sources)){const response=await page.request.get(source);expect(response.ok(),source).toBe(true);expect(response.headers()['content-type']).toMatch(/image/);}
 const viewport=page.viewportSize()!,box=(await room.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await room.screenshot({path:info.outputPath(`${checkpoint}.png`),animations:'disabled'});
 expect(errors).toEqual([]);
});

test('campaign local input and playback timing baseline with controlled provider delay',async({page},info)=>{
 test.setTimeout(45000);const save=campaignSceneSave('opening');
 await page.addInitScript(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key:CAMPAIGN_SAVE_KEY,save});
 let release!:()=>void;const held=new Promise<void>(done=>{release=done;});let received=0,delivered=0;
 await page.route('**/api/living-dungeon/**',async route=>{
  if(!route.request().url().endsWith('/journey'))return route.abort();
  const body=route.request().postDataJSON(),world=restoreSave(body.save)!;received=performance.now();await held;delivered=performance.now();
  await route.fulfill({json:{source:'ai',proposal:wait,revision:world.turn,runId:world.runId,requestId:body.requestId}});
 });
 await page.goto('/living-dungeon/campaign');await expect(page.getByLabel('The room as it is now')).toBeVisible();await openPanel(page,'rook');
 await page.getByLabel('Describe your action and what you hope it will do.').fill('Wait and watch the room.');
 const started=performance.now();await page.getByRole('button',{name:'Try this',exact:true}).click();
 await expect(page.getByText('Tilly is considering your idea…',{exact:true})).toBeVisible();const feedback=performance.now();release();
 await expect(page.locator('[data-room-event]').first()).toBeVisible();const visible=performance.now();
 await expect(page.locator('[data-room-event]')).toHaveCount(0,{timeout:30000});const complete=performance.now();
 const timing=JSON.stringify({fixture:'safe wait in fresh campaign',environment:'local dev server, intercepted provider, no TTS, not physical device',startedToFeedbackMs:Math.round(feedback-started),startedToRequestMs:Math.round(received-started),providerReplyReleasedMs:Math.round(delivered-started),startedToVisibleChangeMs:Math.round(visible-started),startedToPlaybackDoneMs:Math.round(complete-started)},null,2);
 writeFileSync(info.outputPath('input-playback-timing.json'),timing);
 await info.attach('input-playback-timing.json',{body:timing,contentType:'application/json'});
 expect(feedback-started).toBeLessThan(3000);
});
