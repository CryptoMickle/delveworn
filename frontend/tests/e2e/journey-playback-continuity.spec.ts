import {test,expect} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave} from '../../app/living-dungeon/journey/engine';
import {proposal,effect} from '../fixtures/journey';
import {compose,actionStarted} from './journey-navigation';

test('pause and speed changes preserve the walking pose, leg phase and actor route',async({page},info)=>{
  const save=newLivingSave();
  const plan=proposal([effect({target:'player',text:'Gary, can you tell me about Milo?'}),effect({target:'gary',text:'I caught him measuring the exit.'})]);
  await page.addInitScript(({save,key,main})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'audit-main-sentinel');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{save,key:GUIDE_SAVE_KEY,main:SAVE_KEY});
  await page.route('**/api/living-dungeon/**',route=>route.abort('blockedbyclient'));
  await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
  await page.goto('/living-dungeon/learn',{waitUntil:'networkidle'});
  // Capture and pause the actual first running route in the browser task. Four
  // protocol readbacks before a pointer click can outlast this ~789 ms walk and
  // pause the following speech instead. Pointer Pause is covered separately;
  // this controlled probe tests retained phase through the real Pause handler.
  await page.evaluate(()=>{
    let frame=0,stopped=false;
    const inspect=()=>{
      frame=0;if(stopped)return;
      const player=document.querySelector<HTMLElement>('[data-person-id="player"]');
      const body=player?.querySelector<HTMLElement>('[data-character-motion]');
      const controls=document.querySelector('[aria-label="Room playback"]');
      const pause=Array.from(controls?.querySelectorAll('button')??[]).find(button=>button.textContent==='Pause');
      if(!player||!body||!pause||player.dataset.walking!=='true'||body.dataset.characterMotion!=='walking'||!document.querySelector('[data-room-event="approach"]'))return;
      const route=player.getAnimations(),legs=body.getAnimations({subtree:true});
      const running=(animation:Animation)=>animation.playState==='running'&&!animation.pending&&animation.currentTime!==null;
      if(!route.some(animation=>running(animation)&&Number(animation.currentTime)<Number(animation.effect!.getTiming().duration))||!legs.length||!legs.every(running)){schedule();return;}
      const observed=player as HTMLElement & {walkingAnimations?:Animation[];walkingPauseProbe?:{beat:string;controlText:string;route:{state:string;time:number;duration:number}[];legs:{state:string;time:number;duration:number}[]}};
      observed.walkingAnimations=legs;
      const clock=(animation:Animation)=>({state:animation.playState,time:Number(animation.currentTime),duration:Number(animation.effect!.getTiming().duration)});
      observed.walkingPauseProbe={beat:'approach',controlText:controls!.textContent!,route:route.map(clock),legs:legs.map(clock)};
      stopped=true;observer.disconnect();cancelAnimationFrame(frame);
      pause.click();
    };
    const schedule=()=>{if(!frame&&!stopped)frame=requestAnimationFrame(inspect);};
    const observer=new MutationObserver(schedule);
    observer.observe(document,{subtree:true,childList:true,attributes:true});schedule();
  });
  await compose(page,'Speak with Gary.');await actionStarted(page);
  const player=page.locator('[data-person-id="player"]'), controls=page.getByLabel('Room playback');
  await expect(controls.getByRole('button',{name:'Play',exact:true})).toBeVisible();
  const controlledPause=await player.evaluate(el=>(el as HTMLElement & {walkingPauseProbe?:{beat:string;controlText:string;route:{state:string;time:number;duration:number}[];legs:{state:string;time:number;duration:number}[]}}).walkingPauseProbe);
  expect(controlledPause?.beat).toBe('approach');
  expect(controlledPause!.route.some(animation=>animation.state==='running'&&animation.time<animation.duration)).toBe(true);
  expect(controlledPause!.legs.length).toBeGreaterThan(0);
  expect(controlledPause!.legs.every(animation=>animation.state==='running')).toBe(true);
  await expect(player).toHaveAttribute('data-walking','true');
  const walkingBody=player.locator('[data-character-motion]');
  await expect(walkingBody).toHaveAttribute('data-character-motion','walking');
  await expect.poll(()=>walkingBody.evaluate(el=>el.getAnimations({subtree:true}).length)).toBeGreaterThan(0);
  await expect(walkingBody).toHaveAttribute('data-character-motion','walking');
  await expect(player.locator('.dungeon-avatar-art.is-walking')).toHaveCount(1);
  await expect.poll(()=>walkingBody.evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState==='paused'))).toBe(true);
  // Put the already paused browser animation halfway through its route so the
  // test is independent of network/UI click timing. This does not change saves.
  await player.evaluate(async el=>{const a=el.getAnimations()[0];await a.ready;a.currentTime=Number(a.effect!.getTiming().duration)*.5;});
  const read=()=>player.evaluate(el=>{const s=getComputedStyle(el),r=el.parentElement!.getBoundingClientRect();return{left:parseFloat(s.left)/r.width*100,top:parseFloat(s.top)/r.height*100,animations:el.getAnimations().map(a=>({state:a.playState,time:a.currentTime,duration:a.effect!.getTiming().duration}))};});
  const label=page.locator('[data-label-for="player"]');
  await expect.poll(async()=>{const a=(await label.boundingBox())!,b=(await player.boundingBox())!;return Math.abs(a.x+a.width/2-b.x-b.width/2);}).toBeLessThan(4);
  // Choose a visible leg frame after pause. A speed change must preserve that
  // phase and those animation objects, rather than restart or stand still.
  await walkingBody.evaluate(el=>{for(const animation of el.getAnimations({subtree:true}))animation.currentTime=Number(animation.effect!.getTiming().duration)*.32;});
  const readPose=()=>player.evaluate(el=>{
    const body=el.querySelector('[data-character-motion]')!,animations=body.getAnimations({subtree:true});
    const previous=(el as HTMLElement & {walkingAnimations?:Animation[]}).walkingAnimations??[];
    return{motion:body.getAttribute('data-character-motion'),body:getComputedStyle(body.lastElementChild!).transform,
      retained:previous.length>0&&previous.every(a=>animations.includes(a)),
      legs:Array.from(el.querySelectorAll('.dungeon-avatar-leg'),leg=>({transform:getComputedStyle(leg).transform})),
      animations:animations.map(a=>({state:a.playState,time:Number(a.currentTime),duration:Number(a.effect!.getTiming().duration)}))};
  });
  const poseBefore=await readPose();
  expect(poseBefore.retained).toBe(true);expect(poseBefore.legs.length).toBeGreaterThan(0);
  const labelBefore=await label.boundingBox();
  const before=await read();await page.screenshot({path:info.outputPath('paused-before-speed.png')});
  const journalBefore=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  await controls.getByRole('button',{name:'Playback speed',exact:true}).click();
  await expect(controls.getByRole('button',{name:'Play',exact:true})).toBeVisible();
  const immediate=await read(),poseImmediate=await readPose();await page.waitForTimeout(450);const later=await read(),poseLater=await readPose();
  await page.screenshot({path:info.outputPath('paused-after-speed.png')});
  const finding={controlledPause,before,immediate,later,poseBefore,poseImmediate,poseLater,uiStillPaused:await controls.getByRole('button',{name:'Play',exact:true}).isVisible(),movedWhilePaused:Math.hypot(later.left-before.left,later.top-before.top)>.1,saveUnchanged:journalBefore===await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)};
  await info.attach('playback-observation',{body:JSON.stringify(finding,null,2),contentType:'application/json'});
  console.log(JSON.stringify({project:info.project.name,...finding}));
  const labelAfter=(await label.boundingBox())!;expect(Math.abs(labelAfter.x-labelBefore!.x)).toBeLessThan(1);expect(Math.abs(labelAfter.y-labelBefore!.y)).toBeLessThan(1);
  expect(finding.saveUnchanged).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('audit-main-sentinel');
  expect(finding.uiStillPaused).toBe(true);expect(finding.movedWhilePaused).toBe(false);expect(immediate.animations[0].state).toBe('paused');
  expect(poseImmediate.motion).toBe('walking');expect(poseLater.motion).toBe('walking');
  expect(poseImmediate.retained).toBe(true);expect(poseLater.retained).toBe(true);
  expect(poseImmediate.body).toBe(poseBefore.body);expect(poseLater.body).toBe(poseBefore.body);
  expect(poseImmediate.legs).toEqual(poseBefore.legs);expect(poseLater.legs).toEqual(poseBefore.legs);
  for(let i=0;i<poseBefore.animations.length;i++){
    const original=poseBefore.animations[i],changed=poseImmediate.animations[i],still=poseLater.animations[i];
    expect(changed.state).toBe('paused');expect(still.state).toBe('paused');
    expect(changed.duration).toBeCloseTo(original.duration/2,3);
    expect(changed.time/changed.duration).toBeCloseTo(original.time/original.duration,3);
    expect(still.time).toBeCloseTo(changed.time,3);
  }
  await controls.getByRole('button',{name:'Play',exact:true}).click();
  await expect.poll(async()=>{const next=await read();return Math.hypot(next.left-before.left,next.top-before.top);}).toBeGreaterThan(.1);
});
