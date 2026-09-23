import {test,expect} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave} from '../../app/living-dungeon/journey/engine';
import {proposal,effect} from '../fixtures/journey';
import {compose,actionStarted} from './journey-navigation';

test('speed changes preserve paused actor position and never restart its route',async({page},info)=>{
  const save=newLivingSave();
  const plan=proposal([effect({target:'player',text:'Gary, can you tell me about Milo?'}),effect({target:'gary',text:'I caught him measuring the exit.'})]);
  await page.addInitScript(({save,key,main})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'audit-main-sentinel');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{save,key:GUIDE_SAVE_KEY,main:SAVE_KEY});
  await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
  await page.goto('/living-dungeon/learn',{waitUntil:'networkidle'});
  await compose(page,'Speak with Gary.');await actionStarted(page);
  const player=page.locator('[data-person-id="player"]'), controls=page.getByLabel('Room playback');
  await expect(player).toHaveAttribute('data-walking','true');
  await controls.getByRole('button',{name:'Pause',exact:true}).click();
  // Put the already paused browser animation halfway through its route so the
  // test is independent of network/UI click timing. This does not change saves.
  await player.evaluate(async el=>{const a=el.getAnimations()[0];await a.ready;a.currentTime=Number(a.effect!.getTiming().duration)*.5;});
  const read=()=>player.evaluate(el=>{const s=getComputedStyle(el),r=el.parentElement!.getBoundingClientRect();return{left:parseFloat(s.left)/r.width*100,top:parseFloat(s.top)/r.height*100,animations:el.getAnimations().map(a=>({state:a.playState,time:a.currentTime,duration:a.effect!.getTiming().duration}))};});
  const label=page.locator('[data-label-for="player"]');
  await expect.poll(async()=>{const a=(await label.boundingBox())!,b=(await player.boundingBox())!;return Math.abs(a.x+a.width/2-b.x-b.width/2);}).toBeLessThan(4);
  const labelBefore=await label.boundingBox();
  const before=await read();await page.screenshot({path:info.outputPath('paused-before-speed.png')});
  const journalBefore=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  await controls.getByRole('button',{name:'Playback speed',exact:true}).click();
  await expect(controls.getByRole('button',{name:'Play',exact:true})).toBeVisible();
  const immediate=await read();await page.waitForTimeout(450);const later=await read();
  await page.screenshot({path:info.outputPath('paused-after-speed.png')});
  const finding={before,immediate,later,uiStillPaused:await controls.getByRole('button',{name:'Play',exact:true}).isVisible(),movedWhilePaused:Math.hypot(later.left-before.left,later.top-before.top)>.1,saveUnchanged:journalBefore===await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)};
  await info.attach('playback-observation',{body:JSON.stringify(finding,null,2),contentType:'application/json'});
  console.log(JSON.stringify({project:info.project.name,...finding}));
  const labelAfter=(await label.boundingBox())!;expect(Math.abs(labelAfter.x-labelBefore!.x)).toBeLessThan(1);expect(Math.abs(labelAfter.y-labelBefore!.y)).toBeLessThan(1);
  expect(finding.saveUnchanged).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('audit-main-sentinel');
  expect(finding.uiStillPaused).toBe(true);expect(finding.movedWhilePaused).toBe(false);expect(immediate.animations[0].state).toBe('paused');
  await controls.getByRole('button',{name:'Play',exact:true}).click();
  await expect.poll(async()=>{const next=await read();return Math.hypot(next.left-before.left,next.top-before.top);}).toBeGreaterThan(.1);
});
