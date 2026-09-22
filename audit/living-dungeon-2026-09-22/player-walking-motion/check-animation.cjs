const { chromium, webkit, devices, expect } = require('../../../frontend/node_modules/@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
const base = process.argv[2] || 'http://127.0.0.1:3100';
const stage = base.includes('127.0.0.1') ? 'local' : 'public';
(async () => {
 const report=[];
 for (const [name,engine,device] of [['desktop',chromium,{viewport:{width:1365,height:900}}],['iphone',webkit,devices['iPhone 13']]]) {
  const browser=await engine.launch();const context=await browser.newContext(device);const page=await context.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
   await page.goto(base+'/living-dungeon/learn');await page.waitForLoadState('networkidle');
   const floor=page.getByRole('group',{name:/^Room floor\./});const player=page.getByRole('button',{name:'Inspect You',exact:true});const art=player.locator('[data-avatar-walking]');
   await expect(art).toHaveAttribute('data-avatar-walking','false');
   const directions=[];
   for (const [left,top,direction] of [[74,85,'south'],[20,61,'north']]) {
    await floor.scrollIntoViewIfNeeded();const box=await floor.boundingBox();
    if(name==='iphone')await page.touchscreen.tap(box.x+box.width*left/100,box.y+box.height*top/100);else await page.mouse.click(box.x+box.width*left/100,box.y+box.height*top/100);
    await expect(art).toHaveAttribute('data-avatar-walking','true');await expect(art).toHaveAttribute('data-avatar-orientation',direction);
    const steps=await player.evaluate(el=>{
     const movement=el.getAnimations()[0];movement.pause();movement.currentTime=Number(movement.effect.getTiming().duration)*.5;
     return [...el.querySelectorAll('.dungeon-avatar-leg')].map(leg=>{const anim=leg.getAnimations()[0];if(!anim)throw Error('Leg has no CSS animation');anim.pause();anim.currentTime=70;const before=getComputedStyle(leg).transform;anim.currentTime=350;return {name:getComputedStyle(leg).animationName,before,after:getComputedStyle(leg).transform};});
    });
    expect(steps).toHaveLength(2);for(const step of steps){expect(step.name).toMatch(/^dungeon-avatar-step-/);expect(step.after).not.toBe(step.before);expect(step.after).not.toBe('none');}
    await page.getByLabel('The room as it is now').screenshot({path:path.join(__dirname,`${stage}-${name}-${direction}.png`),scale:'css'});
    await player.evaluate(el=>el.getAnimations({subtree:true}).forEach(a=>a.play()));
    await expect(art).toHaveAttribute('data-avatar-walking','false');await expect(player.locator('.dungeon-avatar-leg')).toHaveCount(0);
    directions.push({direction,steps,stoppedOnArrival:true});
   }
   await page.emulateMedia({reducedMotion:'reduce'});await floor.focus();await page.keyboard.press('ArrowLeft');await expect(art).toHaveAttribute('data-avatar-walking','false');await expect(player.locator('.dungeon-avatar-leg')).toHaveCount(0);
   expect(await page.evaluate(()=>localStorage.getItem('delveworn:journey:v1'))).toBeNull();expect(errors).toEqual([]);
   report.push({name,directions,reducedMotion:true,mainSaveUntouched:true,errors});
  } finally {await context.close();await browser.close();}
 }
 await fs.writeFile(path.join(__dirname,stage+'-check.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
