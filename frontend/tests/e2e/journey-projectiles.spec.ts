import {test,expect} from '@playwright/test';
import {SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {vitality} from '../../app/living-dungeon/journey/combat';
import {projectileSave,torchThrow,quenchEcho} from '../fixtures/projectiles';
import {compose,closePanel,finishAction} from './journey-navigation';
for(const hit of [true,false])test(`throwing the torch ${hit?'hits and can be quenched':'misses and leaves it on the floor'}`,async({page},info)=>{
 test.setTimeout(150_000);const save=projectileSave();let calls=0;
 await page.addInitScript(({raw,key,main,hit})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);localStorage.setItem(main,'unrelated-production-kept');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(hit?0:4294967295);return a;}) as typeof crypto.getRandomValues;},{raw:JSON.stringify(save),key:EXPEDITION_SAVE_KEY,main:SAVE_KEY,hit});
 await page.route('**/api/living-dungeon/journey',async route=>{calls++;const body=route.request().postDataJSON(),world=restoreSave(body.save)!;await route.fulfill({json:{source:'ai',proposal:calls===1?torchThrow:quenchEcho,message:'',runId:world.runId,revision:world.turn,requestId:body.requestId}});});
 await page.goto('/living-dungeon/adventure');const room=page.getByRole('group',{name:/^Room floor/});await expect(room).toBeVisible();
 await expect(room.locator('[data-scene-target="echo-torch"] [data-torch-state]')).toHaveCount(1);
 await compose(page,'Grab the wall torch and throw at Echo to set him ablaze.');
 const controls=page.getByLabel('Room playback');await expect(controls).toBeVisible();await controls.getByRole('button',{name:'Pause',exact:true}).click();await closePanel(page);
 for(let i=0;i<12&&await room.locator('[data-room-event="throw"]').count()===0;i++)await controls.getByRole('button',{name:'Next',exact:true}).click();
 await expect(room.locator('[data-room-event="throw"] [data-projectile]')).toBeVisible();await expect(room.locator('[data-scene-target="echo-torch"]')).toHaveCount(0);await expect(room.locator('[data-burning-person="echo"]')).toHaveCount(0);
 await expect(room.locator('[data-character="player"]')).toHaveAttribute('data-acting','throwing');
 const landing = await room.locator('[data-projectile]').evaluate(element => {
   for (const animation of element.getAnimations()) animation.currentTime = Number(animation.effect!.getTiming().duration);
   const { x, y, width, height } = element.getBoundingClientRect();
   return { x, y, width, height };
 });
 await room.screenshot({path:info.outputPath(`torch-flight-${hit}.png`)});
 await finishAction(page);await expect(room.locator('[data-scene-target="echo-torch"] [data-hand-torch="lit"]')).toHaveCount(1);await expect(room.locator('[data-burning-person="echo"]')).toHaveCount(hit?1:0);
 const floor = await room.locator('[data-scene-target="echo-torch"]').boundingBox();
 for (const axis of ['x','y','width','height'] as const) expect(Math.abs(landing[axis]-floor![axis])).toBeLessThan(2);
 const read=async()=>JSON.parse((await page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY))!) as Save;
 const after=restoreSave(await read())!;expect(vitality(after,'echo').health).toBe(hit?20:24);expect(after.things.find(t=>t.id==='echo-torch')!.position).toBeTruthy();expect(after.combat!.engaged).toContain('echo');
 await room.evaluate(async node=>{const images=Array.from(node.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal);await Promise.all([...new Set(images)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));});
 const bounds=await room.boundingBox(),echo=await room.locator('[data-scene-target="echo"]').boundingBox();expect(echo!.y).toBeGreaterThanOrEqual(bounds!.y);await expect(room.getByRole('img',{name:'Torch: burning',exact:true})).toHaveCount(0);
 await room.screenshot({path:info.outputPath(`torch-outcome-${hit}.png`)});await page.reload();await expect(room.locator('[data-burning-person="echo"]')).toHaveCount(hit?1:0);expect(restoreSave(await read())).toEqual(after);
 if(hit){await compose(page,'Pour water on Echo to put out the flames.');await finishAction(page);await closePanel(page);await expect(room.locator('[data-burning-person="echo"]')).toHaveCount(0);const wet=restoreSave(await read())!;expect(vitality(wet,'echo').health).toBe(20);expect(wet.things.find(t=>t.id==='water-jug')!.water).toBe(after.things.find(t=>t.id==='water-jug')!.water!-1);await page.reload();await expect(room.locator('[data-burning-person="echo"]')).toHaveCount(0);expect(restoreSave(await read())).toEqual(wet);}
 expect(calls).toBe(hit?2:1);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('unrelated-production-kept');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
